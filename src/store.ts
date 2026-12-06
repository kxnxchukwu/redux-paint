import { Action, ThunkAction, configureStore } from "@reduxjs/toolkit";
import strokes from "./modules/strokes/slice";
import { currentStroke } from "./modules/currentStroke/slice";
import { modalVisible } from "./modules/modals/slice";
import historyIndex from "./modules/historyIndex/slice";
import { project } from "./modules/project/slice";
import { notice } from "./modules/notice/slice";
import { replay } from "./modules/replay/slice";
import { projectsApi } from "./api/projectsApi";
import { RootState } from "./utils/types";
import { useDispatch } from "react-redux";

// Load the action logger in development only, so it isn't shipped to (or
// logging in) visitors' browsers.
const devMiddleware = import.meta.env.DEV
  ? [(await import("redux-logger")).logger]
  : [];

export const store = configureStore({
  reducer: {
    strokes,
    currentStroke,
    historyIndex,
    modalVisible,
    project,
    notice,
    replay,
    [projectsApi.reducerPath]: projectsApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(projectsApi.middleware, ...devMiddleware),
});

export type AppThunk = ThunkAction<void, RootState, unknown, Action<string>>;

export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
