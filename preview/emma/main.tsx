import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import '../../app/globals.css';
import { AiSalesAgentPage } from '../../app/ai-sales-agent-global-reach';
import { OriginalAntbuildzApp } from '../../app/original-antbuildz-app';
import { HomeEducation } from '../../app/home-education';
import { WebstoreConceptPage } from '../../app/webstore-2-ai-webstore-preview/webstore-concept';
import { AI_WEBSTORE_PAGE } from '../../app/webstore-2-ai-webstore-preview/preview-metadata';
import { HOMEPAGE_SEO, HOMEPAGE_WEBPAGE } from '../../lib/homepage-seo';
import { AgentBrandControlNote, AgentClosingCtaReplacer, EmmaPlacement, GroundedEmma, usePreviewTarget, WebstoreEmmaHighlight, WebstoreHeroEmma } from './placements';
import './home.css';
import './placements.css';

function EmmaGreeting() {
  const chat = usePreviewTarget('.home-boomlift-floating.is-centre');

  useEffect(() => {
    if (!chat) return;

    const root = document.documentElement;
    const observer = new IntersectionObserver(([entry]) => {
      root.classList.toggle('emma-demo-visible', entry.isIntersecting);
    });
    observer.observe(chat);
    return () => {
      observer.disconnect();
      root.classList.remove('emma-demo-visible');
    };
  }, [chat]);

  return chat && createPortal(
    <>
      <GroundedEmma placement="home-hero" />
      <div className="emma-greeting">
        <span>Meet <strong>Emma</strong>, your AI sales agent</span>
        <button className="emma-open" type="button" aria-label="Open AI agent chat"
          onClick={() => document.querySelector<HTMLButtonElement>('[data-antbuildz-ai-open]')?.click()}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 21V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4H8zM7 9h10M7 13h7" />
          </svg>
        </button>
      </div>
      <button
        type="button"
        className="emma-webstore-dna"
        aria-label="Explore AI Webstore Suite product discovery"
        onClick={() => window.location.assign('/ai-webstore-suite')}
      >
        <span className="emma-webstore-dna__badge">
          <i className="emma-webstore-dna__dot" aria-hidden="true" />
          <span>Webstore Discovery</span>
        </span>
        <span className="emma-webstore-dna__label">Google &amp; AI Search</span>
        <code className="emma-webstore-dna__url">/products/jlg-1250ajp</code>
      </button>
    </>, chat,
  );
}

const productSeo = {
  '/ai-agent': {
    title: 'AI Agent Built for Complex Conversations',
    description: 'Handle everyday questions and complex product and service enquiries using business knowledge, specifications and connected inventory.',
    url: 'https://antbuildz.ai/ai-agent',
  },
  '/ai-webstore-suite': AI_WEBSTORE_PAGE,
} as const;

const pathname = window.location.pathname;
const seo = productSeo[pathname as keyof typeof productSeo];
const title = seo ? seo.title + ' | Antbuildz AI' : HOMEPAGE_SEO.title;
const description = seo?.description ?? HOMEPAGE_SEO.description;
const url = seo?.url ?? HOMEPAGE_SEO.url;
document.title = title;
document.querySelector<HTMLMetaElement>('meta[name="description"]')!.content = description;
document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!.href = seo ? url : url + '/';
// Match the Webstore component's metadata observer. The preview server's
// X-Robots-Tag still blocks indexing across all three preview routes.
if (pathname === '/ai-webstore-suite') {
  document.querySelector<HTMLMetaElement>('meta[name="robots"]')!.content = 'index, follow';
}

for (const [name, value] of Object.entries({
  'og:title': title, 'og:description': description, 'og:url': url, 'og:image': HOMEPAGE_SEO.image,
  'twitter:title': title, 'twitter:description': description, 'twitter:image': HOMEPAGE_SEO.image,
})) {
  const meta = document.createElement('meta');
  meta.setAttribute(name.startsWith('og:') ? 'property' : 'name', name);
  meta.content = value;
  document.head.appendChild(meta);
}

// The preview route selects a full page, so navigation between different
// documents must leave the imported site's client router.
document.addEventListener('click', event => {
  const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
    || link.download || (link.target && link.target !== '_self')) return;

  const target = new URL(link.href);
  if (target.origin !== window.location.origin || target.pathname === window.location.pathname) return;

  event.preventDefault();
  event.stopImmediatePropagation();
  window.location.assign(target.href);
}, true);

const schema = seo ? {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'WebPage', '@id': url + '#webpage', name: seo.title, description, url, inLanguage: 'en',
      isPartOf: { '@id': 'https://antbuildz.ai/#website' } },
    { '@type': 'BreadcrumbList', '@id': url + '#breadcrumb', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://antbuildz.ai' },
      { '@type': 'ListItem', position: 2, name: seo.title, item: url },
    ] },
  ],
} : HOMEPAGE_WEBPAGE;

createRoot(document.getElementById('emma-preview')!).render(
  <>
    <script id="route-jsonld" type="application/ld+json">{JSON.stringify(schema)}</script>
    {pathname === '/ai-agent' ? <>
      <AiSalesAgentPage />
      <AgentBrandControlNote />
      <EmmaPlacement target="[data-antbuildz-sales-agent] .bright-hero-mockup-right" placement="agent-hero" />
      <AgentClosingCtaReplacer />
    </> : pathname === '/ai-webstore-suite' ? <>
      <WebstoreConceptPage />
      <WebstoreHeroEmma />
      <EmmaPlacement target=".webstore2-page section:has(> .ws2-final-cta-grid)" placement="webstore-closing" />
      <WebstoreEmmaHighlight />
    </> : <>
      <OriginalAntbuildzApp staticHomeHero />
      <HomeEducation />
      <EmmaGreeting />
      <EmmaPlacement target="#meet-aria.antbuildz-inventory-agent-card .aria-sales-agent-cta__panel" placement="inventory" />
    </>}
  </>,
);
