import { ReactElement, useState } from "react";
import { hide } from "./modules/modals/slice";
import { useAppDispatch } from "./store";
import { loadProject } from "./modules/strokes/slice";
import { Modal } from "./shared/Modal";
import {
  LIST_MAX_AGE_SECONDS,
  getErrorMessage,
  useGetProjectsQuery,
} from "./api/projectsApi";

const PLACEHOLDER_CARDS = 6;

export default function ProjectsModal(): ReactElement {
  const dispatch = useAppDispatch();
  const close = () => dispatch(hide());

  // Shows the cached list straight away; refetches in the background only if
  // it is older than LIST_MAX_AGE_SECONDS or a save has invalidated it.
  const {
    data: projects = [],
    isLoading,
    isFetching,
    error,
  } = useGetProjectsQuery(undefined, {
    refetchOnMountOrArgChange: LIST_MAX_AGE_SECONDS,
  });

  const [openingId, setOpeningId] = useState<string | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);

  // Keep the dialog open until the drawing has loaded, so a failure can be
  // shown here instead of silently leaving the canvas unchanged.
  const onLoadProject = async (projectId: string) => {
    setOpeningId(projectId);
    setOpenError(null);
    try {
      await dispatch(loadProject(projectId)).unwrap();
      close();
    } catch (message) {
      setOpenError(typeof message === "string" ? message : "Couldn't open it.");
      setOpeningId(null);
    }
  };

  const listError = error && !projects.length ? getErrorMessage(error) : null;

  return (
    <Modal title="Load project" onClose={close} className="load-dialog">
      <div className="window-body">
        <div role="status" aria-live="polite" className="projects-status">
          {isLoading && (
            <span className="visually-hidden">Loading projects…</span>
          )}
          {!isLoading &&
            !listError &&
            projects.length === 0 &&
            "No saved projects yet."}
          {openingId && <span className="visually-hidden">Opening…</span>}
        </div>
        {listError && (
          <p role="alert" className="projects-message">
            Couldn't load projects: {listError}
          </p>
        )}
        {openError && (
          <p role="alert" className="projects-message">
            Couldn't open the project: {openError}
          </p>
        )}
        <ul
          className="projects-container"
          aria-busy={isFetching}
          aria-label="Saved projects"
        >
          {isLoading
            ? Array.from({ length: PLACEHOLDER_CARDS }, (_, i) => (
                <li key={i} aria-hidden="true">
                  <div className="project-card project-card--placeholder">
                    <div className="placeholder-thumb" />
                    <div className="placeholder-text" />
                  </div>
                </li>
              ))
            : projects.map((project) => (
                <li key={project.id}>
                  <button
                    type="button"
                    className="project-card"
                    onClick={() => onLoadProject(project.id)}
                    disabled={openingId !== null}
                    aria-busy={openingId === project.id}
                  >
                    <img src={project.image} alt="" />
                    <span>
                      {openingId === project.id ? "Opening…" : project.name}
                    </span>
                  </button>
                </li>
              ))}
        </ul>
      </div>
    </Modal>
  );
}
