import { describe, expect, it } from "vitest";
import strokes from "../modules/strokes/slice";
import historyIndex, { redo, undo } from "../modules/historyIndex/slice";
import { endStroke } from "../modules/sharedActions";
import { Stroke } from "../utils/types";

const stroke = (colour: string): Stroke => ({
  colour,
  points: [{ x: 0, y: 0 }],
});

describe("undo / redo history", () => {
  it("appends finished strokes", () => {
    let state = strokes(
      undefined,
      endStroke({ stroke: stroke("red"), historyIndex: 0 })
    );
    state = strokes(
      state,
      endStroke({ stroke: stroke("blue"), historyIndex: 0 })
    );
    expect(state.map((s) => s.colour)).toEqual(["red", "blue"]);
  });

  it("drawing after undo discards the undone strokes", () => {
    const initial = [stroke("red"), stroke("blue"), stroke("green")];
    // Two strokes undone, then a new one drawn.
    const state = strokes(
      initial,
      endStroke({ stroke: stroke("black"), historyIndex: 2 })
    );
    expect(state.map((s) => s.colour)).toEqual(["red", "black"]);
  });

  it("undo is capped at the number of strokes and redo at zero", () => {
    let index = historyIndex(undefined, undo(2));
    index = historyIndex(index, undo(2));
    index = historyIndex(index, undo(2));
    expect(index).toBe(2);

    index = historyIndex(index, redo());
    index = historyIndex(index, redo());
    index = historyIndex(index, redo());
    expect(index).toBe(0);
  });

  it("finishing a stroke resets the history index", () => {
    expect(
      historyIndex(3, endStroke({ stroke: stroke("red"), historyIndex: 3 }))
    ).toBe(0);
  });
});
