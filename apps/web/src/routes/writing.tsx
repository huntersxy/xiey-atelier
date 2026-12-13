import { createFileRoute } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { SectionPlaceholder } from '@/components/SectionPlaceholder';

function WritingPage(): ReactElement {
  return (
    <SectionPlaceholder
      title="Writing"
      description="Long-form articles, essays, and engineering write-ups."
      plannedScope={[
        'Add Markdown/MDX or database-backed post schemas in packages/shared',
        'Mount /api/v1/writing routes in apps/api/src/routes/writing.ts',
        'Create detail routes such as apps/web/src/routes/writing.$slug.tsx',
      ]}
    />
  );
}

export const Route = createFileRoute('/writing')({
  component: WritingPage,
});
