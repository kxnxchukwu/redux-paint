import { ModalState } from "../modules/modals/slice";

export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  points: Point[];
  colour: string;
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
export interface RootState {
  currentStroke: Stroke;
  strokes: Stroke[];
  historyIndex: number;
  modalVisible: ModalState;
}
