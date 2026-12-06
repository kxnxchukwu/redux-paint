import { Stroke } from "./types";
import { clearCanvas, drawStroke } from "./canvasUtils";

/** Roughly twice the speed the points were drawn at (pointer events ~60/s). */
const MS_PER_POINT = 8;
const MIN_DURATION = 1000;
const MAX_DURATION = 10000;

export const replayDuration = (strokes: Stroke[]) => {
  const points = strokes.reduce((sum, s) => sum + s.points.length, 0);
  return Math.min(Math.max(points * MS_PER_POINT, MIN_DURATION), MAX_DURATION);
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
  const total = strokes.reduce((sum, s) => sum + s.points.length, 0);
  const duration = replayDuration(strokes);
  let finished = 0; // strokes already drawn in full
  let frame = 0;
  let start: number | undefined;

  clearCanvas(canvas);

  const step = (now: number) => {
    start ??= now;
    let budget = Math.ceil(((now - start) / duration) * total);

    // Strokes before `finished` are on the canvas already; spend the point
    // budget on the rest, drawing the one in progress up to where it's reached.
    let index = 0;
    for (; index < strokes.length && budget > 0; index++) {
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

    if (finished >= strokes.length) {
      onDone();
      return;
    }
    frame = requestAnimationFrame(step);
  };

  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
};
