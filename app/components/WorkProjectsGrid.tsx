"use client";

import React from "react";

import WorkCard from "@/app/components/WorkCard";
import TransitionLink from "@/app/components/transitions/TransitionLink";
import type { WorkProject } from "@/app/data/workProjects";

type WorkProjectsGridProps = {
  projects: WorkProject[];
  /** The grid opens the page, so its first card is the LCP: load it early. */
  preloadFirst?: boolean;
};

const WorkProjectsGrid = ({
  projects,
  preloadFirst = false,
}: WorkProjectsGridProps) => {
  return (
    <>
      {projects.map((project, index) => (
        <TransitionLink
          key={`${project.title}-${project.date}`}
          href={project.href}
          className="contents"
        >
          <WorkCard
            title={project.title}
            company={project.company}
            date={project.date}
            className={project.className}
            coverImage={project.coverImage}
            coverFill={project.coverFill}
            preload={preloadFirst && index === 0}
          />
        </TransitionLink>
      ))}
    </>
  );
};

export default WorkProjectsGrid;
