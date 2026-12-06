import { Stroke } from "./types";

/**
 * The strokes currently on the canvas: undone strokes are dropped, and so is
 * everything before the most recent Clear.
 */
export const visibleStrokes = (
  strokes: Stroke[],
  historyIndex: number
): Stroke[] => {
  const done = strokes.slice(0, strokes.length - historyIndex);
  const lastClear = done.map((stroke) => !!stroke.clear).lastIndexOf(true);
  return done.slice(lastClear + 1);
};

/** The history entry a Clear adds. */
export const clearStroke = (): Stroke => ({
  points: [],
  colour: "",
  clear: true,
});
