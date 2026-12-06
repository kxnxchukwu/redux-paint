import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { RootState } from "../../utils/types";
import { endStroke } from "../sharedActions";
import { getErrorMessage, projectsApi } from "../../api/projectsApi";

const initialState: RootState["strokes"] = [];

// Fetch a project (from the cache if it was opened recently) and put its
// strokes on the canvas. Rejects with a readable message on failure.
export const loadProject = createAsyncThunk(
  "LOAD_PROJECT",
  async (projectId: string, { dispatch, rejectWithValue }) => {
    const request = dispatch(
      projectsApi.endpoints.getProject.initiate(projectId)
    );
    try {
      return await request.unwrap();
    } catch (error) {
      return rejectWithValue(getErrorMessage(error as never));
    } finally {
      request.unsubscribe();
    }
  }
);

const strokes = createSlice({
  name: "strokes",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(endStroke, (state, action) => {
      const { historyIndex, stroke } = action.payload;
      if (historyIndex === 0) {
        state.push(stroke);
      } else {
        state.splice(-historyIndex, historyIndex, stroke);
      }
    });
    builder.addCase(loadProject.fulfilled, (state, action) => {
      // Returning undefined from an RTK reducer throws, so keep the current
      // drawing if the project (or its strokes) could not be found.
      const strokes = action.payload?.strokes;
      return Array.isArray(strokes) ? strokes : state;
    });
  },
});

export default strokes.reducer;

export const strokesLengthSelector = (state: RootState) => state.strokes.length;

export const strokesSelector = (state: RootState) => state.strokes;
