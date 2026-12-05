import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { currentStroke } from "../modules/currentStroke/slice";
import strokes from "../modules/strokes/slice";
import historyIndex from "../modules/historyIndex/slice";
import { ColourPanel } from "../shared/ColourPanel";
import { EditPanel } from "../shared/EditPanel";
import { Stroke } from "../utils/types";

const renderWithStore = (
  ui: React.ReactElement,
  preloadedStrokes: Stroke[] = []
) => {
  const store = configureStore({
    reducer: { currentStroke, strokes, historyIndex },
    preloadedState: { strokes: preloadedStrokes },
  });
  render(<Provider store={store}>{ui}</Provider>);
  return store;
};

describe("ColourPanel", () => {
  it("has a named button per colour and marks the selected one", async () => {
    const store = renderWithStore(<ColourPanel />);

    expect(screen.getByRole("button", { name: "Black" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );

    await userEvent.click(screen.getByRole("button", { name: "Red" }));

    expect(store.getState().currentStroke.colour).toBe("#ff0000");
    expect(screen.getByRole("button", { name: "Red" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "Black" })).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });
});

describe("EditPanel", () => {
  it("disables undo and redo when there is nothing to do", () => {
    renderWithStore(<EditPanel />);
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Redo" })).toBeDisabled();
  });

  it("undoes with Ctrl+Z and redoes with Ctrl+Shift+Z", async () => {
    const store = renderWithStore(<EditPanel />, [
      { colour: "#000", points: [{ x: 0, y: 0 }] },
    ]);

    await userEvent.keyboard("{Control>}z{/Control}");
    expect(store.getState().historyIndex).toBe(1);
    expect(screen.getByRole("button", { name: "Redo" })).toBeEnabled();

    await userEvent.keyboard("{Control>}{Shift>}z{/Shift}{/Control}");
    expect(store.getState().historyIndex).toBe(0);
  });
});
