import { ReactElement, useState } from "react";
import { useCanvas } from "../CanvasContext";
import { getCanvasImage } from "../utils/canvasUtils";
import { saveAs } from "file-saver";
import { useDispatch, useSelector } from "react-redux";
import { show } from "../modules/modals/slice";
import { projectSelector, windowTitle } from "../modules/project/slice";
import { showNotice } from "../modules/notice/slice";
import { shareLink, shareUrl } from "../utils/shareLink";
import { strokesSelector } from "../modules/strokes/slice";
import { historyIndexSelector } from "../modules/historyIndex/slice";
import { visibleStrokes } from "../utils/history";

/** "Debbie's House" -> "Debbie's House.gif"; characters files can't have go. */
const fileName = (name: string | undefined, extension: string) =>
  `${(name ?? "drawing").replace(/[\\/:*?"<>|]+/g, "-").trim() || "drawing"}.${extension}`;

export const FilePanel = (): ReactElement => {
  const dispatch = useDispatch();
  const canvasRef = useCanvas();
  const openProject = useSelector(projectSelector);
  const strokes = useSelector(strokesSelector);
  const historyIndex = useSelector(historyIndexSelector);
  const visible = visibleStrokes(strokes, historyIndex);
  const [makingGif, setMakingGif] = useState(false);

  // The replay as an animated GIF. The encoder is loaded only when needed.
  const exportGif = async () => {
    setMakingGif(true);
    dispatch(showNotice({ text: "Making GIF…", persist: true }));
    try {
      const { replayToGif } = await import("../utils/gif");
      let shown = 0;
      const gif = await replayToGif(visible, (fraction) => {
        const percent = Math.floor(fraction * 10) * 10;
        if (percent > shown) {
          shown = percent;
          dispatch(showNotice({ text: `Making GIF… ${percent}%`, persist: true }));
        }
      });
      saveAs(gif, fileName(openProject?.name, "gif"));
      dispatch(showNotice("GIF saved."));
    } catch {
      dispatch(showNotice("Couldn't make the GIF."));
    } finally {
      setMakingGif(false);
    }
  };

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

    saveAs(file, fileName(openProject?.name, "png"));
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
          <button
            onClick={exportToFile}
            aria-label="Export picture as PNG"
            title="Save the picture as a PNG"
          >
            PNG
          </button>
          <button
            onClick={exportGif}
            disabled={makingGif || visible.length === 0}
            aria-label="Export replay as GIF"
            title="Save the replay as an animated GIF"
          >
            GIF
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
