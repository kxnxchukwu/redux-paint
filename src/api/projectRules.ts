/**
 * What a saved project may contain. Shared by the app and the Netlify
 * function, so the server rejects what the app would never send.
 */
// Kept free of app imports so the function can use it without pulling in
// browser code. These match Stroke and NewProject in utils/types.
interface CheckedStroke {
  points: { x: number; y: number }[];
  colour: string;
  width?: number;
  clear?: boolean;
}

interface CheckedProject {
  name: string;
  image: string;
  strokes: CheckedStroke[];
}

export const LIMITS = {
  /** Request body, in bytes. Netlify allows 6MB; drawings are far smaller. */
  body: 2_000_000,
  name: 80,
  /** The thumbnail data URL (about 200x150 PNG). */
  image: 300_000,
  strokes: 5_000,
  points: 100_000,
  colour: 32,
  width: 100,
} as const;

/** The header that carries a drawing's delete key (or the admin key). */
export const DELETE_KEY_HEADER = "X-Delete-Key";

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/**
 * Check a project sent for saving. Returns the cleaned project (only known
 * fields, name trimmed) or a message saying what is wrong.
 */
export function validateNewProject(
  input: unknown
): { ok: true; project: CheckedProject } | { ok: false; error: string } {
  const fail = (error: string) => ({ ok: false as const, error });
  if (!input || typeof input !== "object") return fail("Expected a project.");
  const { name, image, strokes } = input as Record<string, unknown>;

  if (typeof name !== "string" || !name.trim()) return fail("A name is required.");
  if (name.trim().length > LIMITS.name)
    return fail(`Names can be up to ${LIMITS.name} characters.`);

  if (typeof image !== "string" || !image.startsWith("data:image/"))
    return fail("A thumbnail image is required.");
  if (image.length > LIMITS.image) return fail("The thumbnail is too large.");

  if (!Array.isArray(strokes)) return fail("Strokes are required.");
  if (strokes.length > LIMITS.strokes) return fail("The drawing is too large.");

  let points = 0;
  const cleaned: CheckedStroke[] = [];
  for (const stroke of strokes as unknown[]) {
    if (!stroke || typeof stroke !== "object") return fail("Invalid stroke.");
    const s = stroke as Record<string, unknown>;
    if (!Array.isArray(s.points)) return fail("Invalid stroke.");
    if (typeof s.colour !== "string" || s.colour.length > LIMITS.colour)
      return fail("Invalid stroke colour.");
    if (
      s.width !== undefined &&
      (!isFiniteNumber(s.width) || s.width <= 0 || s.width > LIMITS.width)
    )
      return fail("Invalid stroke width.");

    points += s.points.length;
    if (points > LIMITS.points) return fail("The drawing is too large.");
    for (const p of s.points as unknown[]) {
      const { x, y } = (p ?? {}) as Record<string, unknown>;
      if (!isFiniteNumber(x) || !isFiniteNumber(y)) return fail("Invalid point.");
    }

    cleaned.push({
      points: (s.points as { x: number; y: number }[]).map(({ x, y }) => ({ x, y })),
      colour: s.colour,
      ...(s.width !== undefined && { width: s.width as number }),
      ...(s.clear === true && { clear: true }),
    });
  }

  return { ok: true, project: { name: name.trim(), image, strokes: cleaned } };
}
