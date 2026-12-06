import { GIFEncoder, applyPalette, quantize } from "gifenc";
import { HEIGHT, WIDTH } from "../constants";
import { Stroke } from "./types";
import { createReplayer, replayDuration, totalPoints } from "./replay";

/** Half the drawing size: sharp enough to share, small enough to send. */
const SCALE = 0.5;
/** GIF delays are in hundredths of a second; 80ms is 12.5 frames a second. */
const FRAME_MS = 80;
/** How long the finished drawing shows before the GIF loops. */
const HOLD_MS = 2500;

const nextTask = () => new Promise((resolve) => setTimeout(resolve));

/**
 * Encode the drawing's replay as a looping GIF, at the same pace as Replay.
 * Yields between frames so the page stays responsive; onProgress gets 0-1.
 */
export async function replayToGif(
  strokes: Stroke[],
  onProgress: (fraction: number) => void = () => {}
): Promise<Blob> {
  const width = WIDTH * SCALE;
  const height = HEIGHT * SCALE;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is not available.");

  context.scale(SCALE, SCALE);
  context.lineJoin = "round";
  context.lineCap = "round";
  const clear = () => {
    context.fillStyle = "white";
    context.fillRect(0, 0, WIDTH, HEIGHT);
  };
  const pixels = () => context.getImageData(0, 0, width, height).data;

  const total = totalPoints(strokes);
  const frames = Math.max(2, Math.ceil(replayDuration(strokes) / FRAME_MS));
  const pointsAt = (frame: number) => Math.ceil((frame / frames) * total);

  // One palette for every frame, so colours don't flicker between frames.
  // It is built from snapshots along the way as well as the end, since the
  // eraser can paint over colours that are gone by the last frame.
  const samples: Uint8ClampedArray[] = [];
  clear();
  const sampler = createReplayer(context, strokes);
  for (const fraction of [0.25, 0.5, 0.75, 1]) {
    sampler.drawTo(pointsAt(Math.round(fraction * frames)));
    samples.push(pixels());
  }
  const combined = new Uint8ClampedArray(samples.length * samples[0].length);
  samples.forEach((sample, i) => combined.set(sample, i * sample.length));
  const palette = quantize(combined, 256);

  const gif = GIFEncoder();
  clear();
  const replayer = createReplayer(context, strokes);
  for (let frame = 1; frame <= frames; frame++) {
    replayer.drawTo(pointsAt(frame));
    gif.writeFrame(applyPalette(pixels(), palette), width, height, {
      // Given once, it becomes the global palette for every frame.
      ...(frame === 1 && { palette }),
      delay: frame === frames ? HOLD_MS : FRAME_MS,
      repeat: 0, // loop forever
    });
    onProgress(frame / frames);
    await nextTask();
  }
  gif.finish();
  return new Blob([gif.bytes() as BlobPart], { type: "image/gif" });
}
