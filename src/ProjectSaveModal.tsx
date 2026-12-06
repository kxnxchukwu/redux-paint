import { FormEvent, ReactElement, useState } from "react";
import { useSelector } from "react-redux";
import { hide } from "./modules/modals/slice";
import { useCanvas } from "./CanvasContext";
import { getCanvasImage } from "./utils/canvasUtils";
import { getBase64Thumbnail } from "./utils/scaler";
import { strokesSelector } from "./modules/strokes/slice";
import { historyIndexSelector } from "./modules/historyIndex/slice";
import { visibleStrokes } from "./utils/history";
import { useAppDispatch } from "./store";
import { Modal } from "./shared/Modal";
import { getErrorMessage, useSaveProjectMutation } from "./api/projectsApi";

export default function ProjectSaveModal(): ReactElement {
  const [projectName, setProjectName] = useState("");
  const dispatch = useAppDispatch();
  const canvasRef = useCanvas();
  const strokes = useSelector(strokesSelector);
  const historyIndex = useSelector(historyIndexSelector);
  const [saveProject, { isLoading: saving, error }] = useSaveProjectMutation();
  const close = () => dispatch(hide());
  const trimmedName = projectName.trim();

  const onProjectSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trimmedName || saving) {
      return;
    }

    const file = await getCanvasImage(canvasRef.current);

    if (!file) {
      return;
    }

    const thumbnail = await getBase64Thumbnail({ file, scale: 0.1 });
    try {
      await saveProject({
        name: trimmedName,
        image: thumbnail,
        // Only what is on the canvas: undone strokes, and anything before a
        // Clear, are not part of the drawing.
        strokes: visibleStrokes(strokes, historyIndex),
      }).unwrap();
      close();
    } catch {
      // The error is shown below; keep the dialog open to retry.
    }
  };

  return (
    <Modal title="Save project" onClose={close}>
      <form className="window-body" onSubmit={onProjectSave}>
        <div className="field-row-stacked">
          <label htmlFor="projectName">Project name</label>
          <input
            id="projectName"
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            required
            maxLength={80}
            autoComplete="off"
          />
        </div>
        {error && <p role="alert">Couldn't save: {getErrorMessage(error)}</p>}
        <div className="field-row modal-actions">
          <button type="submit" disabled={!trimmedName || saving}>
            {saving ? "Saving…" : "Save"}
          </button>
          <button type="button" onClick={close}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}
