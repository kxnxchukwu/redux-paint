import { afterEach, describe, expect, it, vi } from "vitest";
import { configureStore } from "@reduxjs/toolkit";
import { getErrorMessage, projectsApi } from "../api/projectsApi";
import strokes, { loadProject } from "../modules/strokes/slice";
import {
  project as openProject,
  windowTitle,
} from "../modules/project/slice";

const summary = { id: "a", name: "Scrambles", image: "data:," };
const project = {
  ...summary,
  strokes: [{ colour: "#000", points: [{ x: 1, y: 2 }] }],
};

// Answers requests by method and ?id=, and counts calls.
const mockApi = (
  handler: (req: Request) => { status: number; body: unknown }
) =>
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const req = input as Request;
    const { status, body } = handler(req);
    return new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  });

const makeStore = () =>
  configureStore({
    reducer: {
      strokes,
      project: openProject,
      [projectsApi.reducerPath]: projectsApi.reducer,
    },
    middleware: (gdm) => gdm().concat(projectsApi.middleware),
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("projects list", () => {
  it("is cached: a second subscriber does not refetch", async () => {
    const fetch = mockApi(() => ({ status: 200, body: [summary] }));
    const store = makeStore();

    const first = store.dispatch(projectsApi.endpoints.getProjects.initiate());
    await expect(first.unwrap()).resolves.toEqual([summary]);
    const second = store.dispatch(projectsApi.endpoints.getProjects.initiate());
    await second.unwrap();

    expect(fetch).toHaveBeenCalledTimes(1);
    first.unsubscribe();
    second.unsubscribe();
  });

  it("gives the server's error message on failure", async () => {
    mockApi(() => ({ status: 500, body: { error: "Internal Server Error" } }));
    const store = makeStore();

    const result = await store.dispatch(
      projectsApi.endpoints.getProjects.initiate()
    );

    expect(getErrorMessage(result.error)).toBe("Internal Server Error");
  });

  it("is refetched after a save", async () => {
    let list = [summary];
    const fetch = mockApi((req) => {
      if (req.method === "POST") {
        list = [{ id: "b", name: "New", image: "data:," }, ...list];
        return { status: 200, body: { ...project, id: "b", name: "New" } };
      }
      return { status: 200, body: list };
    });
    const store = makeStore();
    const sub = store.dispatch(projectsApi.endpoints.getProjects.initiate());
    await sub.unwrap();

    await store
      .dispatch(
        projectsApi.endpoints.saveProject.initiate({
          name: "New",
          image: "data:,",
          strokes: [],
        })
      )
      .unwrap();
    await vi.waitFor(() =>
      expect(
        projectsApi.endpoints.getProjects
          .select()(store.getState())
          .data?.map((p) => p.name)
      ).toEqual(["New", "Scrambles"])
    );

    expect(fetch).toHaveBeenCalledTimes(3); // list, save, list again
    sub.unsubscribe();
  });
});

describe("loadProject", () => {
  it("fetches the project by id and puts its strokes on the canvas", async () => {
    const fetch = mockApi((req) =>
      new URL(req.url).searchParams.get("id") === "a"
        ? { status: 200, body: project }
        : { status: 404, body: { error: "Project not found." } }
    );
    const store = makeStore();

    await store.dispatch(loadProject("a")).unwrap();
    expect(store.getState().strokes).toEqual(project.strokes);

    // Opening it again uses the cache.
    await store.dispatch(loadProject("a")).unwrap();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  // Regression test: a failed request used to be stored as data and crash
  // the Load modal.
  it("rejects with a message and keeps the current drawing on failure", async () => {
    mockApi(() => ({ status: 404, body: { error: "Project not found." } }));
    const store = makeStore();

    await expect(store.dispatch(loadProject("missing")).unwrap()).rejects.toBe(
      "Project not found."
    );
    expect(store.getState().strokes).toEqual([]);
  });
});

describe("open project title", () => {
  it("is Untitled until a project is loaded, then uses its name", async () => {
    mockApi(() => ({ status: 200, body: project }));
    const store = makeStore();
    expect(windowTitle(store.getState().project)).toBe("Untitled - Redux Paint");

    await store.dispatch(loadProject("a"));
    expect(windowTitle(store.getState().project)).toBe(
      "Scrambles - Redux Paint"
    );
  });

  it("follows a save, which creates a new project", async () => {
    mockApi(() => ({ status: 200, body: { ...project, id: "b", name: "Copy" } }));
    const store = makeStore();

    await store.dispatch(
      projectsApi.endpoints.saveProject.initiate({
        name: "Copy",
        image: "data:,",
        strokes: [],
      })
    );
    expect(store.getState().project).toEqual({ id: "b", name: "Copy" });
  });

  it("stays put when loading fails", async () => {
    mockApi(() => ({ status: 404, body: { error: "Project not found." } }));
    const store = makeStore();
    await store.dispatch(loadProject("missing"));
    expect(store.getState().project).toBeNull();
  });
});
