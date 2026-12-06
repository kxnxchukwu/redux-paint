import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { projectsApi } from "../api/projectsApi";
import strokes from "../modules/strokes/slice";
import { project } from "../modules/project/slice";
import { notice } from "../modules/notice/slice";
import { modalVisible } from "../modules/modals/slice";
import ProjectsModal from "../ProjectsModal";
import {
  deleteKeyFromHash,
  deleteLink,
  getDeleteKey,
  rememberDeleteKey,
} from "../utils/deleteKeys";

const makeStore = () =>
  configureStore({
    reducer: {
      strokes,
      project,
      notice,
      modalVisible,
      [projectsApi.reducerPath]: projectsApi.reducer,
    },
    middleware: (gdm) => gdm().concat(projectsApi.middleware),
  });

let list = [
  { id: "mine", name: "Mine", image: "data:image/png," },
  { id: "theirs", name: "Theirs", image: "data:image/png," },
];
const requests: Request[] = [];

beforeEach(() => {
  localStorage.clear();
  requests.length = 0;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const req = input as Request;
    requests.push(req);
    const id = new URL(req.url).searchParams.get("id");
    let body: unknown = list;
    if (req.method === "POST") {
      body = { id: "new", name: "New", image: "", strokes: [], deleteKey: "k-new" };
    } else if (req.method === "DELETE") {
      list = list.filter((p) => p.id !== id);
      body = { id };
    }
    return new Response(JSON.stringify(body), {
      headers: { "Content-Type": "application/json" },
    });
  });
});
afterEach(() => vi.restoreAllMocks());

describe("delete keys", () => {
  it("are kept after saving", async () => {
    const store = makeStore();
    await store.dispatch(
      projectsApi.endpoints.saveProject.initiate({ name: "New", image: "", strokes: [] })
    );
    expect(getDeleteKey("new")).toBe("k-new");
  });

  it("travel in the delete link's #, not its query", () => {
    const location = new URL("https://example.app/") as unknown as Location;
    const link = deleteLink("abc", "k/1+", location);
    expect(link).toBe("https://example.app/?p=abc#delete=k%2F1%2B");
    expect(deleteKeyFromHash(new URL(link).hash)).toBe("k/1+");
  });
});

describe("Load dialog", () => {
  it("lets you delete only your own drawings, after confirming", async () => {
    rememberDeleteKey("mine", "k-mine");
    const store = makeStore();
    render(
      <Provider store={store}>
        <ProjectsModal />
      </Provider>
    );

    await screen.findByText("Theirs");
    expect(screen.getAllByText("Yours")).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "Delete Theirs" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Delete Mine" }));
    // Nothing is deleted until confirmed; "Keep" has focus as the safe choice.
    expect(screen.getByRole("button", { name: "Keep" })).toHaveFocus();
    expect(requests.some((r) => r.method === "DELETE")).toBe(false);

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));

    const del = requests.find((r) => r.method === "DELETE")!;
    expect(new URL(del.url).searchParams.get("id")).toBe("mine");
    expect(del.headers.get("X-Delete-Key")).toBe("k-mine");
    await waitFor(() => expect(screen.queryByText("Mine")).toBeNull());
    // Focus stays in the dialog rather than falling back to the page.
    expect(screen.getByRole("list", { name: "Saved projects" })).toHaveFocus();
    expect(getDeleteKey("mine")).toBeUndefined();
    expect(store.getState().notice?.text).toBe('Deleted "Mine".');
  });
});
