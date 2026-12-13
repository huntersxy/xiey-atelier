import { createFileRoute } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { SectionPlaceholder } from '@/components/SectionPlaceholder';

function AboutPage(): ReactElement {
  return (
    <SectionPlaceholder
      title="About"
      description="Profile, contact channels, resume highlights, and site colophon."
      plannedScope={[
        'Add personal bio, links, and "Now" status section',
        'Optionally expose structured profile metadata from /api/v1/site/about',
      ]}
    />
  );
}

export const Route = createFileRoute('/about')({
  component: AboutPage,
});
