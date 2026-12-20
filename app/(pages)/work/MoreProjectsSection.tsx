import React from "react";
import Button from "@/app/components/Button";
import WorkCard from "@/app/components/WorkCard";
import Link from "next/link";
import { externalLinkProps } from "@/app/components/externalLink";
import { workProjects } from "@/app/data/workProjects";

type MoreProjectsSectionProps = {
  currentHref: string;
};

const MoreProjectsSection = ({ currentHref }: MoreProjectsSectionProps) => {
  // The first two other projects, in list order, so featured work leads.
  const nextProjects = workProjects
    .filter((project) => project.href !== currentHref)
    .slice(0, 2);

  if (nextProjects.length === 0) return null;

  return (
    <section className="col-span-4 md:col-span-8 lg:col-span-12 w-full py-6 md:py-10 grid grid-cols-4 md:grid-cols-8 lg:grid-cols-12 items-start gap-x-4 md:gap-x-6 gap-y-7 md:gap-y-6">
      <h2 className="col-span-4 md:col-span-8 lg:col-span-12 pl-2.5 font-season text-2xl leading-[1.2] text-darkgrey opacity-60 md:text-[2rem]">
        More projects
      </h2>

      {nextProjects.map((project) => (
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
            coverImage={project.coverImage}
            coverFill={project.coverFill}
            evenTitle
            format={project.format}
            comingSoon={project.comingSoon}
          />
        </Link>
      ))}

      <div className="col-span-4 md:col-span-8 lg:col-span-12">
        <Button variant="secondary" label="Explore all projects" url="/work" />
      </div>
    </section>
  );
};

export default MoreProjectsSection;
