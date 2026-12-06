import { createSlice } from "@reduxjs/toolkit";
import { RootState } from "../../utils/types";
import { endStroke } from "../sharedActions";
import { redo, undo } from "../historyIndex/slice";
import { loadProject } from "../strokes/slice";

/** Whether the canvas is replaying the drawing stroke by stroke. */
const slice = createSlice({
  name: "replay",
  initialState: false,
  reducers: {
    startReplay: () => true,
    stopReplay: () => false,
  },
  // Any change to the drawing ends a replay.
  extraReducers: (builder) => {
    builder
      .addCase(endStroke, () => false)
      .addCase(undo, () => false)
      .addCase(redo, () => false)
      .addCase(loadProject.fulfilled, () => false);
  },
});

export const replay = slice.reducer;
export const { startReplay, stopReplay } = slice.actions;
export const replayingSelector = (state: RootState) => state.replay;
