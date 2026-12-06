import { ModalState } from "../modules/modals/slice";
import type { OpenProject } from "../modules/project/slice";
import type { Notice } from "../modules/notice/slice";

export interface Point {
  x: number;
  y: number;
}

/**
 * One entry in the drawing's history. Usually a line; `clear: true` marks a
 * Clear, so clearing the canvas can be undone like any stroke.
 */
export interface Stroke {
  points: Point[];
  colour: string;
  /** Line width in canvas pixels. Drawings saved before sizes existed have none and use DEFAULT_BRUSH_SIZE. */
  width?: number;
  clear?: boolean;
}

/** The stroke being drawn, plus the tool settings for the next one. */
export interface CurrentStroke {
  points: Point[];
  colour: string;
  width: number;
  erasing: boolean;
}

/** What the Load dialog lists: no strokes, to keep the list request small. */
export interface ProjectSummary {
  id: string;
  name: string;
  image: string;
}

export interface Project extends ProjectSummary {
  strokes: Stroke[];
}

export type NewProject = Omit<Project, "id">;

/** What saving returns: the project plus its delete key, sent only this once. */
export interface SavedProject extends Project {
  deleteKey: string;
}
export interface RootState {
  currentStroke: CurrentStroke;
  strokes: Stroke[];
  historyIndex: number;
  modalVisible: ModalState;
  project: OpenProject;
  notice: Notice | null;
  replay: boolean;
}
