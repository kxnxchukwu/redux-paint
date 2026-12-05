import { ReactElement, useEffect } from "react";
import { hide } from "./modules/modals/slice";
import { useSelector } from "react-redux";
import {
  getProjectsList,
  projectsListErrorSelector,
  projectsListPendingSelector,
  projectsListSelector,
} from "./modules/projectsList/slice";
import { useAppDispatch } from "./store";
import { loadProject } from "./modules/strokes/slice";
import { Modal } from "./shared/Modal";

export default function ProjectsModal(): ReactElement {
  const dispatch = useAppDispatch();
  const projectsList = useSelector(projectsListSelector);
  const pending = useSelector(projectsListPendingSelector);
  const error = useSelector(projectsListErrorSelector);
  const close = () => dispatch(hide());

  const onLoadProject = (projectId: string) => {
    dispatch(loadProject(projectId));
    close();
  };

  useEffect(() => {
    dispatch(getProjectsList());
  }, [dispatch]);

  return (
    <Modal title="Load project" onClose={close}>
      <div className="window-body">
        <div role="status" aria-live="polite" className="projects-status">
          {pending && "Loading projects…"}
          {!pending && !error && projectsList.length === 0 &&
            "No saved projects yet."}
        </div>
        {!pending && error && (
          <p role="alert">Couldn't load projects: {error}</p>
        )}
        <ul className="projects-container">
          {projectsList.map((project) => (
            <li key={project.id}>
              <button
                type="button"
                className="project-card"
                onClick={() => onLoadProject(project.id)}
              >
                <img src={project.image} alt="" />
                <span>{project.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
