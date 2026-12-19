'use client';

/* Native navigation is required when entering the transferred marketing and sign-up routes. */
/* eslint-disable @next/next/no-html-link-for-pages */
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { EmmaAvatar } from '../emma-avatar';
import { event, key, local, PreviewError, request, type Citation, type Preview } from './client';
import limits from '../../lib/try-agent-limits.json';
import s from './preview.module.css';

type Pending = {
  id: string;
  kind: 'file' | 'website' | 'example';
  name: string;
  file?: File;
  status: 'Queued' | 'Reading' | 'Ready' | 'Failed';
  reason?: string;
};
const formats = '.pdf,.docx,.xlsx,.csv,.txt,.md,.jpg,.jpeg,.png';
const steps = [
  ['Add knowledge', 'Choose a catalogue or product page.'],
  ['Prepare your agent', 'Your sources shape its answers.'],
  ['Start chatting', 'Ask what your customers would ask.'],
];
function Arrow() {
  return <span aria-hidden="true">→</span>;
}
function Activation() {
  return (
    <a className={s.primary} href="/signup" onClick={() => event('activate_click')}>
      Activate My AI Agent <Arrow />
    </a>
  );
}
function SourceIcon({ web = false }: { web?: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {web ? (
        <>
          <circle cx="12" cy="12" r="9" />
          <ellipse cx="12" cy="12" rx="4" ry="9" />
          <path d="M3 12h18" />
        </>
      ) : (
        <>
          <path d="M6 3h8l4 4v14H6z" />
          <path d="M14 3v5h4M9 12h6m-6 4h6" />
        </>
      )}
    </svg>
  );
}

function Evidence({
  citation,
  token,
  report,
}: {
  citation: Citation;
  token: string;
  report: (error: string) => void;
}) {
  const [asset, setAsset] = useState<{ kind: string; value: string }>();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!citation.showPicture) return;
    let active = true;
    request<{ data: string }>('asset', token, JSON.stringify({ id: citation.id, kind: 'picture' }))
      .then((result) => {
        if (active) setAsset({ kind: 'picture', value: result.data });
      })
      .catch(() => {
        /* The visitor can retry with View picture. */
      });
    return () => {
      active = false;
    };
  }, [citation.id, citation.showPicture, token]);
  async function show(kind: 'text' | 'picture' | 'catalogue') {
    if (asset?.kind === kind) {
      setAsset(undefined);
      return;
    }
    setBusy(true);
    try {
      const reply = await request<{ data: string }>(
        'asset',
        token,
        JSON.stringify({ id: citation.id, kind }),
      );
      if (kind === 'catalogue') {
        const bytes = Uint8Array.from(atob(reply.data), (c) => c.charCodeAt(0));
        const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        const link = document.createElement('a');
        link.download = citation.name.replace(/\.pdf$/i, '') + ' - preview.pdf';
        link.href = url;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      } else setAsset({ kind, value: reply.data });
    } catch (e) {
      report((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={s.evidence}>
      <strong>{citation.name}</strong>
      <div className={s.links}>
        <button disabled={busy} onClick={() => show('text')}>
          Source text
        </button>
        {citation.picture && (
          <button disabled={busy} onClick={() => show('picture')}>
            View picture
          </button>
        )}
        {citation.catalogue && (
          <button disabled={busy} onClick={() => show('catalogue')}>
            Download catalogue
          </button>
        )}
        {citation.url && (
          <a href={citation.url} target="_blank" rel="noopener noreferrer">
            Open source website ↗
          </a>
        )}
      </div>
      {asset?.kind === 'text' && <pre>{asset.value}</pre>}
      {/* Images are sanitised JPEGs served only to the owning preview session. */}
      {asset?.kind === 'picture' && (
        // eslint-disable-next-line @next/next/no-img-element -- session-scoped, already resized JPEG
        <img
          src={'data:image/jpeg;base64,' + asset.value}
          alt={'Source illustration from ' + citation.name}
        />
      )}
    </div>
  );
}

const subscribeLocation = () => () => {};

export function AgentPreview() {
  const [mode, setMode] = useState<'edit' | 'process' | 'chat'>('edit');
  const available = useSyncExternalStore(subscribeLocation, local, () => true);
  const [view, setView] = useState<Preview>();
  const [token, setToken] = useState('');
  const [pending, setPending] = useState<Pending[]>([]);
  const [tab, setTab] = useState<'file' | 'website'>('file');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState('');
  const [mobileSources, setMobileSources] = useState(false);
  const retryTurn = useRef({ question: '', id: '' });
  const fileInput = useRef<HTMLInputElement>(null);
  const transcript = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const limitHeading = useRef<HTMLHeadingElement>(null);
  const readyCount = view?.sources.length || 0;
  const staged = pending.filter((p) => p.status !== 'Ready');

  function failed(e: unknown) {
    if (e instanceof PreviewError && e.status === 410) {
      sessionStorage.removeItem(key);
      setView(undefined);
      setToken('');
      setMode('edit');
      setPending((items) => items.filter((item) => item.status !== 'Ready'));
    }
    setError(e instanceof Error ? e.message : 'Please try again.');
  }
  useEffect(() => {
    let mounted = true;
    if (local()) {
      event('page_visit');
      const stored = sessionStorage.getItem(key);
      if (stored) {
        request<Preview>('state', stored, '')
          .then((state) => {
            if (mounted) {
              setToken(stored);
              setView(state);
              if (state.sources.length) setMode('chat');
            }
          })
          .catch((e) => {
            if (mounted) failed(e);
          });
      }
    }
    return () => {
      mounted = false;
    };
  }, []);
  useEffect(() => {
    if (mode === 'chat' && view?.remaining === 0) limitHeading.current?.focus();
  }, [mode, view?.remaining]);
  useEffect(() => {
    if (mode !== 'edit') heading.current?.focus({ preventScroll: true });
  }, [mode]);
  useEffect(() => {
    const el = transcript.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [view?.turns.length, sending]);
  useEffect(() => {
    if (!view) return;
    const timer = setTimeout(
      () => failed(new PreviewError('Your preview has expired. Add your sources to start again.', 410)),
      Math.max(0, view.expires * 1000 - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [view]);

  function queue(items: Omit<Pending, 'id' | 'status'>[]) {
    if (busy) return;
    setError('');
    if (
      items.some((it) => it.file && !formats.split(',').some((ext) => it.name.toLowerCase().endsWith(ext)))
    ) {
      setError('Choose a PDF, DOCX, XLSX, CSV, TXT, Markdown, PNG or JPEG file.');
      return;
    }
    if (
      items.some((it) => pending.some((p) => p.name === it.name && p.kind === it.kind)) ||
      readyCount + staged.length + items.length > limits.sources
    ) {
      setError(`Choose up to ${limits.sources} different sources.`);
      return;
    }
    if ([...staged, ...items].reduce((n, it) => n + (it.file?.size || 0), 0) > limits.uploadMiB * 1024 * 1024) {
      setError(`Choose files totalling ${limits.uploadMiB} MB or less.`);
      return;
    }
    setPending((old) => [
      ...old,
      ...items.map((it) => ({ ...it, id: crypto.randomUUID(), status: 'Queued' as const })),
    ]);
  }
  function files(list: FileList | null) {
    if (list?.length) {
      event('select_file');
      queue(Array.from(list, (file) => ({ name: file.name, kind: 'file', file })));
    }
  }
  function addUrl() {
    try {
      const candidate = new URL(url.trim());
      if (candidate.protocol !== 'https:' || candidate.username || candidate.password) throw Error();
      queue([{ kind: 'website', name: candidate.href }]);
      setUrl('');
    } catch {
      setError('Enter the full HTTPS address of a public product page.');
    }
  }
  async function suggestions(id: string) {
    try {
      setView(await request<Preview>('suggest', id, ''));
    } catch (e) {
      failed(e);
    }
  }
  async function start() {
    if (busy || (!staged.length && !readyCount)) return;
    setBusy(true);
    setError('');
    setMode('process');
    let id = token || sessionStorage.getItem(key) || '';
    let state = view;
    let errors = false;
    const mark = (row: string, status: Pending['status'], reason?: string) =>
      setPending((list) => list.map((p) => (p.id === row ? { ...p, status, reason } : p)));
    try {
      if (!id) {
        const created = await request<Preview & { token: string }>('session', '', '');
        id = created.token;
        sessionStorage.setItem(key, id);
        setToken(id);
      }
      for (const item of staged) {
        mark(item.id, 'Reading');
        try {
          state = await request<Preview>(
            'source',
            id,
            item.file || (item.kind === 'website' ? item.name : ''),
            {
              'X-Preview-Name': encodeURIComponent(item.name),
              'X-Preview-Kind': item.kind,
            },
          );
          setView(state);
          mark(item.id, 'Ready');
        } catch (e) {
          if (e instanceof PreviewError && e.status === 410) throw e;
          errors = true;
          mark(item.id, 'Failed', (e as Error).message);
        }
      }
      if (state?.sources.length) {
        await suggestions(id);
        if (!errors) {
          setMode('chat');
          setPending([]);
          event('conversation_started');
        }
      } else setError('None of these sources could be read. Retry or choose another source.');
    } catch (e) {
      failed(e);
    } finally {
      setBusy(false);
    }
  }
  async function remove(id: string) {
    setBusy(true);
    setError('');
    try {
      const state = await request<Preview>('remove', token, JSON.stringify({ id }));
      setView(state);
      if (!state.sources.length) setMode('edit');
    } catch (e) {
      failed(e);
    } finally {
      setBusy(false);
    }
  }
  async function send(question: string) {
    question = question.trim();
    if (!question || busy || !view?.remaining) return;
    setBusy(true);
    setError('');
    setSending(question);
    if (retryTurn.current.question !== question) retryTurn.current = { question, id: crypto.randomUUID() };
    try {
      const state = await request<Preview>('question', token, JSON.stringify(retryTurn.current));
      setView(state);
      setDraft('');
      retryTurn.current = { question: '', id: '' };
      if (!state.remaining) event('limit_reached');
    } catch (e) {
      setDraft(question);
      failed(e);
    } finally {
      setBusy(false);
      setSending('');
    }
  }

  function sourceRows(edit: boolean) {
    return view?.sources.map((src) => (
      <div className={s.source} key={src.id}>
        <SourceIcon web={src.kind === 'Website'} />
        <span>
          <strong>{src.name}</strong>
          <small>
            {src.kind} · Ready{src.pages ? ' · ' + src.pages + (src.pages === 1 ? ' page' : ' pages') : ''}
          </small>
        </span>
        {edit && (
          <button
            className={s.remove}
            disabled={busy}
            aria-label={'Remove ' + src.name}
            onClick={() => remove(src.id)}
          >
            ×
          </button>
        )}
      </div>
    ));
  }
  const alert = error && (
    <p className={s.error} role="alert">
      {error}
    </p>
  );
  const management = (
    <>
      <div>{sourceRows(true)}</div>
      <p className={s.meta}>
        {readyCount} of {limits.sources} sources · {view?.remaining} questions left
      </p>
      {readyCount < limits.sources && !!view?.remaining && (
        <button
          className={s.secondary}
          disabled={busy}
          onClick={() => {
            setPending([]);
            setMode('edit');
            setError('');
          }}
        >
          Add knowledge
        </button>
      )}
    </>
  );
  return (
    <section className={s.page}>
      {mode !== 'chat' ? (
        <div className={s.landing}>
          <div className={s.intro}>
            <p className={s.eyebrow}>Customer AI Agent preview</p>
            <h1>
              Your Knowledge.<span className="gradient-text">Your AI Agent.</span>
            </h1>
            <p className={s.lead}>
              Give your agent a catalogue, a specification sheet or a product page. Then ask the questions
              your customers ask you.
            </p>
            <ol className={s.steps}>
              {steps.map(([label, desc], i) => (
                <li key={label}>
                  <span aria-hidden="true">{i + 1}</span>
                  <div>
                    <strong>{label}</strong>
                    <small>{desc}</small>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <section className={s.panel} aria-label="Knowledge setup">
            {available === false ? (
              <>
                <h2>Try a guided preview</h2>
                <p>
                  The interactive experience runs in our demo environment. Book a session to try it with your
                  product knowledge.
                </p>
                <a className={s.primary} href="/book-a-demo">
                  Book a Demo <Arrow />
                </a>
              </>
            ) : mode === 'process' ? (
              <>
                <p className={s.eyebrow}>Knowledge processing</p>
                <h2 ref={heading} tabIndex={-1}>
                  {busy ? 'Preparing your agent' : 'Review your sources'}
                </h2>
                <div aria-live="polite">
                  {pending.map((p) => (
                    <div key={p.id} className={s.source}>
                      <SourceIcon web={p.kind === 'website'} />
                      <span>
                        <strong>{p.name}</strong>
                        <small>
                          {p.status}
                          {p.reason && ' · ' + p.reason}
                        </small>
                      </span>
                    </div>
                  ))}
                  {busy && pending.every((p) => p.status !== 'Reading' && p.status !== 'Queued') && (
                    <p>Preparing suggested questions…</p>
                  )}
                </div>
                {alert}
                {!busy && (
                  <div className={s.actions}>
                    {!!readyCount && (
                      <button
                        className={s.primary}
                        onClick={() => {
                          setMode('chat');
                          setPending([]);
                          setError('');
                          event('conversation_started');
                        }}
                      >
                        Chat with ready sources <Arrow />
                      </button>
                    )}
                    <button
                      className={s.secondary}
                      onClick={() => {
                        setPending((list) => list.filter((p) => p.status !== 'Ready'));
                        setMode('edit');
                      }}
                    >
                      Review or retry sources
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                <h2>Add your knowledge</h2>
                <p className={s.subtitle}>Choose up to {limits.sources} sources for your preview.</p>
                <div className={s.tabs} role="group" aria-label="Source type">
                  {(['file', 'website'] as const).map((t) => (
                    <button
                      key={t}
                      aria-pressed={tab === t}
                      onClick={() => {
                        setTab(t);
                        setError('');
                        if (t === 'website') event('select_website');
                      }}
                    >
                      <SourceIcon web={t === 'website'} />
                      {t === 'file' ? 'Upload files' : 'Website URL'}
                    </button>
                  ))}
                </div>
                {tab === 'file' ? (
                  <>
                    <input
                      type="file"
                      ref={fileInput}
                      multiple
                      accept={formats}
                      hidden
                      onChange={(e) => {
                        files(e.target.files);
                        e.target.value = '';
                      }}
                    />
                    <button
                      className={s.drop}
                      data-drag={drag}
                      onClick={() => fileInput.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDrag(true);
                      }}
                      onDragLeave={() => setDrag(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDrag(false);
                        files(e.dataTransfer.files);
                      }}
                    >
                      <span className={s.uploadIcon} aria-hidden="true">
                        ↑
                      </span>
                      <strong>
                        Choose files <span>or drag them here</span>
                      </strong>
                      <small>
                        Text PDFs, DOCX, XLSX, CSV, TXT, MD and labelled pictures
                        <br />
                        PNG or JPEG · {limits.uploadMiB} MB total
                      </small>
                    </button>
                  </>
                ) : (
                  <form
                    className={s.url}
                    onSubmit={(e) => {
                      e.preventDefault();
                      addUrl();
                    }}
                  >
                    <label htmlFor="product-url">Public website or product page</label>
                    <div>
                      <input
                        id="product-url"
                        type="url"
                        required
                        maxLength={1800}
                        placeholder="https://yourcompany.com/products"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                      />
                      <button className={s.secondary}>Add</button>
                    </div>
                    <small>Up to {limits.webPages} readable website pages per preview.</small>
                  </form>
                )}
                {sourceRows(true)}
                {staged.map((p) => (
                  <div className={s.source} key={p.id}>
                    <SourceIcon web={p.kind === 'website'} />
                    <span>
                      <strong>{p.name}</strong>
                      <small>
                        {p.status}
                        {p.reason && ' · ' + p.reason}
                      </small>
                    </span>
                    <button
                      className={s.remove}
                      aria-label={'Remove ' + p.name}
                      onClick={() => setPending((items) => items.filter((x) => x.id !== p.id))}
                    >
                      ×
                    </button>
                  </div>
                ))}
                {!readyCount && !staged.some((p) => p.kind === 'example') && (
                  <button
                    className={s.example}
                    onClick={() => queue([{ kind: 'example', name: 'JLG 1250AJP specification sheet' }])}
                  >
                    Try the JLG boom lift example <Arrow />
                  </button>
                )}
                {alert}
                <button
                  className={s.primary}
                  disabled={busy || (!readyCount && !staged.length)}
                  onClick={start}
                >
                  Try My AI Agent <Arrow />
                </button>
                <p className={s.reassure}>No registration or credit card required.</p>
                <p className={s.notice}>
                  Use public or non-confidential information. Preview knowledge stays in this temporary demo
                  session. <a href="/agreements/privacy">Privacy policy</a>
                </p>
              </>
            )}
          </section>
        </div>
      ) : (
        view && (
          <div className={s.workspace}>
            <aside className={s.sidebar}>
              <p className={s.eyebrow}>Preview workspace</p>
              <h2>Your knowledge</h2>
              {management}
              {!!view.remaining && (
                <div className={s.activate}>
                  <p>Personalise your agent and set it up for your customer channels.</p>
                  <Activation />
                  <small>Sign up separately. Preview sources do not transfer.</small>
                </div>
              )}
            </aside>
            <section className={s.chat} aria-label="Agent conversation">
              <header className={s.identity}>
                <EmmaAvatar size={46} />
                <div>
                  <h1 ref={heading} tabIndex={-1}>
                    Your AI Agent
                  </h1>
                  <small>Customer conversation preview</small>
                </div>
                <span className={s.count}>{view.remaining} of {limits.questions} questions left</span>
              </header>
              <div className={s.mobile}>
                <button
                  className={s.knowledgeToggle}
                  aria-expanded={mobileSources}
                  onClick={() => setMobileSources(!mobileSources)}
                >
                  Your knowledge ({readyCount}) <span>{mobileSources ? '−' : '+'}</span>
                </button>
                {mobileSources && management}
              </div>
              <div
                className={s.transcript}
                ref={transcript}
                role="log"
                aria-label="Conversation history"
                aria-live="polite"
              >
                <div className={s.agentRow}>
                  <EmmaAvatar size={24} decorative className={s.bubbleAvatar} />
                  <p className={s.agentText}>
                    I’ve read your {readyCount === 1 ? 'source' : 'sources'}. What would you like to know about
                    your products or specifications?
                  </p>
                </div>
                {!view.turns.length && (
                  <div className={s.suggestions}>
                    <strong>Try a customer question</strong>
                    {view.suggestions.map((q) => (
                      <button key={q} disabled={busy} onClick={() => send(q)}>
                        {q} <Arrow />
                      </button>
                    ))}
                    {!view.suggestions.length && (
                      <button
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          setError('');
                          try {
                            await suggestions(token);
                          } finally {
                            setBusy(false);
                          }
                        }}
                      >
                        Generate questions
                      </button>
                    )}
                  </div>
                )}
                {view.turns.map((turn) => (
                  <div key={turn.id} className={s.exchange}>
                    <p className={s.customer}>{turn.question}</p>
                    <div className={s.agentRow}>
                      <EmmaAvatar size={24} decorative className={s.bubbleAvatar} />
                      <p className={s.agentText}>{turn.reply}</p>
                    </div>
                    {turn.citations.map((c) => (
                      <Evidence key={c.id} citation={c} token={token} report={setError} />
                    ))}
                  </div>
                ))}
                {sending && (
                  <>
                    <p className={s.customer}>{sending}</p>
                    <p role="status">Reading your sources…</p>
                  </>
                )}
              </div>
              {alert}
              {view.remaining ? (
                <form
                  className={s.composer}
                  onSubmit={(e) => {
                    e.preventDefault();
                    send(draft);
                  }}
                >
                  <label className={s.sr} htmlFor="agent-question">
                    Your customer question
                  </label>
                  <input
                    id="agent-question"
                    autoComplete="off"
                    maxLength={500}
                    placeholder="Ask about your products…"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <button className={s.primary} disabled={busy || !draft.trim()}>
                    Send <Arrow />
                  </button>
                </form>
              ) : (
                <div className={s.limit}>
                  <h2 ref={limitHeading} tabIndex={-1}>
                    Your AI Agent Is Just Getting Started.
                  </h2>
                  <p>
                    Add more knowledge, set business rules and deploy your agent across your customer
                    channels. Preview sources do not transfer at sign-up.
                  </p>
                  <div className={s.actions}>
                    <Activation />
                    <a className={s.secondary} href="/pricing">
                      Explore Pricing
                    </a>
                  </div>
                </div>
              )}
              {!!view.remaining && (
                <div className={s.mobileActivation}>
                  <a href="/signup" onClick={() => event('activate_click')}>
                    Activate My AI Agent <Arrow />
                  </a>
                  <small>Sign-up starts a separate setup.</small>
                </div>
              )}
            </section>
          </div>
        )
      )}
    </section>
  );
}
