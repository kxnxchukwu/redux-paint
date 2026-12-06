import { createSlice } from "@reduxjs/toolkit";
import { RootState } from "../../utils/types";
import { loadProject } from "../strokes/slice";
import { projectsApi } from "../../api/projectsApi";

/** The project on the canvas: the one last loaded or saved, if any. */
export type OpenProject = { id: string; name: string } | null;

const initialState = null as OpenProject;

const slice = createSlice({
  name: "project",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(loadProject.fulfilled, (_state, { payload }) =>
      payload ? { id: payload.id, name: payload.name } : null
    );
    // Saving creates a new project, which is now the open one.
    builder.addMatcher(
      projectsApi.endpoints.saveProject.matchFulfilled,
      (_state, { payload }) => ({ id: payload.id, name: payload.name })
    );
    // Deleting the open project leaves its drawing on the canvas, unsaved.
    builder.addMatcher(
      projectsApi.endpoints.deleteProject.matchFulfilled,
      (state, { payload }) => (state?.id === payload.id ? null : state)
    );
  },
});

export const project = slice.reducer;

export const projectSelector = (state: RootState) => state.project;

export const APP_NAME = "Redux Paint";

/** "Debbie's House - Redux Paint", or "Untitled - Redux Paint", as in XP. */
export const windowTitle = (open: OpenProject) =>
  `${open?.name ?? "Untitled"} - ${APP_NAME}`;
