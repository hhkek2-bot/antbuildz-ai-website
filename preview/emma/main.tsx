import { createRoot } from 'react-dom/client';
import '../../app/globals.css';
import './fonts.css';
import '../../app/flagship-emma.css';
import { AiSalesAgentPage } from '../../app/ai-sales-agent-global-reach';
import { OriginalAntbuildzApp } from '../../app/original-antbuildz-app';
import { HomeEducation } from '../../app/home-education';
import { WebstoreConceptPage } from '../../app/webstore-2-ai-webstore-preview/webstore-concept';
import { AI_WEBSTORE_PAGE } from '../../app/webstore-2-ai-webstore-preview/preview-metadata';
import { HOMEPAGE_SEO, HOMEPAGE_WEBPAGE } from '../../lib/homepage-seo';
import { FlagshipHomeEmma } from '../../app/flagship-emma';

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
    {pathname === '/ai-agent' ? (
      <AiSalesAgentPage />
    ) : pathname === '/ai-webstore-suite' ? (
      <WebstoreConceptPage />
    ) : (
      <>
        <OriginalAntbuildzApp staticHomeHero />
        <HomeEducation />
        <FlagshipHomeEmma />
      </>
    )}
  </>,
);
