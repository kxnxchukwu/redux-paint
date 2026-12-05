import { FormEvent, ReactElement, useState } from "react";
import { hide } from "./modules/modals/slice";
import { useCanvas } from "./CanvasContext";
import { getCanvasImage } from "./utils/canvasUtils";
import { getBase64Thumbnail } from "./utils/scaler";
import { saveProject } from "./modules/strokes/slice";
import { useAppDispatch } from "./store";
import { Modal } from "./shared/Modal";

export default function ProjectSaveModal(): ReactElement {
  const [projectName, setProjectName] = useState("");
  const dispatch = useAppDispatch();
  const canvasRef = useCanvas();
  const close = () => dispatch(hide());
  const trimmedName = projectName.trim();

  const onProjectSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trimmedName) {
      return;
    }

    const file = await getCanvasImage(canvasRef.current);

    if (!file) {
      return;
    }

    const thumbnail = await getBase64Thumbnail({ file, scale: 0.1 });
    dispatch(saveProject({ projectName: trimmedName, thumbnail }));
    setProjectName("");
    close();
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
        <div className="field-row modal-actions">
          <button type="submit" disabled={!trimmedName}>
            Save
          </button>
          <button type="button" onClick={close}>
            Cancel
          </button>
        </div>
      </form>
    </Modal>
  );
}
