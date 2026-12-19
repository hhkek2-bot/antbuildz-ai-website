'use client';
/* eslint-disable @next/next/no-img-element, @next/next/no-html-link-for-pages -- Promoted flagship Emma assets & native SPA route navigation. */

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { EMMA_PORTRAIT_ALT, EMMA_PORTRAIT_SRC } from '../lib/agent-identity';

type AnimatedHeroPlacement = 'home-hero' | 'agent-hero' | 'webstore-hero';
type ClosingPlacement = 'inventory' | 'agent-closing' | 'webstore-closing';
type Placement = AnimatedHeroPlacement | ClosingPlacement;

const HOME_PATHS = new Set(['/']);
const AGENT_PATHS = new Set(['/ai-agent', '/ai-sales-agent', '/aiagent']);
const WEBSTORE_PATHS = new Set(['/ai-webstore-suite', '/webstore', '/webstore-2']);

const HERO_ANIM_ASSETS: Record<AnimatedHeroPlacement, { anim: string; poster: string; alt: string }> = {
  'home-hero': {
    anim: '/images/emma/emma-hero-home-anim.webp',
    poster: '/images/emma/emma-hero-home-poster.webp',
    alt: 'Emma waving and guiding visitors toward the live product enquiry conversation',
  },
  'agent-hero': {
    anim: '/images/emma/emma-hero-agent-anim.webp',
    poster: '/images/emma/emma-hero-agent-poster.webp',
    alt: 'Emma listening carefully and presenting the interactive AI Agent conversation',
  },
  'webstore-hero': {
    anim: '/images/emma/emma-hero-webstore-anim.webp',
    poster: '/images/emma/emma-hero-webstore-poster.webp',
    alt: 'Emma showcasing discoverable AI Webstore product listings',
  },
};

const CLOSING_ASSETS: Record<ClosingPlacement, { src: string; w: number; h: number; alt: string }> = {
  inventory: {
    src: '/images/emma/emma-action-read.webp',
    w: 580,
    h: 640,
    alt: 'Emma reading a product catalogue to check specifications and inventory',
  },
  'agent-closing': {
    src: '/images/emma/emma-action-present.webp',
    w: 694,
    h: 618,
    alt: 'Emma presenting the AI Agent setup workflow in an industrial warehouse',
  },
  'webstore-closing': {
    src: '/images/emma/emma-action-tablet.webp',
    w: 795,
    h: 850,
    alt: 'Emma reviewing product specifications and store listings on a tablet',
  },
};

const WEBSTORE_STAGE_CAPTIONS = [
  'Enriching specs from models',
  'Publishing SEO & AI pages',
  'Guiding buyers in chat',
] as const;

type AgentWorkflowId = 'pump-sizing' | 'parts-fitment' | 'business-rules';

interface AgentWorkflowScenario {
  id: AgentWorkflowId;
  label: string;
  buyerQ1: string;
  agentA1: string;
  buyerQ2: string;
  agentA2: string;
  ruleBadge: string;
  cards: ReadonlyArray<{ title: string; spec: string; tag: string; img?: string }>;
  followup: string;
}

const AGENT_WORKFLOWS: ReadonlyArray<AgentWorkflowScenario> = [
  {
    id: 'pump-sizing',
    label: 'Pump Sizing',
    buyerQ1: 'Need a centrifugal pump for 42 m³/h process water at 18 m head, 45°C.',
    agentA1: 'Noted — 42 m³/h at 18 m head, 45°C process water. What power supply and wetted material do your plant specs require?',
    buyerQ2: '400 V / 50 Hz, 316 stainless steel. Can it ship this week?',
    agentA2: 'Two 316SS models fit your duty point. Per company pricing rules, engineering confirms duty curves and live lead time before quoting:',
    ruleBadge: 'Rule · Engineering confirmation before quote',
    cards: [
      { title: 'CRN 45-2 Multistage Pump', spec: '45 m³/h · 19 m head · 316SS · 400V', tag: 'Duty Match' },
      { title: '3LM 50-160 Centrifugal', spec: '42 m³/h · 18.5 m head · 316SS · 50Hz', tag: 'Closest Fit' },
    ],
    followup: 'Share your company & email and I’ll route this duty sheet to engineering.',
  },
  {
    id: 'parts-fitment',
    label: 'Parts Fitment',
    buyerQ1: 'Need a hydraulic return filter for a 2019 24-ton excavator — no part number.',
    agentA1: 'Could you share the machine make, serial range and service interval so I can verify approved serial-break fitment tables?',
    buyerQ2: 'SY245H, 4,000-hour service. Need the return element plus seal kit.',
    agentA2: 'Matched approved serial-break kit. Uncertainty rule checks serial compatibility before dispatch:',
    ruleBadge: 'Rule · Serial-break fitment check',
    cards: [
      { title: 'HF-4092 Return Filter Kit', spec: 'SY245H · 4,000h interval · w/ O-ring', tag: 'Verified Fit', img: '/images/verified-equipment/nsk-6205-catalogue.jpg' },
      { title: 'SK-245 Hydraulic Seal Pack', spec: 'OEM-spec · In-stock warehouse bin B4', tag: 'Compatible' },
    ],
    followup: 'Confirm your serial prefix to lock warehouse dispatch and quotation.',
  },
  {
    id: 'business-rules',
    label: 'Business Rules',
    buyerQ1: 'Can you approve a 15% bulk discount on 10 rotary hammers delivered Friday?',
    agentA1: 'Standard list price is $245/unit ($2,450 total). Commercial policy holds discounts above 5% for sales manager review.',
    buyerQ2: 'Okay, please check Friday stock and pass the discount request to sales.',
    agentA2: 'Rule triggered: I’ve captured your 10-unit SKU request and escalated the discount approval cleanly to your sales desk:',
    ruleBadge: 'Rule · Escalate discounts > 5% to human sales',
    cards: [
      { title: 'Bosch GBH 2-26 DRE (×10)', spec: '800 W · SDS-plus · Standard $245/unit', tag: 'Handover Ready', img: '/images/verified-equipment/bosch-gbh-2-26-dre.png' },
    ],
    followup: 'Sales manager notified with quantity, target Friday delivery and your contact details.',
  },
];

export function useRootTarget(selector: string, allowedPaths: ReadonlySet<string>) {
  const [target, setTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return;
    let frame = 0;

    const find = () => {
      if (!allowedPaths.has(window.location.pathname)) return;
      const element = root.querySelector<HTMLElement>(selector);
      if (element) {
        observer.disconnect();
        setTarget(element);
      }
    };

    const observer = new MutationObserver(find);
    observer.observe(root, { childList: true, subtree: true, attributes: true });
    frame = window.requestAnimationFrame(find);
    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [selector, allowedPaths]);

  return target;
}

export function GroundedEmma({ placement, stageLabel }: { placement: Placement; stageLabel?: string }) {
  const isHeroAnim = placement === 'home-hero' || placement === 'agent-hero' || placement === 'webstore-hero';

  return (
    <span className="emma-grounded" data-emma-placement={placement}>
      {isHeroAnim ? (
        <picture className="emma-grounded-picture">
          <source media="(prefers-reduced-motion: reduce)" srcSet={HERO_ANIM_ASSETS[placement].poster} />
          <img
            src={HERO_ANIM_ASSETS[placement].anim}
            alt={HERO_ANIM_ASSETS[placement].alt}
            width={420}
            height={420}
            draggable={false}
          />
        </picture>
      ) : (
        <img
          src={CLOSING_ASSETS[placement].src}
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
            <img src="/images/verified-equipment/jungheinrich-etv-216i.webp" alt="" width={36} height={36} />
            <span>
              <strong>ETV 216i</strong>
              <small>/products/etv-216i</small>
            </span>
          </span>
          <span className="emma-mini-card is-bottom">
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

/** Homepage (/) flagship Emma placement + bright fleet chat controls. */
export function FlagshipHomeEmma() {
  const chat = useRootTarget('.home-boomlift-floating.is-centre', HOME_PATHS);
  const inventoryCard = useRootTarget('#meet-aria.antbuildz-inventory-agent-card .aria-sales-agent-cta__panel', HOME_PATHS);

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

  return (
    <>
      {chat && createPortal(
        <>
          <GroundedEmma placement="home-hero" />
          <div className="emma-greeting">
            <span>Meet <strong>Emma</strong>, your AI sales agent</span>
            <button
              className="emma-open"
              type="button"
              aria-label="Open AI agent chat"
              onClick={() => document.querySelector<HTMLButtonElement>('[data-antbuildz-ai-open]')?.click()}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 21V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4H8zM7 9h10M7 13h7" />
              </svg>
            </button>
          </div>
          <a
            href="/ai-webstore-suite"
            className="emma-webstore-dna"
            aria-label="Explore AI Webstore Suite product discovery"
          >
            <span className="emma-webstore-dna__badge">
              <i className="emma-webstore-dna__dot" aria-hidden="true" />
              <span>Webstore Discovery</span>
            </span>
            <span className="emma-webstore-dna__label">Google &amp; AI Search</span>
            <code className="emma-webstore-dna__url">/products/jlg-1250ajp</code>
          </a>
        </>,
        chat,
      )}
      {inventoryCard && createPortal(<GroundedEmma placement="inventory" />, inventoryCard)}
    </>
  );
}

/** Source-owned interactive B2B Pump Sizing / Parts Fitment / Business Rules phone demo on /ai-agent. */
function SalesAgentHeroInteractiveChat() {
  const [activeId, setActiveId] = useState<AgentWorkflowId>('pump-sizing');
  const scenario = AGENT_WORKFLOWS.find(item => item.id === activeId) ?? AGENT_WORKFLOWS[0];

  return (
    <div className="bright-chat-mockup bright-glass-chat bright-chat-theme-demo bright-chat-fade-in emma-agent-interactive-demo" id="demo">
      <div className="bright-chat-header bright-glass-header">
        <span className="bright-status-dot" />
        <span className="bright-chat-title">
          <img src={EMMA_PORTRAIT_SRC} alt={EMMA_PORTRAIT_ALT} width={24} height={24} className="antbuildz-emma-portrait" />
          Antbuildz AI Agent
        </span>
        <span className="bright-online-status"><span /> Online</span>
      </div>

      <div className="emma-agent-scenario-tabs" role="tablist" aria-label="Test AI Agent workflows">
        {AGENT_WORKFLOWS.map(item => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === activeId}
            className={`emma-agent-scenario-tab${item.id === activeId ? ' is-active' : ''}`}
            onClick={() => setActiveId(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="bright-chat-body bright-glass-body emma-agent-chat-body">
        <div className="bright-chat-row bright-user-row">
          <img className="bright-chat-avatar bright-avatar-user" src="/images/industrial-buyer-avatar-asian-v2.jpg" alt="Buyer" width={20} height={20} />
          <div className="bright-chat-msg bright-chat-msg-user"><span>{scenario.buyerQ1}</span></div>
        </div>

        <div className="bright-chat-row emma-agent-ai-row">
          <img className="antbuildz-emma-portrait emma-agent-reply-avatar" src={EMMA_PORTRAIT_SRC} alt="" width={24} height={24} />
          <div className="bright-chat-msg bright-chat-msg-ai"><span>{scenario.agentA1}</span></div>
        </div>

        <div className="bright-chat-row bright-user-row">
          <img className="bright-chat-avatar bright-avatar-user" src="/images/industrial-buyer-avatar-asian-v2.jpg" alt="Buyer" width={20} height={20} />
          <div className="bright-chat-msg bright-chat-msg-user"><span>{scenario.buyerQ2}</span></div>
        </div>

        <div className="bright-chat-row emma-agent-ai-row">
          <img className="antbuildz-emma-portrait emma-agent-reply-avatar" src={EMMA_PORTRAIT_SRC} alt="" width={24} height={24} />
          <div className="bright-chat-msg bright-chat-msg-ai">
            <span>{scenario.agentA2}</span>
            <div className="emma-agent-rule-badge">{scenario.ruleBadge}</div>
            <div className="emma-agent-mini-cards">
              {scenario.cards.map(card => (
                <div className="emma-agent-mini-card" key={card.title}>
                  {card.img && (
                    <img src={card.img} alt="" width={34} height={34} />
                  )}
                  <div className="emma-agent-mini-card__copy">
                    <strong>{card.title}</strong>
                    <small>{card.spec}</small>
                  </div>
                  <span className="emma-agent-mini-card__tag">{card.tag}</span>
                </div>
              ))}
            </div>
            <p className="emma-agent-followup">{scenario.followup}</p>
          </div>
        </div>
      </div>

      <a href="/try-agent" className="bright-glass-input-bar emma-agent-try-link">
        <span>Test interactive agent with your own catalogue</span>
        <strong>Try Now →</strong>
      </a>
    </div>
  );
}

/** AI Agent (/ai-agent) flagship Emma placement, differentiated chat, and closing CTA swap. */
export function FlagshipAgentEmma() {
  const phoneMockup = useRootTarget('[data-antbuildz-sales-agent] .bright-hero-mockup-right', AGENT_PATHS);
  const copyBlock = useRootTarget('[data-antbuildz-sales-agent] .bright-hero-copy-block', AGENT_PATHS);
  const closingMedia = useRootTarget('[data-antbuildz-sales-agent] .antbuildz-sales-agent-cta-media', AGENT_PATHS);

  useEffect(() => {
    if (!phoneMockup) return;
    let hiddenLegacy: HTMLElement | null = null;
    const hideBundleChat = () => {
      phoneMockup.querySelectorAll<HTMLElement>('.bright-chat-mockup:not(.emma-agent-interactive-demo)').forEach(node => {
        if (!node.hidden) {
          node.hidden = true;
          node.inert = true;
          node.setAttribute('aria-hidden', 'true');
          hiddenLegacy = node;
        }
      });
    };
    const obs = new MutationObserver(hideBundleChat);
    obs.observe(phoneMockup, { childList: true, subtree: true });
    hideBundleChat();
    return () => {
      obs.disconnect();
      if (hiddenLegacy) {
        hiddenLegacy.hidden = false;
        hiddenLegacy.inert = false;
        hiddenLegacy.removeAttribute('aria-hidden');
      }
    };
  }, [phoneMockup]);

  useEffect(() => {
    if (!closingMedia) return;
    closingMedia.classList.add('emma-agent-closing-stage');
    const legacyLady = closingMedia.querySelector<HTMLImageElement>('img');
    if (legacyLady) {
      legacyLady.src = '/images/solution-dealers.jpg';
      legacyLady.alt = '';
      legacyLady.classList.add('emma-agent-closing-backdrop');
    }
    return () => {
      closingMedia.classList.remove('emma-agent-closing-stage');
    };
  }, [closingMedia]);

  return (
    <>
      {phoneMockup && createPortal(
        <>
          <SalesAgentHeroInteractiveChat />
          <GroundedEmma placement="agent-hero" />
        </>,
        phoneMockup,
      )}
      {copyBlock && createPortal(
        <div className="emma-brand-control-host">
          <p className="emma-brand-control-note">
            <span className="emma-brand-control-dot" aria-hidden="true" />
            <span><strong>Your brand on your site:</strong> deploy with your company logo, approved specs &amp; human handover rules.</span>
          </p>
        </div>,
        copyBlock,
      )}
      {closingMedia && createPortal(<GroundedEmma placement="agent-closing" />, closingMedia)}
    </>
  );
}

/** AI Webstore Suite (/ai-webstore-suite) flagship Emma placement, stage pill, and tablet closing CTA. */
export function FlagshipWebstoreEmma() {
  const [stageIdx, setStageIdx] = useState(0);

  const story = useRootTarget('.webstore2-page > section:first-of-type [data-stage]', WEBSTORE_PATHS);
  const closingSection = useRootTarget('.webstore2-page section:has(> .ws2-final-cta-grid)', WEBSTORE_PATHS);
  const chatStoryboard = useRootTarget('[data-chat-loop][data-stage]', WEBSTORE_PATHS);

  useEffect(() => {
    if (!story) return;
    story.classList.add('emma-webstore-story-host');
    const sync = () => {
      const n = Number(story.dataset.stage ?? 0);
      if (!Number.isNaN(n)) setStageIdx(Math.max(0, Math.min(2, n)));
    };
    const observer = new MutationObserver(sync);
    observer.observe(story, { attributes: true, attributeFilter: ['data-stage'] });
    const frame = window.requestAnimationFrame(sync);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      story.classList.remove('emma-webstore-story-host');
    };
  }, [story]);

  useEffect(() => {
    if (!chatStoryboard) return;
    const highlight = () => {
      if (chatStoryboard.dataset.stage !== '2' || chatStoryboard.dataset.visible !== 'true') return;
      chatStoryboard.setAttribute('data-emma-highlight', 'true');
      observer.disconnect();
    };
    const observer = new MutationObserver(highlight);
    observer.observe(chatStoryboard, { attributes: true, attributeFilter: ['data-stage', 'data-visible'] });
    highlight();
    return () => {
      observer.disconnect();
      chatStoryboard.removeAttribute('data-emma-highlight');
    };
  }, [chatStoryboard]);

  return (
    <>
      {story && createPortal(<GroundedEmma placement="webstore-hero" stageLabel={WEBSTORE_STAGE_CAPTIONS[stageIdx]} />, story)}
      {closingSection && createPortal(<GroundedEmma placement="webstore-closing" />, closingSection)}
    </>
  );
}
