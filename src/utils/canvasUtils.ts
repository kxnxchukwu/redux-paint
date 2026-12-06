import { Point } from "./types";
import { DEFAULT_BRUSH_SIZE } from "../constants";

export const clearCanvas = (canvas: HTMLCanvasElement): void => {
  const context = canvas.getContext("2d");

  if (!context) {
    return;
  }

  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
};

interface SetCanvasSizeOptions {
  canvas: HTMLCanvasElement;
  height: number;
  width: number;
}

export const setCanvasSize = ({
  canvas,
  height,
  width,
}: SetCanvasSizeOptions): void => {
  // Render at 2x for sharp lines on high-density screens. The displayed size
  // is controlled by CSS so the canvas can scale to fit any screen.
  const scale = 2;
  canvas.width = width * scale;
  canvas.height = height * scale;

  canvas.getContext("2d")?.scale(scale, scale);
};

interface DrawStrokeOptions {
  context: CanvasRenderingContext2D;
  points: Point[];
  colour: string;
  width?: number;
}

export const drawStroke = ({
  context,
  points,
  colour,
  width = DEFAULT_BRUSH_SIZE,
}: DrawStrokeOptions) => {
  if (!points.length) {
    return;
  }

  // A tap leaves a single point, which a path would not show: draw a dot.
  if (points.length === 1) {
    context.fillStyle = colour;
    context.beginPath();
    context.arc(points[0].x, points[0].y, width / 2, 0, Math.PI * 2);
    context.fill();
    return;
  }

  context.strokeStyle = colour;
  context.lineWidth = width;
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  points.forEach((point) => {
    context.lineTo(point.x, point.y);
  });
  // Stroke once per path rather than once per point, which made long
  // strokes progressively slower to draw.
  context.stroke();
};

export const getCanvasImage = (
  canvas: HTMLCanvasElement | null
): Promise<null | Blob> => {
  return new Promise((resolve, reject) => {
    if (!canvas) {
      return reject(null);
    }
    canvas.toBlob(resolve);
  });
};
