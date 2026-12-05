import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { Project, RootState } from "../../utils/types";
import { fetchProjectsList } from "../../api";

const initialState: RootState["projectsList"] = {
  error: undefined,
  pending: false,
  projects: [],
};

export const getProjectsList = createAsyncThunk(
  "GET_PROJECTS_LIST",
  async () => {
    return fetchProjectsList();
  }
);

const slice = createSlice({
  name: "projectsList",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(getProjectsList.pending, (state) => {
      state.pending = true;
    });
    builder.addCase(getProjectsList.fulfilled, (state, action) => {
      state.pending = false;
      state.projects = Array.isArray(action.payload) ? action.payload : [];
      state.error = undefined;
    });
    builder.addCase(getProjectsList.rejected, (state, action) => {
      state.pending = false;
      state.projects = [];
      state.error = action.error.message ?? "Something went wrong";
    });
  },
});

export const projectsList = slice.reducer;

export const projectsListSelector = (state: RootState) => {
  return state.projectsList.projects ?? [];
};

export const projectsListPendingSelector = (state: RootState): boolean => {
  return state.projectsList.pending;
};

export const projectsListErrorSelector = (state: RootState) => {
  return state.projectsList.error;
};

export const getProjectById = (state: RootState, projectId: string) => {
  const projects = projectsListSelector(state);
  if (!projects) return {} as Project;

  const project = projects.find((project) => project.id === projectId);
  if (!project) return {} as Project;

  return project;
};
