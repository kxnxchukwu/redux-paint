import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { currentStroke, toStroke } from "../modules/currentStroke/slice";
import strokes from "../modules/strokes/slice";
import historyIndex from "../modules/historyIndex/slice";
import { ToolsPanel } from "../shared/ToolsPanel";
import { ColourPanel } from "../shared/ColourPanel";
import { EditPanel } from "../shared/EditPanel";
import { clearStroke, visibleStrokes } from "../utils/history";
import { Stroke } from "../utils/types";

const line = (colour: string): Stroke => ({
  colour,
  points: [{ x: 0, y: 0 }],
});

const renderPanels = (preloadedStrokes: Stroke[] = []) => {
  const store = configureStore({
    reducer: { currentStroke, strokes, historyIndex },
    preloadedState: { strokes: preloadedStrokes },
  });
  render(
    <Provider store={store}>
      <EditPanel />
      <ToolsPanel />
      <ColourPanel />
    </Provider>
  );
  return store;
};

describe("visibleStrokes", () => {
  it("drops undone strokes and everything before the last Clear", () => {
    const history = [line("red"), clearStroke(), line("blue"), line("green")];
    expect(visibleStrokes(history, 0).map((s) => s.colour)).toEqual([
      "blue",
      "green",
    ]);
    // Undo back past the Clear and the red line is visible again.
    expect(visibleStrokes(history, 3).map((s) => s.colour)).toEqual(["red"]);
  });
});

describe("Tools", () => {
  it("sets the brush size for the next stroke", async () => {
    const store = renderPanels();
    await userEvent.click(screen.getByRole("button", { name: /Thick \(10/ }));

    expect(store.getState().currentStroke.width).toBe(10);
    expect(
      screen.getByRole("button", { name: /Thick \(10/ })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("the eraser paints white; picking a colour goes back to the brush", async () => {
    const store = renderPanels();
    await userEvent.click(screen.getByRole("button", { name: "Red" }));
    await userEvent.click(screen.getByRole("button", { name: "Eraser" }));

    expect(toStroke(store.getState().currentStroke).colour).toBe("#ffffff");
    expect(screen.getByRole("button", { name: "Red" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );

    await userEvent.click(screen.getByRole("button", { name: "Blue" }));
    expect(store.getState().currentStroke.erasing).toBe(false);
    expect(toStroke(store.getState().currentStroke).colour).toBe("#0000ff");
  });

  it("Clear empties the canvas and Undo brings the drawing back", async () => {
    const store = renderPanels([line("red"), line("blue")]);
    const clear = screen.getByRole("button", { name: "Clear" });

    await userEvent.click(clear);
    const { strokes: history, historyIndex: index } = store.getState();
    expect(visibleStrokes(history, index)).toEqual([]);
    expect(clear).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    const after = store.getState();
    expect(
      visibleStrokes(after.strokes, after.historyIndex).map((s) => s.colour)
    ).toEqual(["red", "blue"]);
  });
});
