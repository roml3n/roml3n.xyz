"use client";

import React from "react";

import WorkCard from "@/app/components/WorkCard";
import Link from "next/link";
import { externalLinkProps } from "@/app/components/externalLink";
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
  const columns = [0, 1].map((column) =>
    projects
      .map((project, index) => ({ project, index }))
      .filter(({ index }) => index % 2 === column),
  );

  return (
    <div className="col-span-4 flex flex-col gap-y-9 md:col-span-8 md:grid md:grid-cols-2 md:items-start md:gap-x-6 lg:col-span-12">
      {columns.map((items, column) => (
        <div key={column} className="contents md:flex md:flex-col md:gap-y-16">
          {items.map(({ project, index }) => (
            <Link
              key={`${project.title}-${project.date}`}
              href={project.href}
              {...externalLinkProps(project.href)}
              className="contents"
            >
              <WorkCard
                title={project.title}
                company={project.company}
                date={project.date}
                order={index}
                format={project.format}
                comingSoon={project.comingSoon}
                coverImage={project.coverImage}
                coverFill={project.coverFill}
                preload={preloadFirst && index === 0}
              />
            </Link>
          ))}
        </div>
      ))}
    </div>
  );
};

export default WorkProjectsGrid;
