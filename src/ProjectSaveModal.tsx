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
import { deleteLink } from "./utils/deleteKeys";
import { SavedProject } from "./utils/types";

export default function ProjectSaveModal(): ReactElement {
  const [projectName, setProjectName] = useState("");
  const dispatch = useAppDispatch();
  const canvasRef = useCanvas();
  const strokes = useSelector(strokesSelector);
  const historyIndex = useSelector(historyIndexSelector);
  const [saveProject, { isLoading: saving, error }] = useSaveProjectMutation();
  const close = () => dispatch(hide());
  const trimmedName = projectName.trim();
  const [saved, setSaved] = useState<SavedProject | null>(null);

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
      const project = await saveProject({
        name: trimmedName,
        image: thumbnail,
        // Only what is on the canvas: undone strokes, and anything before a
        // Clear, are not part of the drawing.
        strokes: visibleStrokes(strokes, historyIndex),
      }).unwrap();
      setSaved(project);
    } catch {
      // The error is shown below; keep the dialog open to retry.
    }
  };

  if (saved) {
    return <SavedDialog project={saved} onClose={close} />;
  }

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

/**
 * After saving: the delete link, for deleting the drawing from another
 * device or after this browser's data is cleared.
 */
function SavedDialog({
  project,
  onClose,
}: {
  project: SavedProject;
  onClose: () => void;
}): ReactElement {
  const link = deleteLink(project.id, project.deleteKey);
  const [copied, setCopied] = useState<boolean | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Modal title="Saved" onClose={onClose}>
      <div className="window-body saved-dialog">
        <p>
          <strong>{project.name}</strong> is saved. You can delete it from Load
          in this browser.
        </p>
        <div className="field-row-stacked">
          <label htmlFor="deleteLink">
            Keep this link to delete it from another device, or if this
            browser's data is cleared. Anyone with it can delete the drawing.
          </label>
          <input
            id="deleteLink"
            type="text"
            readOnly
            value={link}
            onFocus={(e) => e.currentTarget.select()}
          />
        </div>
        <p role="status" className="saved-dialog-status">
          {copied === true && "Delete link copied."}
          {copied === false && "Couldn't copy. Select the link and copy it."}
        </p>
        <div className="field-row modal-actions">
          <button type="button" onClick={copy}>
            Copy link
          </button>
          <button type="button" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </Modal>
  );
}
