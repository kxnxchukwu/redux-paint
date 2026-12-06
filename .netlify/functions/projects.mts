import { Handler } from "@netlify/functions";
import { MongoClient, Db, Collection } from "mongodb";
import { nanoid } from "nanoid";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import {
  DELETE_KEY_HEADER,
  LIMITS,
  validateNewProject,
} from "../../src/api/projectRules";

// Define environment variables
const MONGODB_URI = process.env.MONGODB_URI as string;
const DB_NAME = process.env.DB_NAME as string;
// Optional: lets the site owner delete any drawing (old ones have no key).
const ADMIN_DELETE_KEY = process.env.ADMIN_DELETE_KEY;

if (!MONGODB_URI) {
  throw new Error(
    "Please define the MONGODB_URI environment variable inside .env"
  );
}

if (!DB_NAME) {
  throw new Error("Please define the DB_NAME environment variable inside .env");
}

// MongoDB client and database
let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectToDatabase(): Promise<Db> {
  if (db) {
    return db;
  }
  if (!client) {
    client = new MongoClient(MONGODB_URI);
    await client.connect();
  }
  db = client.db(DB_NAME);
  return db;
}

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  points: Point[];
  colour: string;
  width?: number;
  clear?: boolean;
}

interface Project {
  id: string;
  name: string;
  strokes: Stroke[];
  image: string;
  /**
   * SHA-256 of the drawing's delete key. The key itself is returned once, to
   * the browser that saved the drawing, and never stored. Drawings saved
   * before keys existed have none.
   */
  deleteKeyHash?: string;
}

const hash = (key: string) => createHash("sha256").update(key).digest();

// Constant-time comparison, so response times don't leak how close a guess is.
const sameHash = (a: Buffer, b: Buffer) =>
  a.length === b.length && timingSafeEqual(a, b);

const json = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

// API Handler
export const handler: Handler = async (event, _context) => {
  const { httpMethod, body, queryStringParameters, headers } = event;

  try {
    const database = await connectToDatabase();
    const projectsCollection: Collection<Project> =
      database.collection("projects");

    switch (httpMethod) {
      case "GET": {
        const id = queryStringParameters?.id;

        // GET ?id=... returns one project, strokes included.
        if (id) {
          const project = await projectsCollection.findOne(
            { id },
            { projection: { _id: 0, deleteKeyHash: 0 } }
          );
          if (!project) {
            return json(404, { error: "Project not found." });
          }
          return json(200, project);
        }

        // The list only needs what the Load dialog shows; strokes can be
        // thousands of points per drawing, so they are fetched per project.
        const projects = await projectsCollection
          .find({}, { projection: { _id: 0, id: 1, name: 1, image: 1 } })
          .sort({ _id: -1 }) // newest first
          .toArray();
        return json(200, projects);
      }

      case "POST": {
        if ((body?.length ?? 0) > LIMITS.body) {
          return json(413, { error: "The drawing is too large to save." });
        }

        let input: unknown;
        try {
          input = JSON.parse(body ?? "");
        } catch {
          return json(400, { error: "Expected JSON." });
        }

        const result = validateNewProject(input);
        if (!result.ok) {
          return json(400, { error: result.error });
        }

        const deleteKey = randomBytes(24).toString("base64url");
        const newProject: Project = {
          ...result.project,
          id: nanoid(),
          deleteKeyHash: hash(deleteKey).toString("hex"),
        };
        await projectsCollection.insertOne({ ...newProject });

        const { deleteKeyHash: _omit, ...saved } = newProject;
        // The only time the key leaves the server.
        return json(200, { ...saved, deleteKey });
      }

      case "DELETE": {
        const id = queryStringParameters?.id;
        // Header names arrive in lower case.
        const key = headers[DELETE_KEY_HEADER.toLowerCase()];
        if (!id || !key) {
          return json(400, { error: "A project id and delete key are required." });
        }

        const project = await projectsCollection.findOne(
          { id },
          { projection: { deleteKeyHash: 1 } }
        );
        if (!project) {
          return json(404, { error: "Project not found." });
        }

        const given = hash(key);
        const isOwner =
          !!project.deleteKeyHash &&
          sameHash(given, Buffer.from(project.deleteKeyHash, "hex"));
        const isAdmin =
          !!ADMIN_DELETE_KEY && sameHash(given, hash(ADMIN_DELETE_KEY));
        if (!isOwner && !isAdmin) {
          return json(403, {
            error:
              "Only the browser that saved this drawing, or its delete link, can delete it.",
          });
        }

        await projectsCollection.deleteOne({ id });
        return json(200, { id });
      }

      default: {
        return json(405, { error: `Method ${httpMethod} Not Allowed` });
      }
    }
  } catch (error) {
    console.error("Error handling request:", error);
    return json(500, { error: "Internal Server Error" });
  }
};
