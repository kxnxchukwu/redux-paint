import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { RootState } from "../../utils/types";

export interface Notice {
  text: string;
  /** Stay until replaced (e.g. "Opening…"); otherwise fade after a few seconds. */
  persist?: boolean;
}

/** A short message in the status bar ("Link copied", load errors). */
const slice = createSlice({
  name: "notice",
  initialState: null as Notice | null,
  reducers: {
    showNotice: (_state, action: PayloadAction<Notice | string>) =>
      typeof action.payload === "string"
        ? { text: action.payload }
        : action.payload,
    dismissNotice: () => null,
  },
});

export const notice = slice.reducer;
export const { showNotice, dismissNotice } = slice.actions;
export const noticeSelector = (state: RootState) => state.notice;
