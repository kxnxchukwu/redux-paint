import { ReactElement } from "react";
import { useCanvas } from "../CanvasContext";
import { getCanvasImage } from "../utils/canvasUtils";
import { saveAs } from "file-saver";
import { useDispatch } from "react-redux";
import { show } from "../modules/modals/slice";

export const FilePanel = (): ReactElement => {
  const dispatch = useDispatch();
  const canvasRef = useCanvas();

  const exportToFile = async (): Promise<void> => {
    const file = await getCanvasImage(canvasRef.current);

    if (!file) {
      return;
    }

    saveAs(file, "drawing.png");
  };
  return (
    <section className="window panel" aria-labelledby="file-panel-title">
      <div className="title-bar">
        <h2 className="title-bar-text" id="file-panel-title">
          File
        </h2>
      </div>
      <div className="window-body">
        <div className="field-row">
          <button onClick={exportToFile} aria-label="Export as PNG">
            Export
          </button>
          <button
            onClick={() => dispatch(show("PROJECTS_SAVE_MODAL"))}
          >
            Save
          </button>
          <button
            onClick={() => dispatch(show("PROJECTS_MODAL"))}
          >
            Load
          </button>
        </div>
      </div>
    </section>
  );
};
