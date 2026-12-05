import { Action, ThunkAction, configureStore } from "@reduxjs/toolkit";
import strokes from "./modules/strokes/slice";
import { currentStroke } from "./modules/currentStroke/slice";
import { modalVisible } from "./modules/modals/slice";
import historyIndex from "./modules/historyIndex/slice";
import { projectsList } from "./modules/projectsList/slice";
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
    projectsList,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(devMiddleware),
});

export type AppThunk = ThunkAction<void, RootState, unknown, Action<string>>;

export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = () => useDispatch<AppDispatch>();
