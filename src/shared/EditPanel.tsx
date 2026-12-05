import { ReactElement, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { historyIndexSelector, redo, undo } from "../modules/historyIndex/slice";
import { strokesLengthSelector } from "../modules/strokes/slice";

export const EditPanel = (): ReactElement => {
  const dispatch = useDispatch();
  const undoLimit = useSelector(strokesLengthSelector);
  const historyIndex = useSelector(historyIndexSelector);
  const canUndo = historyIndex < undoLimit;
  const canRedo = historyIndex > 0;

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
        </div>
      </div>
    </section>
  );
};
