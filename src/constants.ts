export const WIDTH: number = 1024;
export const HEIGHT: number = 768;

/** Brush sizes offered in the Tools panel, in canvas pixels. */
export const BRUSH_SIZES = [2, 5, 10, 20] as const;
/** The only size before sizes existed, so older drawings still load the same. */
export const DEFAULT_BRUSH_SIZE = 5;
/** The canvas background; the eraser paints with it. */
export const CANVAS_BACKGROUND = "#ffffff";
