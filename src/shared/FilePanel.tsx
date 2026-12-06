import { ReactElement } from "react";
import { useCanvas } from "../CanvasContext";
import { getCanvasImage } from "../utils/canvasUtils";
import { saveAs } from "file-saver";
import { useDispatch, useSelector } from "react-redux";
import { show } from "../modules/modals/slice";
import { projectSelector, windowTitle } from "../modules/project/slice";
import { showNotice } from "../modules/notice/slice";
import { shareLink, shareUrl } from "../utils/shareLink";

export const FilePanel = (): ReactElement => {
  const dispatch = useDispatch();
  const canvasRef = useCanvas();
  const openProject = useSelector(projectSelector);

  // Links point at a saved project, so Share needs one to be open.
  const share = async () => {
    if (!openProject) {
      return;
    }
    try {
      const result = await shareLink(
        shareUrl(openProject.id),
        windowTitle(openProject)
      );
      if (result === "copied") {
        dispatch(showNotice(`Link to "${openProject.name}" copied`));
      }
    } catch {
      dispatch(
        showNotice({
          text: `Couldn't copy the link. It's in the address bar: ${shareUrl(openProject.id)}`,
          persist: true,
        })
      );
    }
  };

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
          <button
            onClick={share}
            disabled={!openProject}
            title={
              openProject
                ? "Copy a link to this saved drawing"
                : "Save or load a drawing to share a link to it"
            }
          >
            Share
          </button>
        </div>
      </div>
    </section>
  );
};
