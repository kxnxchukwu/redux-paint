// @vitest-environment node
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Handler, HandlerEvent } from "@netlify/functions";

// An in-memory stand-in for the parts of the MongoDB driver the function uses.
type Doc = Record<string, unknown>;
const docs: Doc[] = [];
const project = (doc: Doc, projection: Record<string, 0 | 1> = {}) => {
  const fields = Object.entries(projection);
  const including = fields.filter(([k, v]) => v === 1 && k !== "_id");
  const out: Doc = including.length
    ? Object.fromEntries(including.map(([k]) => [k, doc[k]]))
    : { ...doc };
  fields.filter(([, v]) => v === 0).forEach(([k]) => delete out[k]);
  return structuredClone(out);
};
vi.mock("mongodb", () => {
  const collection = {
    findOne: async (q: Doc, o?: { projection?: Record<string, 0 | 1> }) => {
      const doc = docs.find((d) => d.id === q.id);
      return doc ? project(doc, o?.projection) : null;
    },
    find: (_q: Doc, o?: { projection?: Record<string, 0 | 1> }) => ({
      sort: () => ({
        toArray: async () => [...docs].reverse().map((d) => project(d, o?.projection)),
      }),
    }),
    insertOne: async (doc: Doc) => {
      docs.push({ _id: docs.length + 1, ...structuredClone(doc) });
      return { insertedId: docs.length };
    },
    deleteOne: async (q: Doc) => {
      const i = docs.findIndex((d) => d.id === q.id);
      if (i >= 0) docs.splice(i, 1);
      return { deletedCount: i >= 0 ? 1 : 0 };
    },
  };
  return {
    MongoClient: class {
      async connect() {}
      db() {
        return { collection: () => collection };
      }
    },
  };
});

let handler: Handler;
beforeAll(async () => {
  process.env.MONGODB_URI = "mongodb://fake";
  process.env.DB_NAME = "test";
  process.env.ADMIN_DELETE_KEY = "admin-secret";
  // A variable path keeps the app's type-check out of the function, which
  // has its own (see .netlify/functions/tsconfig.json).
  const path = "../../.netlify/functions/projects.mts";
  ({ handler } = await import(/* @vite-ignore */ path));
});
beforeEach(() => {
  docs.length = 0;
});

const call = async (event: Partial<HandlerEvent>) => {
  const res = (await handler(
    { headers: {}, queryStringParameters: {}, ...event } as HandlerEvent,
    {} as never
  )) as { statusCode: number; body: string };
  return { status: res.statusCode, body: JSON.parse(res.body) };
};

const drawing = {
  name: "  Scrambles ",
  image: "data:image/png;base64,AAAA",
  strokes: [{ colour: "#000", width: 5, points: [{ x: 1, y: 2 }], extra: 1 }],
};
const save = (body: unknown = drawing) =>
  call({ httpMethod: "POST", body: JSON.stringify(body) });
const remove = (id: string, key?: string) =>
  call({
    httpMethod: "DELETE",
    queryStringParameters: { id },
    headers: key ? { "x-delete-key": key } : {},
  });

describe("saving", () => {
  it("returns a delete key once and stores only its hash", async () => {
    const { status, body } = await save();
    expect(status).toBe(200);
    expect(body.name).toBe("Scrambles");
    expect(body.deleteKey).toMatch(/^[\w-]{32}$/);
    expect(body).not.toHaveProperty("deleteKeyHash");

    const stored = docs[0];
    expect(stored.deleteKeyHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(stored)).not.toContain(body.deleteKey);
    // Unknown fields are dropped.
    expect(stored.strokes).toEqual([
      { colour: "#000", width: 5, points: [{ x: 1, y: 2 }] },
    ]);
  });

  it("never sends the hash back", async () => {
    const { body: saved } = await save();
    const one = await call({ httpMethod: "GET", queryStringParameters: { id: saved.id } });
    const list = await call({ httpMethod: "GET" });
    expect(one.body).not.toHaveProperty("deleteKeyHash");
    expect(list.body[0]).toEqual({ id: saved.id, name: "Scrambles", image: drawing.image });
  });

  it.each([
    ["no name", { ...drawing, name: " " }],
    ["a non-image thumbnail", { ...drawing, image: "javascript:alert(1)" }],
    ["a bad point", { ...drawing, strokes: [{ colour: "#000", points: [{ x: "1", y: 2 }] }] }],
    ["a huge width", { ...drawing, strokes: [{ colour: "#000", width: 1e9, points: [] }] }],
  ])("rejects %s", async (_label, body) => {
    const { status } = await save(body);
    expect(status).toBe(400);
    expect(docs).toHaveLength(0);
  });

  it("rejects oversized requests", async () => {
    const { status } = await call({ httpMethod: "POST", body: "x".repeat(2_000_001) });
    expect(status).toBe(413);
  });
});

describe("deleting", () => {
  it("works with the drawing's own key", async () => {
    const { body: saved } = await save();
    expect((await remove(saved.id, saved.deleteKey)).status).toBe(200);
    expect(docs).toHaveLength(0);
  });

  it("refuses a missing or wrong key, including another drawing's", async () => {
    const { body: a } = await save();
    const { body: b } = await save();
    expect((await remove(a.id)).status).toBe(400);
    expect((await remove(a.id, "guess")).status).toBe(403);
    expect((await remove(a.id, b.deleteKey)).status).toBe(403);
    expect(docs).toHaveLength(2);
  });

  it("lets the admin key delete drawings saved before keys existed", async () => {
    docs.push({ _id: 1, id: "old", name: "Old", image: "data:image/png,", strokes: [] });
    expect((await remove("old", "anything")).status).toBe(403);
    expect((await remove("old", "admin-secret")).status).toBe(200);
  });

  it("says when the drawing doesn't exist", async () => {
    expect((await remove("nope", "admin-secret")).status).toBe(404);
  });
});
