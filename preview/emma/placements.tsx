import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

type AnimatedHeroPlacement = 'home-hero' | 'agent-hero' | 'webstore-hero';
type ClosingPlacement = 'inventory' | 'agent-closing' | 'webstore-closing';
type Placement = AnimatedHeroPlacement | ClosingPlacement;

const ANIMATED_ASSETS: Record<AnimatedHeroPlacement, { anim: string; poster: string; alt: string }> = {
  'home-hero': {
    anim: 'emma-hero-home-anim.webp',
    poster: 'emma-hero-home-poster.webp',
    alt: 'Emma waving and guiding visitors toward the live product enquiry conversation',
  },
  'agent-hero': {
    anim: 'emma-hero-agent-anim.webp',
    poster: 'emma-hero-agent-poster.webp',
    alt: 'Emma listening carefully and presenting the AI Agent conversation demo',
  },
  'webstore-hero': {
    anim: 'emma-hero-webstore-anim.webp',
    poster: 'emma-hero-webstore-poster.webp',
    alt: 'Emma showcasing discoverable AI Webstore listings',
  },
};

const CLOSING_ASSETS: Record<ClosingPlacement, { asset: string; w: number; h: number; alt: string }> = {
  inventory: {
    asset: 'emma-action-read.webp',
    w: 580,
    h: 640,
    alt: 'Emma reading a product catalogue to check specifications and inventory',
  },
  'agent-closing': {
    asset: 'emma-action-present.webp',
    w: 640,
    h: 580,
    alt: 'Emma presenting the AI Agent setup workflow in an industrial warehouse',
  },
  'webstore-closing': {
    asset: 'emma-action-tablet.webp',
    w: 580,
    h: 617,
    alt: 'Emma reviewing product specifications and store listings on a tablet',
  },
};

const WEBSTORE_STAGE_CAPTIONS = [
  'Enriching specs from models',
  'Publishing SEO & AI pages',
  'Guiding buyers in chat',
] as const;

export function GroundedEmma({ placement, stageLabel }: { placement: Placement; stageLabel?: string }) {
  const isHeroAnim = placement === 'home-hero' || placement === 'agent-hero' || placement === 'webstore-hero';

  return (
    <span className="emma-grounded" data-emma-placement={placement}>
      <span className="emma-grounded-floor" aria-hidden="true" />
      {isHeroAnim ? (
        <picture className="emma-grounded-picture">
          <source media="(prefers-reduced-motion: reduce)" srcSet={'/assets/' + ANIMATED_ASSETS[placement].poster} />
          {/* eslint-disable-next-line @next/next/no-img-element -- Pre-processed RGBA animated WebP from Google Flow. */}
          <img
            src={'/assets/' + ANIMATED_ASSETS[placement].anim}
            alt={ANIMATED_ASSETS[placement].alt}
            width={400}
            height={400}
            draggable={false}
          />
        </picture>
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element -- Local verified cutout WebP from Emma Consistency Kit. */
        <img
          src={'/assets/' + CLOSING_ASSETS[placement].asset}
          alt={CLOSING_ASSETS[placement].alt}
          width={CLOSING_ASSETS[placement].w}
          height={CLOSING_ASSETS[placement].h}
          draggable={false}
        />
      )}

      {placement === 'webstore-hero' && stageLabel && (
        <span className="emma-stage-pill" aria-hidden="true">
          <i className="emma-stage-dot" />
          <span>{stageLabel}</span>
        </span>
      )}

      {placement === 'inventory' && (
        <span className="emma-box-accents emma-box-accents--inventory" aria-hidden="true">
          <span className="emma-float-chip is-top">
            <span className="emma-chip-dot is-gold" />
            <span>Specs · Verified</span>
          </span>
          <span className="emma-float-chip is-bottom">
            <span className="emma-chip-dot is-green" />
            <span>Live Inventory</span>
          </span>
        </span>
      )}

      {placement === 'agent-closing' && (
        <span className="emma-box-accents emma-box-accents--agent" aria-hidden="true">
          <span className="emma-float-chip is-top">
            <span className="emma-chip-dot is-blue" />
            <span>24/7 Quote Capture</span>
          </span>
          <span className="emma-float-chip is-bottom">
            <span className="emma-chip-dot is-gold" />
            <span>Human Handover</span>
          </span>
        </span>
      )}

      {placement === 'webstore-closing' && (
        <span className="emma-box-accents emma-box-accents--webstore" aria-hidden="true">
          <span className="emma-mini-card is-top">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/verified-equipment/jungheinrich-etv-216i.webp" alt="" width={36} height={36} />
            <span>
              <strong>ETV 216i</strong>
              <small>/products/etv-216i</small>
            </span>
          </span>
          <span className="emma-mini-card is-bottom">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/verified-equipment/bosch-gbh-2-26-dre.png" alt="" width={36} height={36} />
            <span>
              <strong>GBH 2-26 DRE</strong>
              <small>SEO &amp; AI Search Ready</small>
            </span>
          </span>
        </span>
      )}
    </span>
  );
}

/** The copied site mounts its hero and closing card after the preview root renders. */
export function usePreviewTarget(selector: string) {
  const [target, setTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;

    const find = () => {
      const element = root.querySelector<HTMLElement>(selector);
      if (element) {
        observer.disconnect();
        setTarget(element);
      }
    };
    const observer = new MutationObserver(find);
    observer.observe(root, { childList: true, subtree: true });
    find();
    return () => observer.disconnect();
  }, [selector]);

  return target;
}

export function EmmaPlacement({ target, placement }: { target: string; placement: Placement }) {
  const mount = usePreviewTarget(target);
  return mount ? createPortal(<GroundedEmma placement={placement} />, mount) : null;
}

/** Places animated Emma beside the Webstore ListingStory hero frame and syncs with stage 01/02/03. */
export function WebstoreHeroEmma() {
  const story = usePreviewTarget('.webstore2-page > section:first-of-type [data-stage]');
  const [stageIdx, setStageIdx] = useState(0);

  useEffect(() => {
    if (!story) return;
    story.classList.add('emma-webstore-story-host');
    const sync = () => {
      const n = Number(story.dataset.stage ?? 0);
      if (!Number.isNaN(n)) setStageIdx(Math.max(0, Math.min(2, n)));
    };
    const observer = new MutationObserver(sync);
    observer.observe(story, { attributes: true, attributeFilter: ['data-stage'] });
    sync();
    return () => {
      observer.disconnect();
      story.classList.remove('emma-webstore-story-host');
    };
  }, [story]);

  return story ? createPortal(<GroundedEmma placement="webstore-hero" stageLabel={WEBSTORE_STAGE_CAPTIONS[stageIdx]} />, story) : null;
}

/** Replaces the human woman photo in the /ai-agent closing CTA split banner with Emma on an industrial warehouse backdrop. */
export function AgentClosingCtaReplacer() {
  const media = usePreviewTarget('[data-antbuildz-sales-agent] .antbuildz-sales-agent-cta-media');

  useEffect(() => {
    if (!media) return;
    media.classList.add('emma-agent-closing-stage');
    const legacyLady = media.querySelector<HTMLImageElement>('img');
    if (legacyLady) {
      legacyLady.src = '/images/solution-dealers.jpg';
      legacyLady.alt = '';
      legacyLady.classList.add('emma-agent-closing-backdrop');
    }
    return () => {
      media.classList.remove('emma-agent-closing-stage');
    };
  }, [media]);

  return media ? createPortal(<GroundedEmma placement="agent-closing" />, media) : null;
}

function EmmaTitleAvatarContent({ routeKey }: { routeKey: string }) {
  return (
    <span className="emma-title-avatar-inner" data-route={routeKey}>
      <img className="emma-title-poster" src="/assets/emma-title-poster.webp" alt="" width={72} height={72} />
      <video
        className="emma-title-vid emma-title-vid--idle"
        src="/assets/emma-title-idle.mp4"
        poster="/assets/emma-title-poster.webp"
        autoPlay
        loop
        muted
        playsInline
        disablePictureInPicture
        tabIndex={-1}
      />
      <video
        className="emma-title-vid emma-title-vid--hover"
        src="/assets/emma-title-hover.mp4"
        poster="/assets/emma-title-poster.webp"
        autoPlay
        loop
        muted
        playsInline
        disablePictureInPicture
        tabIndex={-1}
      />
    </span>
  );
}

/**
 * Mounts the Muse-style circular animated Emma portrait inline inside the hero H1
 * across the three redesigned routes without altering textContent checked by the bundle.
 */
export function EmmaTitleBadge({ route }: { route: 'home' | 'agent' | 'webstore' }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;
    let mountedSlot: HTMLSpanElement | null = null;

    const attach = () => {
      if (mountedSlot?.isConnected) return;

      if (route === 'home') {
        const line1 = root.querySelector<HTMLElement>('.ai-marketplace-hero-copy h1 .ai-hero-line');
        if (!line1) return;
        line1.classList.add('emma-title-line-home');
        const existing = line1.querySelector<HTMLSpanElement>('.emma-title-avatar-slot');
        if (existing) {
          mountedSlot = existing;
          setSlot(existing);
          return;
        }
        const span = document.createElement('span');
        span.className = 'emma-title-avatar-slot is-home';
        span.setAttribute('aria-hidden', 'true');
        line1.appendChild(span);
        mountedSlot = span;
        setSlot(span);
      } else if (route === 'agent') {
        const h1 = root.querySelector<HTMLElement>('[data-antbuildz-sales-agent] h1[data-antbuildz-type-role="hero-title"]');
        const firstLine = h1?.querySelector<HTMLElement>('.bright-hero-title-line');
        if (!h1 || !firstLine) return;
        const existing = h1.querySelector<HTMLSpanElement>('.emma-title-avatar-slot');
        if (existing) {
          mountedSlot = existing;
          setSlot(existing);
          return;
        }
        const span = document.createElement('span');
        span.className = 'emma-title-avatar-slot is-agent';
        span.setAttribute('aria-hidden', 'true');
        firstLine.appendChild(span);
        firstLine.classList.add('emma-title-line-agent');
        mountedSlot = span;
        setSlot(span);
      } else if (route === 'webstore') {
        const h1 = root.querySelector<HTMLElement>('.webstore2-page h1.ws2-hero-title');
        if (!h1) return;
        const existing = h1.querySelector<HTMLSpanElement>('.emma-title-avatar-slot');
        if (existing) {
          mountedSlot = existing;
          setSlot(existing);
          return;
        }
        const span = document.createElement('span');
        span.className = 'emma-title-avatar-slot is-webstore';
        span.setAttribute('aria-hidden', 'true');
        const grad = h1.querySelector('.mkt-gradient-text');
        if (grad) {
          grad.insertAdjacentElement('beforebegin', span);
        } else {
          h1.appendChild(span);
        }
        h1.classList.add('emma-title-webstore');
        mountedSlot = span;
        setSlot(span);
      }
    };

    const observer = new MutationObserver(attach);
    observer.observe(root, { childList: true, subtree: true });
    attach();
    return () => {
      observer.disconnect();
      mountedSlot?.remove();
    };
  }, [route]);

  return slot ? createPortal(<EmmaTitleAvatarContent routeKey={route} />, slot) : null;
}

export function WebstoreEmmaHighlight() {
  const storyboard = usePreviewTarget('[data-chat-loop][data-stage]');

  useEffect(() => {
    if (!storyboard) return;

    const highlight = () => {
      if (storyboard.dataset.stage !== '2' || storyboard.dataset.visible !== 'true') return;
      storyboard.setAttribute('data-emma-highlight', 'true');
      observer.disconnect();
    };
    const observer = new MutationObserver(highlight);
    observer.observe(storyboard, { attributes: true, attributeFilter: ['data-stage', 'data-visible'] });
    highlight();
    return () => {
      observer.disconnect();
      storyboard.removeAttribute('data-emma-highlight');
    };
  }, [storyboard]);

  return null;
}

/** Clarifies on /ai-agent that Emma is Antbuildz.AI's guide while subscribers deploy under their own company logo. */
export function AgentBrandControlNote() {
  const copyBlock = usePreviewTarget('[data-antbuildz-sales-agent] .bright-hero-copy-block');

  return copyBlock ? createPortal(
    <div className="emma-brand-control-host">
      <p className="emma-brand-control-note">
        <span className="emma-brand-control-dot" aria-hidden="true" />
        <span><strong>Your brand on your site:</strong> deploy with your company logo, approved specs &amp; human handover rules.</span>
      </p>
    </div>,
    copyBlock,
  ) : null;
}
