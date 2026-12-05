import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchProjectsList } from "../api";
import { getProjectsList, projectsList } from "../modules/projectsList/slice";
import { configureStore } from "@reduxjs/toolkit";

const mockFetch = (status: number, body: unknown) =>
  vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(new Response(JSON.stringify(body), { status }));

afterEach(() => {
  vi.restoreAllMocks();
});

describe("projects API", () => {
  it("returns the parsed list on success", async () => {
    mockFetch(200, [{ id: "a", name: "Scrambles", image: "", strokes: [] }]);
    await expect(fetchProjectsList()).resolves.toHaveLength(1);
  });

  it("throws the server's error message on a non-2xx response", async () => {
    mockFetch(500, { error: "Internal Server Error" });
    await expect(fetchProjectsList()).rejects.toThrow("Internal Server Error");
  });

  // Regression test: a 500 used to be stored as the project list and crash
  // the Load modal with "projectsList.map is not a function".
  it("keeps the project list an array when the request fails", async () => {
    mockFetch(500, { error: "Internal Server Error" });
    const store = configureStore({ reducer: { projectsList } });

    await store.dispatch(getProjectsList());

    const state = store.getState().projectsList;
    expect(state.projects).toEqual([]);
    expect(state.error).toBe("Internal Server Error");
    expect(state.pending).toBe(false);
  });
});
