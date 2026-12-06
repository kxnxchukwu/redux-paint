import { ReactElement, useRef, useState } from "react";
import { getDeleteKey, ownedProjectIds } from "./utils/deleteKeys";
import { showNotice } from "./modules/notice/slice";
import { hide } from "./modules/modals/slice";
import { useAppDispatch } from "./store";
import { loadProject } from "./modules/strokes/slice";
import { Modal } from "./shared/Modal";
import {
  LIST_MAX_AGE_SECONDS,
  getErrorMessage,
  useDeleteProjectMutation,
  useGetProjectsQuery,
} from "./api/projectsApi";
import { ProjectSummary } from "./utils/types";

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

  // Drawings saved in this browser (or opened from their delete link).
  const [owned, setOwned] = useState(ownedProjectIds);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  // After "Keep", focus goes back to that drawing's Delete button.
  const [refocusId, setRefocusId] = useState<string | null>(null);
  const [deleteProject, { isLoading: deleting }] = useDeleteProjectMutation();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const onDelete = async ({ id, name }: ProjectSummary) => {
    const key = getDeleteKey(id);
    if (!key) return;
    setDeleteError(null);
    try {
      await deleteProject({ id, key }).unwrap();
      setOwned(ownedProjectIds());
      setConfirmingId(null);
      // The focused button went with the card; keep focus in the dialog.
      listRef.current?.focus();
      dispatch(showNotice(`Deleted "${name}".`));
    } catch (err) {
      setDeleteError(getErrorMessage(err as never));
      setConfirmingId(null);
      setRefocusId(id);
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
        {deleteError && (
          <p role="alert" className="projects-message">
            Couldn't delete: {deleteError}
          </p>
        )}
        {openError && (
          <p role="alert" className="projects-message">
            Couldn't open the project: {openError}
          </p>
        )}
        <ul
          ref={listRef}
          tabIndex={-1}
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
                <li key={project.id} className="project-item">
                  <button
                    type="button"
                    className="project-card"
                    onClick={() => onLoadProject(project.id)}
                    disabled={openingId !== null || deleting}
                    aria-busy={openingId === project.id}
                  >
                    <img src={project.image} alt="" />
                    <span>
                      {openingId === project.id ? "Opening…" : project.name}
                    </span>
                  </button>
                  {owned.has(project.id) &&
                    (confirmingId === project.id ? (
                      <div
                        className="project-actions"
                        role="group"
                        aria-label={`Delete ${project.name}?`}
                      >
                        <span aria-hidden="true">Delete for everyone?</span>
                        <button
                          type="button"
                          onClick={() => onDelete(project)}
                          disabled={deleting}
                        >
                          {deleting ? "Deleting…" : "Delete"}
                        </button>
                        <button
                          type="button"
                          autoFocus
                          onClick={() => {
                            setConfirmingId(null);
                            setRefocusId(project.id);
                          }}
                          disabled={deleting}
                        >
                          Keep
                        </button>
                      </div>
                    ) : (
                      <div className="project-actions">
                        <span className="project-badge">Yours</span>
                        <button
                          type="button"
                          aria-label={`Delete ${project.name}`}
                          autoFocus={refocusId === project.id}
                          onClick={() => {
                            setConfirmingId(project.id);
                            setRefocusId(null);
                          }}
                          disabled={openingId !== null || deleting}
                        >
                          Delete
                        </button>
                      </div>
                    ))}
                </li>
              ))}
        </ul>
      </div>
    </Modal>
  );
}
