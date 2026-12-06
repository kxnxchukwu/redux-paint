import { ReactElement, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { historyIndexSelector, redo, undo } from "../modules/historyIndex/slice";
import {
  strokesLengthSelector,
  strokesSelector,
} from "../modules/strokes/slice";
import { endStroke } from "../modules/sharedActions";
import { clearStroke, visibleStrokes } from "../utils/history";
import {
  replayingSelector,
  startReplay,
  stopReplay,
} from "../modules/replay/slice";

export const EditPanel = (): ReactElement => {
  const dispatch = useDispatch();
  const undoLimit = useSelector(strokesLengthSelector);
  const historyIndex = useSelector(historyIndexSelector);
  const canUndo = historyIndex < undoLimit;
  const canRedo = historyIndex > 0;
  const strokes = useSelector(strokesSelector);
  const canClear = visibleStrokes(strokes, historyIndex).length > 0;
  const replaying = useSelector(replayingSelector);

  // Ctrl/Cmd+Z to undo, Ctrl/Cmd+Shift+Z or Ctrl+Y to redo.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable]")) {
        return;
      }
      if (!(event.ctrlKey || event.metaKey)) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        dispatch(undo(undoLimit));
      } else if ((key === "z" && event.shiftKey) || key === "y") {
        event.preventDefault();
        dispatch(redo());
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dispatch, undoLimit]);

  return (
    <section className="window panel" aria-labelledby="edit-panel-title">
      <div className="title-bar">
        <h2 className="title-bar-text" id="edit-panel-title">
          Edit
        </h2>
      </div>
      <div className="window-body">
        <div className="field-row">
          <button
            onClick={() => dispatch(undo(undoLimit))}
            disabled={!canUndo}
            aria-keyshortcuts="Control+Z Meta+Z"
            title="Undo (Ctrl+Z)"
          >
            Undo
          </button>
          <button
            onClick={() => dispatch(redo())}
            disabled={!canRedo}
            aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
            title="Redo (Ctrl+Shift+Z)"
          >
            Redo
          </button>
          {/* Clear goes into the history, so Undo brings the drawing back. */}
          <button
            onClick={() =>
              dispatch(endStroke({ stroke: clearStroke(), historyIndex }))
            }
            disabled={!canClear}
            title="Clear the canvas (Undo brings it back)"
          >
            Clear
          </button>
          <button
            onClick={() => dispatch(replaying ? stopReplay() : startReplay())}
            disabled={!canClear && !replaying}
            title="Watch the drawing being drawn again"
          >
            {replaying ? "Stop" : "Replay"}
          </button>
        </div>
      </div>
    </section>
  );
};
