import { createFileRoute } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { SectionPlaceholder } from '@/components/SectionPlaceholder';

function LabPage(): ReactElement {
  return (
    <SectionPlaceholder
      title="Lab"
      description="Playground for interactive mini-tools, visualizations, and prototypes."
      plannedScope={[
        'Isolate self-contained experiments under apps/web/src/features/lab/*',
        'Keep experimental APIs behind dedicated /api/v1/lab/* endpoints',
        'Promote mature experiments into top-level modules when ready',
      ]}
    />
  );
}

export const Route = createFileRoute('/lab')({
  component: LabPage,
});
