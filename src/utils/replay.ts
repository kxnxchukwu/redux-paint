import { Stroke } from "./types";
import { clearCanvas, drawStroke } from "./canvasUtils";

/** Roughly twice the speed the points were drawn at (pointer events ~60/s). */
const MS_PER_POINT = 8;
const MIN_DURATION = 1000;
const MAX_DURATION = 10000;

export const replayDuration = (strokes: Stroke[]) => {
  const points = totalPoints(strokes);
  return Math.min(Math.max(points * MS_PER_POINT, MIN_DURATION), MAX_DURATION);
};

export const totalPoints = (strokes: Stroke[]) =>
  strokes.reduce((sum, s) => sum + s.points.length, 0);

/**
 * Draws a drawing progressively onto an already-cleared context: each call
 * draws up to `points` points in total. Strokes finished in earlier calls are
 * not drawn again; the stroke in progress is redrawn from its start, which
 * is invisible because strokes are opaque.
 */
export const createReplayer = (
  context: CanvasRenderingContext2D,
  strokes: Stroke[]
) => {
  let finished = 0;
  return {
    drawTo(points: number) {
      let budget = points;
      for (let index = 0; index < strokes.length && budget > 0; index++) {
        const stroke = strokes[index];
        if (budget < stroke.points.length) {
          drawStroke({
            context,
            ...stroke,
            points: stroke.points.slice(0, Math.max(budget, 1)),
          });
          break;
        }
        budget -= stroke.points.length;
        if (index >= finished) {
          drawStroke({ context, ...stroke });
          finished = index + 1;
        }
      }
    },
    get done() {
      return finished >= strokes.length;
    },
  };
};

/**
 * Redraw the strokes from a blank canvas, point by point, then call onDone.
 * Returns a function that cancels the animation.
 */
export const animateStrokes = (
  canvas: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  strokes: Stroke[],
  onDone: () => void
): (() => void) => {
  const total = totalPoints(strokes);
  const duration = replayDuration(strokes);
  const replayer = createReplayer(context, strokes);
  let frame = 0;
  let start: number | undefined;

  clearCanvas(canvas);

  const step = (now: number) => {
    start ??= now;
    replayer.drawTo(Math.ceil(((now - start) / duration) * total));
    if (replayer.done) {
      onDone();
      return;
    }
    frame = requestAnimationFrame(step);
  };

  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
};
