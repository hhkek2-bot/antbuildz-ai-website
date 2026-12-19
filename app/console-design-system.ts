import { EMMA_PORTRAIT_ALT, EMMA_PORTRAIT_SRC } from '../lib/agent-identity';

function createConsoleAiWordmark(doc: Document) {
  const wordmark = doc.createElement('span');
  wordmark.className = 'antbuildz-ai-wordmark console-brand-wordmark';
  wordmark.setAttribute('aria-hidden', 'true');

  const brand = doc.createElement('span');
  brand.className = 'antbuildz-ai-wordmark__brand';
  const brandImage = doc.createElement('img');
  brandImage.className = 'antbuildz-ai-wordmark__brand-image';
  brandImage.src = '/images/antbuildz-wordmark.png';
  brandImage.alt = '';
  brandImage.width = 1471;
  brandImage.height = 225;
  brandImage.decoding = 'async';
  brand.appendChild(brandImage);

  const ai = doc.createElement('span');
  ai.className = 'antbuildz-ai-wordmark__ai';
  ai.textContent = '.ai';
  wordmark.append(brand, ai);
  return wordmark;
}

function fixConsoleBrandAndAgent(consoleRoot: HTMLElement) {
  const doc = consoleRoot.ownerDocument;
  if (!doc) return;

  // 1) Replace legacy antbuildz.com sidebar/topbar wordmark leak with pure antbuildz.ai wordmark
  consoleRoot.querySelectorAll<HTMLImageElement>('img[src="/antbuildz-wordmark.png"], img[alt="Antbuildz.com"]').forEach(img => {
    const btn = img.closest('button, a');
    if (btn && btn.getAttribute('aria-label')?.includes('Antbuildz')) {
      btn.setAttribute('aria-label', 'Return to Antbuildz AI website');
    }
    if (img.dataset.consoleBrandFixed === 'true') return;
    img.dataset.consoleBrandFixed = 'true';
    img.hidden = true;
    img.setAttribute('aria-hidden', 'true');
    if (!img.parentElement?.querySelector('.console-brand-wordmark')) {
      img.insertAdjacentElement('afterend', createConsoleAiWordmark(doc));
    }
  });

  // 2) Replace active agent switcher "Emma Tomato" + orange emoji circle with "Emma" + approved portrait
  consoleRoot.querySelectorAll<HTMLButtonElement>('[data-tutorial-target="agent-switcher"]').forEach(switcher => {
    if (switcher.getAttribute('aria-label')?.includes('Emma Tomato')) {
      switcher.setAttribute('aria-label', 'Switch active agent: Emma');
    }
    switcher.querySelectorAll('p').forEach(p => {
      if (p.textContent?.trim() === 'Emma Tomato') p.textContent = 'Emma';
    });
    const badge = switcher.firstElementChild as HTMLElement | null;
    if (badge && !badge.querySelector('img.antbuildz-emma-portrait')) {
      badge.className = 'h-9 w-9 rounded-full shrink-0 overflow-hidden ring-2 ring-white console-agent-avatar';
      const img = doc.createElement('img');
      img.src = EMMA_PORTRAIT_SRC;
      img.alt = EMMA_PORTRAIT_ALT;
      img.width = 36;
      img.height = 36;
      img.className = 'antbuildz-emma-portrait h-full w-full object-cover';
      badge.replaceChildren(img);
    }
  });

  // 3) Replace any remaining "Emma Tomato" text & emoji badge in Overview agent cards or drawers
  consoleRoot.querySelectorAll<HTMLElement>('h3, p, span').forEach(el => {
    if (el.childNodes.length === 1 && el.firstChild?.nodeType === Node.TEXT_NODE && el.textContent?.trim() === 'Emma Tomato') {
      el.textContent = 'Emma';
    }
  });
  consoleRoot.querySelectorAll<HTMLElement>('.console-overview__agent').forEach(card => {
    const iconBox = card.querySelector<HTMLElement>('.flex.items-start > div:first-child');
    if (iconBox && !iconBox.querySelector('img.antbuildz-emma-portrait') && iconBox.textContent?.includes('🏗️')) {
      iconBox.className = 'h-12 w-12 rounded-xl shrink-0 overflow-hidden ring-1 ring-slate-200/80 console-agent-avatar';
      const img = doc.createElement('img');
      img.src = EMMA_PORTRAIT_SRC;
      img.alt = EMMA_PORTRAIT_ALT;
      img.width = 48;
      img.height = 48;
      img.className = 'antbuildz-emma-portrait h-full w-full object-cover';
      iconBox.replaceChildren(img);
    }
  });
}

/** Semantic roles for the transferred Console. The bundle remains read-only. */
export function syncConsoleDesignSystem(root: HTMLElement) {
  const active = ['/ai-agent-console', '/app'].includes(window.location.pathname);
  const consoleRoot = active ? root.querySelector<HTMLElement>('.exact-ai-console') : null;
  document.querySelectorAll<HTMLElement>('[data-console-portal]').forEach(element => {
    if (!consoleRoot) {
      delete element.dataset.consolePortal;
      delete element.dataset.consoleSystem;
    }
  });
  if (!consoleRoot) return;
  if (!consoleRoot.hasAttribute('data-console-system')) consoleRoot.dataset.consoleSystem = '';
  const page = consoleRoot.querySelector('h1')?.textContent?.trim().toLowerCase().replace(/\s+/g, '-');
  if (page && consoleRoot.dataset.consolePage !== page) consoleRoot.dataset.consolePage = page;

  fixConsoleBrandAndAgent(consoleRoot);

  // Radix renders these outside the Console's DOM tree. Scope only its open UI.
  const portals = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"], [role="listbox"], [role="menu"], [role="tooltip"]'));
  for (const portal of portals) {
    if (consoleRoot.contains(portal)) continue;
    if (!portal.hasAttribute('data-console-portal')) portal.dataset.consolePortal = '';
    if (!portal.hasAttribute('data-console-system')) portal.dataset.consoleSystem = '';
    portal.querySelectorAll<HTMLElement>('p, span').forEach(el => {
      if (el.childNodes.length === 1 && el.firstChild?.nodeType === Node.TEXT_NODE && el.textContent?.trim() === 'Emma Tomato') {
        el.textContent = 'Emma';
      }
    });
  }

  for (const scope of [consoleRoot, ...portals]) {
    scope.querySelectorAll<HTMLElement>('button, a.console-video-banner__watch').forEach(button => {
      // Customer chat previews, switches, tabs and cards retain their own roles.
      if (button.closest('.live-chat-preview-panel') || button.hasAttribute('role')) return;
      const sharedButton = button.classList.contains('inline-flex') && button.classList.contains('ring-offset-background');
      const closeButton = button.querySelector('.sr-only')?.textContent?.trim() === 'Close';
      const customButton = closeButton || button.matches('.console-video-banner__watch, .console-video-banner__dismiss, .antbuildz-deploy__manage, .antbuildz-ai-rules__rule-footer button, .antbuildz-ai-rules__rule-examples button, .antbuildz-ai-rules__templates button');
      if (!sharedButton && !customButton) return;
      const classes = button.className;
      const role = closeButton || !button.textContent?.trim() ? 'icon'
        : /bg-destructive|text-destructive/.test(classes) ? 'danger'
        : /bg-gradient-to-br|bg-primary(?:\s|$)/.test(classes) ? 'primary'
        : button.classList.contains('border') || customButton ? 'secondary' : 'ghost';
      if (button.dataset.consoleButton !== role) button.dataset.consoleButton = role;
    });
  }
}
