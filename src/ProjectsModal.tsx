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

export default function ProjectsModal(): ReactElement {
  const dispatch = useAppDispatch();
  const projectsList = useSelector(projectsListSelector);
  const pending = useSelector(projectsListPendingSelector);
  const error = useSelector(projectsListErrorSelector);

  const onLoadProject = (projectId: string) => {
    dispatch(loadProject(projectId));
    dispatch(hide());
  };

  useEffect(() => {
    dispatch(getProjectsList());
  }, [dispatch]);

  return (
    <div className="window modal-panel">
      <div className="title-bar">
        <div className="title-bar-text">Load Project</div>
        <div className="title-bar-controls">
          <button aria-label="Close" onClick={() => dispatch(hide())} />
        </div>
      </div>
      <div className="projects-container">
        {pending && <p>Loading projects…</p>}
        {!pending && error && (
          <p role="alert">Couldn't load projects: {error}</p>
        )}
        {!pending && !error && projectsList.length === 0 && (
          <p>No saved projects yet.</p>
        )}
        {projectsList.map((project) => {
          return (
            <div
              className="project-card"
              key={project.id}
              onClick={() => onLoadProject(project.id)}
            >
              <img src={project.image} alt="thumbnail" />
              <div>{project.name}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
