import { endStroke } from "../sharedActions";
import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { RootState, Point, CurrentStroke, Stroke } from "../../utils/types";
import { CANVAS_BACKGROUND, DEFAULT_BRUSH_SIZE } from "../../constants";

const initialState: CurrentStroke = {
  points: [],
  colour: "#000",
  width: DEFAULT_BRUSH_SIZE,
  erasing: false,
};

const slice = createSlice({
  name: "currentStroke",
  initialState,
  reducers: {
    beginStroke: (state, action: PayloadAction<Point>) => {
      state.points = [action.payload];
    },
    updateStroke: (state, action: PayloadAction<Point>) => {
      state.points.push(action.payload);
    },
    // Picking a colour also switches back from the eraser to the brush.
    setStrokeColour: (state, action: PayloadAction<string>) => {
      state.colour = action.payload;
      state.erasing = false;
    },
    setBrushSize: (state, action: PayloadAction<number>) => {
      state.width = action.payload;
    },
    setErasing: (state, action: PayloadAction<boolean>) => {
      state.erasing = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(endStroke, (state) => {
      state.points = [];
    });
  },
});

export const currentStroke = slice.reducer;

export const {
  beginStroke,
  updateStroke,
  setStrokeColour,
  setBrushSize,
  setErasing,
} = slice.actions;

export const currentStrokeSelector = (state: RootState) => state.currentStroke;

/** The stroke as it is drawn and stored: the eraser paints the background. */
export const toStroke = ({
  points,
  colour,
  width,
  erasing,
}: CurrentStroke): Stroke => ({
  points,
  width,
  colour: erasing ? CANVAS_BACKGROUND : colour,
});
