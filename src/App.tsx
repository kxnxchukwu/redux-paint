import {
  ReactElement,
  useEffect,
  PointerEvent,
  useCallback,
  useRef,
} from "react";
import { WIDTH, HEIGHT } from "./constants";
import "./App.css";
import { clearCanvas, drawStroke, setCanvasSize } from "./utils/canvasUtils";
import { useSelector } from "react-redux";

import { ColourPanel } from "./shared/ColourPanel";
import { EditPanel } from "./shared/EditPanel";
import {
  beginStroke,
  currentStrokeSelector,
  toStroke,
  updateStroke,
} from "./modules/currentStroke/slice";
import { historyIndexSelector } from "./modules/historyIndex/slice";
import { strokesSelector } from "./modules/strokes/slice";
import { endStroke } from "./modules/sharedActions";
import { useCanvas } from "./CanvasContext";
import { FilePanel } from "./shared/FilePanel";
import ModalLayer from "./ModalLayer";
import { Point } from "./utils/types";
import { visibleStrokes } from "./utils/history";
import { ToolsPanel } from "./shared/ToolsPanel";
import { projectSelector, windowTitle } from "./modules/project/slice";
import { loadProject } from "./modules/strokes/slice";
import { replayingSelector, stopReplay } from "./modules/replay/slice";
import { dismissNotice, showNotice } from "./modules/notice/slice";
import { animateStrokes } from "./utils/replay";
import {
  clearAddressBar,
  sharedProjectId,
  showInAddressBar,
} from "./utils/shareLink";
import {
  deleteKeyFromHash,
  forgetDeleteKey,
  rememberDeleteKey,
} from "./utils/deleteKeys";
import { StatusBar } from "./shared/StatusBar";
import { useAppDispatch } from "./store";

function App(): ReactElement {
  const dispatch = useAppDispatch();
  const canvasRef = useCanvas();
  const currentStroke = useSelector(currentStrokeSelector);
  const isDrawing = !!currentStroke.points.length;
  const historyIndex = useSelector(historyIndexSelector);
  const strokes = useSelector(strokesSelector);
  const openProject = useSelector(projectSelector);
  const title = windowTitle(openProject);
  const replaying = useSelector(replayingSelector);

  // Open a shared link (/?p=<id>) once on start. A delete link also has
  // #delete=<key>: keep the key in this browser and take it out of the
  // address bar, so it isn't shared by accident.
  const openedSharedLink = useRef(false);
  useEffect(() => {
    const id = sharedProjectId();
    if (!id || openedSharedLink.current) {
      return;
    }
    openedSharedLink.current = true;
    const deleteKey = deleteKeyFromHash();
    if (deleteKey) {
      rememberDeleteKey(id, deleteKey);
      showInAddressBar(id);
    }
    dispatch(showNotice({ text: "Opening shared drawing…", persist: true }));
    dispatch(loadProject(id))
      .unwrap()
      .then(() =>
        dispatch(
          deleteKey
            ? showNotice("You can delete this drawing from Load in this browser.")
            : dismissNotice()
        )
      )
      .catch((message) => {
        if (deleteKey) forgetDeleteKey(id);
        dispatch(
          showNotice({
            text: `Couldn't open the shared drawing: ${message}`,
            persist: true,
          })
        );
      });
  }, [dispatch]);

  // Keep the address bar pointing at the open project, so it can be copied.
  // When the open project is deleted, the link no longer works: drop it.
  const hadProject = useRef(false);
  useEffect(() => {
    if (openProject) {
      showInAddressBar(openProject.id);
    } else if (hadProject.current) {
      clearAddressBar();
    }
    hadProject.current = !!openProject;
  }, [openProject]);

  // Keep the browser tab in step with the title bar.
  useEffect(() => {
    document.title = title;
  }, [title]);
  const getCanvasWithContext = useCallback(
    (
      canvas: HTMLCanvasElement = canvasRef.current as HTMLCanvasElement
    ): {
      canvas: HTMLCanvasElement;
      context: CanvasRenderingContext2D | null;
    } => {
      return { canvas, context: canvas?.getContext("2d") };
    },
    [canvasRef]
  );

  useEffect(() => {
    const { canvas, context } = getCanvasWithContext();

    if (!context || !canvas || replaying) {
      return;
    }

    requestAnimationFrame(() => {
      clearCanvas(canvas);

      visibleStrokes(strokes, historyIndex).forEach((stroke) =>
        drawStroke({ context, ...stroke })
      );
    });
  }, [historyIndex, strokes, getCanvasWithContext, replaying]);

  useEffect(() => {
    const { canvas, context } = getCanvasWithContext();
    if (!replaying || !canvas || !context) {
      return;
    }
    return animateStrokes(
      canvas,
      context,
      visibleStrokes(strokes, historyIndex),
      () => dispatch(stopReplay())
    );
  }, [replaying, strokes, historyIndex, getCanvasWithContext, dispatch]);

  useEffect(() => {
    const { canvas, context } = getCanvasWithContext();

    if (!canvas || !context) {
      return;
    }

    setCanvasSize({ canvas, height: HEIGHT, width: WIDTH });

    context.lineJoin = "round";
    context.lineCap = "round";

    clearCanvas(canvas);
  }, [getCanvasWithContext]);

  useEffect(() => {
    const { context } = getCanvasWithContext();

    if (!context) {
      return;
    }

    requestAnimationFrame(() => {
      drawStroke({ context, ...toStroke(currentStroke) });
    });
  }, [currentStroke, getCanvasWithContext]);

  // The canvas is drawn at a fixed logical size (WIDTH x HEIGHT) but scaled
  // with CSS to fit the screen, so map pointer positions back into logical
  // coordinates. Saved drawings then look the same on every device.
  const toCanvasPoint = (event: PointerEvent<HTMLCanvasElement>): Point => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) * WIDTH) / rect.width,
      y: ((event.clientY - rect.top) * HEIGHT) / rect.height,
    };
  };

  const startDrawing = (event: PointerEvent<HTMLCanvasElement>) => {
    // Primary button / single finger / pen tip only.
    if (!event.isPrimary || event.button !== 0 || replaying) {
      return;
    }
    // Keep receiving moves even if the pointer leaves the canvas.
    event.currentTarget.setPointerCapture(event.pointerId);
    dispatch(beginStroke(toCanvasPoint(event)));
  };

  const endDrawing = () => {
    if (isDrawing) {
      dispatch(endStroke({ stroke: toStroke(currentStroke), historyIndex }));
    }
  };

  const draw = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !event.isPrimary) {
      return;
    }

    dispatch(updateStroke(toCanvasPoint(event)));
  };

  return (
    <div className="window app-window">
      <header className="title-bar">
        <h1 className="title-bar-text">{title}</h1>
      </header>
      <main className="window-body app-body">
        <div className="canvas-area">
          <div className="canvas-frame">
            <canvas
              ref={canvasRef}
              className={currentStroke.erasing ? "erasing" : undefined}
              role="img"
              aria-label="Drawing canvas. Draw with a mouse, finger or stylus."
              onPointerDown={startDrawing}
              onPointerMove={draw}
              onPointerUp={endDrawing}
              onPointerCancel={endDrawing}
            />
          </div>
        </div>
        <div className="toolbar" role="toolbar" aria-label="Paint tools">
          <EditPanel />
          <ToolsPanel />
          <ColourPanel />
          <FilePanel />
        </div>
      </main>
      <StatusBar />
      <ModalLayer />
    </div>
  );
}

export default App;
