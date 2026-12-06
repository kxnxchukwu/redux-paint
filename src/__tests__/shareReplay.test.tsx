import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { sharedProjectId, shareUrl } from "../utils/shareLink";
import { replayDuration } from "../utils/replay";
import { replay, startReplay } from "../modules/replay/slice";
import { endStroke } from "../modules/sharedActions";
import { undo } from "../modules/historyIndex/slice";
import { project } from "../modules/project/slice";
import { notice } from "../modules/notice/slice";
import { modalVisible } from "../modules/modals/slice";
import { FilePanel } from "../shared/FilePanel";
import strokes from "../modules/strokes/slice";
import historyIndex from "../modules/historyIndex/slice";
import { CanvasProvider } from "../CanvasContext";
import { Stroke } from "../utils/types";

afterEach(() => vi.restoreAllMocks());

describe("share links", () => {
  it("reads and builds ?p=<id>, dropping other parameters", () => {
    expect(sharedProjectId("?p=abc123")).toBe("abc123");
    expect(sharedProjectId("")).toBeNull();
    const location = new URL(
      "https://reduxpaint.netlify.app/?p=old&utm=x#top"
    ) as unknown as Location;
    expect(shareUrl("new", location)).toBe(
      "https://reduxpaint.netlify.app/?p=new"
    );
  });

  const renderFilePanel = (open: { id: string; name: string } | null) => {
    const store = configureStore({
      reducer: { project, notice, modalVisible, strokes, historyIndex },
      preloadedState: { project: open },
    });
    render(
      <Provider store={store}>
        <CanvasProvider>
          <FilePanel />
        </CanvasProvider>
      </Provider>
    );
    return store;
  };

  it("Share is disabled until a drawing is saved or loaded", () => {
    renderFilePanel(null);
    expect(screen.getByRole("button", { name: "Share" })).toBeDisabled();
    // Nothing drawn yet, so there is no replay to export either.
    expect(
      screen.getByRole("button", { name: "Export replay as GIF" })
    ).toBeDisabled();
  });

  it("copies the link and says so", async () => {
    // userEvent installs its own clipboard; read back what was written.
    const user = userEvent.setup();
    const store = renderFilePanel({ id: "abc", name: "Scrambles" });

    await user.click(screen.getByRole("button", { name: "Share" }));

    await expect(navigator.clipboard.readText()).resolves.toMatch(/\?p=abc$/);
    expect(store.getState().notice?.text).toBe('Link to "Scrambles" copied');
  });
});

describe("replay", () => {
  const stroke = (points: number): Stroke => ({
    colour: "#000",
    points: Array.from({ length: points }, (_, x) => ({ x, y: 0 })),
  });

  it("takes between 1 and 10 seconds", () => {
    expect(replayDuration([stroke(3)])).toBe(1000);
    expect(replayDuration([stroke(500)])).toBe(4000);
    expect(replayDuration([stroke(100000)])).toBe(10000);
  });

  it("stops when the drawing changes", () => {
    expect(replay(true, endStroke({ stroke: stroke(1), historyIndex: 0 }))).toBe(
      false
    );
    expect(replay(true, undo(3))).toBe(false);
    expect(replay(false, startReplay())).toBe(true);
  });
});
