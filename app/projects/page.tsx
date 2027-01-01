import type { Metadata } from "next";
import ProjectFigure from "@/components/figures/ProjectFigure";
import { projects } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Projects",
  description: "Distributed systems I build from scratch to see how they work, and the cluster I run at home.",
};

export default function ProjectsPage() {
  return (
    <>
      <header className="page-head">
        <h1 className="page-title">Projects</h1>
        <p className="page-intro">
          Distributed systems I build from scratch to see how they work, and the cluster I run at home.
        </p>
      </header>

      {projects.map((project) => (
        <section key={project.id} id={project.id} className="project" aria-labelledby={`${project.id}-name`}>
          <div className="project-head">
            <h2 className="project-name" id={`${project.id}-name`}>
              {project.name}
            </h2>
            <p className="meta">
              {project.tagline} · {project.status}
            </p>
            <ul className="tags" aria-label="Built with">
              {project.tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          </div>
          <div className="project-body">
            <p>{project.description}</p>
            <ProjectFigure id={project.id} />
            <ul>
              {project.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
            {project.note && <p className="muted">{project.note}</p>}
            {(project.repo || project.writeup) && (
              <p className="actions">
                {project.repo && (
                  <a className="button" href={project.repo} target="_blank" rel="noopener noreferrer">
                    Source code
                  </a>
                )}
                {project.writeup && (
                  <a className="button" href={project.writeup}>
                    Write-up
                  </a>
                )}
              </p>
            )}
          </div>
        </section>
      ))}
    </>
  );
}
