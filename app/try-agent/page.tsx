import type { Metadata } from 'next';
import { PublicPageShell } from '../agreements/legal-shell';
import { AgentPreview } from './preview';
import { SOCIAL_SHARE_IMAGE } from '../../lib/social-share';

const title = 'Try Your AI Agent';
const description =
  'Try Antbuildz AI with your product catalogues, documents or website. Ask customer questions about specifications and explore the sources behind each answer.';
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/try-agent' },
  openGraph: { title, description, url: '/try-agent', images: [SOCIAL_SHARE_IMAGE] },
  twitter: { card: 'summary_large_image', title, description },
};

export default function TryAgentPage() {
  return (
    <PublicPageShell>
      <AgentPreview />
    </PublicPageShell>
  );
}
