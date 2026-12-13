import { createFileRoute } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { SectionPlaceholder } from '@/components/SectionPlaceholder';

function NotesPage(): ReactElement {
  return (
    <SectionPlaceholder
      title="Notes"
      description="Lightweight digital garden for bookmarks, reading logs, and evergreen snippets."
      plannedScope={[
        'Add topic taxonomy and backlink schemas in packages/shared',
        'Support quick search and incremental publishing in apps/api',
        'Render compact timeline or card views in apps/web',
      ]}
    />
  );
}

export const Route = createFileRoute('/notes')({
  component: NotesPage,
});
