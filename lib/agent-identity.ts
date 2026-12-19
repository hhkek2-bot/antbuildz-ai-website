/**
 * Approved Emma Consistency Kit (v1.1) circular plush portrait.
 * Keep customer photos, business logos, and ANTBUILDZ-PRESENTER-01 separate.
 */
export const EMMA_PORTRAIT_SRC = '/images/emma/emma-approved-portrait.webp';
export const EMMA_PORTRAIT_ALT = 'Emma, AI Sales Agent';

const AGENT_IMAGES = [
  '.ws2-avatar-ai img',
  '.bright-avatar-ai img',
  '.ws2-agent-title img',
  '.bright-chat-title img',
  '.af-avatar-real',
  'img.live-chat-avatar',
  'img[src$="/emma-sales-agent.jpg"]',
  '[data-antbuildz-ai-open] img',
].join(', ');

/** Adapt the copied interface without replacing its React-owned DOM nodes. */
export function standardiseAgentPortraits(root: HTMLElement) {
  root.querySelectorAll<HTMLImageElement>(AGENT_IMAGES).forEach(image => {
    const src = image.getAttribute('src') ?? '';
    const isDefaultPortrait = src === EMMA_PORTRAIT_SRC
      || src.includes('emma-sales-agent')
      || src.includes('photo-1494790108377-be9c29b29330')
      || src === '/assets/office-lady-portrait-CGdQrlR_.png'
      || (typeof image.closest === 'function' && Boolean(image.closest('[data-antbuildz-ai-open]')));
    if (!isDefaultPortrait) return;
    if (src !== EMMA_PORTRAIT_SRC) image.setAttribute('src', EMMA_PORTRAIT_SRC);
    if (image.getAttribute('alt') !== EMMA_PORTRAIT_ALT && (typeof image.hasAttribute !== 'function' || !image.hasAttribute('data-decorative'))) {
      image.setAttribute('alt', EMMA_PORTRAIT_ALT);
    }
    if (!image.classList.contains('antbuildz-emma-portrait')) image.classList.add('antbuildz-emma-portrait');
  });

  // These specific initials belong to the illustrative Sales Agent channels.
  // Preserve their children and handlers; only their visual avatar changes.
  root.querySelectorAll<HTMLElement>('.dt-chat-widget-head .dt-chat-avatar, .dt-wa-head .dt-chat-avatar').forEach(avatar => {
    if (!['AI', 'AB'].includes(avatar.textContent?.trim() ?? '')) return;
    if (!avatar.classList.contains('antbuildz-emma-initials')) {
      avatar.classList.add('antbuildz-emma-initials');
      avatar.style.setProperty('--emma-portrait', `url("${EMMA_PORTRAIT_SRC}")`);
      avatar.setAttribute('role', 'img');
      avatar.setAttribute('aria-label', EMMA_PORTRAIT_ALT);
    }
  });

  // Ensure Who We Serve embedded hero agent bubbles always display Emma's small 24px circular avatar (mobile + desktop).
  root.querySelectorAll<HTMLElement>('.si-solution-hero-chat__bubble--agent').forEach(bubble => {
    const ownerDoc = bubble.ownerDocument;
    if (!ownerDoc || typeof bubble.prepend !== 'function' || typeof bubble.querySelector !== 'function') return;
    if (bubble.querySelector('img.antbuildz-emma-portrait')) return;
    if (bubble.textContent?.includes('Antbuildz AI processing')) return;
    const avatar = ownerDoc.createElement('img');
    avatar.src = EMMA_PORTRAIT_SRC;
    avatar.alt = EMMA_PORTRAIT_ALT;
    avatar.width = 24;
    avatar.height = 24;
    avatar.draggable = false;
    avatar.className = 'antbuildz-emma-portrait si-solution-hero-chat__avatar';
    bubble.dataset.antbuildzEmmaAvatar = 'true';
    bubble.prepend(avatar);
  });

  // Desktop animated player updates React text children live; mark attribute for React-safe CSS ::before portrait
  root.querySelectorAll<HTMLElement>('.si-solution-hero-chat__desktop article').forEach(article => {
    if (!article.ownerDocument || article.style?.justifySelf !== 'start') return;
    if (article.textContent?.includes('Antbuildz AI processing')) return;
    if (article.dataset.antbuildzEmmaAvatar !== 'true') {
      article.dataset.antbuildzEmmaAvatar = 'true';
    }
  });
}
