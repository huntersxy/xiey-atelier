import { createFileRoute } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { SectionPlaceholder } from '@/components/SectionPlaceholder';

function ProjectsPage(): ReactElement {
  return (
    <SectionPlaceholder
      title="Projects"
      description="Portfolio of personal software, hardware, and creative builds."
      plannedScope={[
        'Define project metadata and tag schemas in packages/shared',
        'Expose filterable /api/v1/projects endpoints in apps/api',
        'Use TanStack Router validated search params for category & status filtering',
      ]}
    />
  );
}

export const Route = createFileRoute('/projects')({
  component: ProjectsPage,
});
