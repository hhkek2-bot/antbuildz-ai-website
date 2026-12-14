'use client';

import { createPortal } from 'react-dom';
import Image from 'next/image';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import './console-account-profile.css';

// The Console preview is anonymous. Keep it separate from both the protected
// dashboard profile and the business context used by the agent.
const storageKey = 'antbuildz-console-account-profile-v1';
const sample = {
  name: 'Demo Partner', email: 'demo@example.com', position: 'Manager', phone: '+65 6000 0000',
  officeAddress: 'Demo workspace address', country: 'Singapore', avatar: '',
  companyName: 'Demo Equipment Pte Ltd', companyRegNo: 'DEMO-REG-001',
  businessSegments: ['O&G', 'Marine', 'Building', 'Warehousing'],
  ccEmail: '', cc2Email: '', cc3Email: '',
};
type Profile = typeof sample;
const copyFields = ['ccEmail', 'cc2Email', 'cc3Email'] as const;
type Recipients = Pick<Profile, typeof copyFields[number]>;
type Details = Omit<Profile, keyof Recipients>;

function readProfile(): Profile {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (!stored || !Array.isArray(stored.businessSegments)
      || !stored.businessSegments.every((item: unknown) => typeof item === 'string')
      || Object.keys(sample).some(key => key !== 'businessSegments' && typeof stored[key] !== 'string')
      || (stored.avatar && !/^data:image\/(png|jpeg|webp);base64,/.test(stored.avatar))) return sample;
    return stored;
  } catch { return sample; }
}

// Both versions of the copied sidebar send Account to the separate workspace.
// Use the Console's own Settings action to keep the agent and close its drawer.
export function handleConsoleAccount(event: MouseEvent) {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest<HTMLButtonElement>('.exact-ai-console aside button');
  if (!button || (button.getAttribute('aria-label') || button.textContent?.trim()) !== 'Account') return;
  const settings = button.closest('aside')?.querySelector<HTMLButtonElement>('[data-tutorial-target="nav-settings"]');
  if (!settings) return;
  event.preventDefault();
  event.stopPropagation();
  settings.dataset.openProfile = 'true';
  settings.click();
}

function setProfileHash(open: boolean) {
  const url = new URL(location.href);
  url.hash = open ? 'profile' : '';
  // This is an in-panel edit. The copied router shows a page loader on history.replaceState.
  History.prototype.replaceState.call(history, history.state, '', url);
}

// The copied Console reuses the panel when switching to Chat Interface.
export function accountProfileHost(root: HTMLElement) {
  const tab = root.querySelector<HTMLButtonElement>('.exact-ai-console main [data-tutorial-target="settings-general"]');
  const panel = tab?.closest('[role="tablist"]')?.parentElement;
  const sidebar = root.querySelector('.exact-ai-console aside');
  const account = sidebar?.querySelector<HTMLButtonElement>('button[aria-label="Account"], button:has(.lucide-circle-user-round)');
  if (account) {
    if (!account.hasAttribute('data-console-account')) account.dataset.consoleAccount = '';
    if (panel && !tab?.closest('.company-profile-open')) account.setAttribute('aria-current', 'page');
    else account.removeAttribute('aria-current');
  }
  if (!panel || !tab) return null;
  const title = root.querySelector('.exact-ai-console .bright-topbar h1');
  if (title?.textContent === 'Settings') title.textContent = 'Account';
  const existing = panel.querySelector<HTMLElement>(':scope > .console-account');
  const request = root.querySelector<HTMLElement>('[data-tutorial-target="nav-settings"][data-open-profile]');
  if (request) {
    delete request.dataset.openProfile;
    const profileTab = existing?.querySelector<HTMLButtonElement>('#account-tab-profile');
    if (profileTab) profileTab.click();
    else setProfileHash(true);
    tab.closest('main')?.scrollTo(0, 0);
  }
  if (existing) return existing;
  const host = document.createElement('div');
  host.className = 'console-account';
  panel.prepend(host);
  return host;
}

function Avatar({ name, avatar }: Details) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  return <span className="account-avatar" aria-hidden="true">
    {avatar ? <Image src={avatar} unoptimized width={60} height={60} alt="" /> : initials || '–'}
  </span>;
}

function AccountTabs({ profile, select }: { profile: boolean; select: (profile: boolean) => void }) {
  return <div role="tablist" aria-label="Account" className="account-tabs" onKeyDown={event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === 'Home' || (event.key !== 'End' && !profile);
    select(next);
    event.currentTarget.querySelector<HTMLButtonElement>(next ? '#account-tab-profile' : '#account-tab-settings')?.focus();
  }}>
    <button type="button" role="tab" id="account-tab-profile" aria-controls="account-profile"
      aria-selected={profile} tabIndex={profile ? 0 : -1} onClick={() => select(true)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" /><circle cx="12" cy="9" r="3" /><path d="M5 19c1-6 13-6 14 0" /></svg>
      Profile
    </button>
    <button type="button" role="tab" id="account-tab-settings" aria-controls="account-settings"
      aria-selected={!profile} tabIndex={profile ? -1 : 0} onClick={() => select(false)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4m6 0h8M3 17h8m6 0h4" /><circle cx="10" cy="7" r="3" /><circle cx="14" cy="17" r="3" /></svg>
      Settings
    </button>
  </div>;
}

function LockIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <rect x="4" y="10" width="16" height="11" rx="2" /><path d="M7 10V7a5 5 0 0 1 10 0v3m-5 4v3" />
  </svg>;
}

// Keep the live password layout as an inert preview, with no credential inputs.
function SecurityPreview({ email, open, toggle }: { email: string; open: boolean; toggle: () => void }) {
  return <section className="account-card account-security">
    <h3><LockIcon />Sign-in and security</h3>
    <div className="account-signin">
      <div>
        <strong>Sign-in email</strong>
        <p>{email}</p>
      </div>
      <button id="account-password-toggle" type="button" data-console-button="secondary"
        aria-expanded={open} aria-controls="account-password" onClick={toggle}>
        {open ? 'Close password details' : 'Change password'}
      </button>
    </div>
    <div id="account-password" hidden={!open}>
      <p>This preview can’t change your password. Use the live Console to update your Antbuildz sign-in.</p>
      <div className="security-fields" aria-hidden="true">
        {['Current password', 'New password', 'Confirm new password'].map(label =>
          <div key={label}>
            <span>{label}</span>
            <div className="security-preview-field">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" />
              </svg>
            </div>
            {label === 'New password' && <small>Use at least 8 characters.</small>}
          </div>)}
        <button disabled type="button" data-console-button="primary">Change password</button>
      </div>
    </div>
  </section>;
}

export function ConsoleAccountProfile({ alertsCard }: { alertsCard: HTMLElement | null }) {
  const [showProfile, setShowProfile] = useState(() => location.hash === '#profile');
  const [more, setMore] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [initial] = useState(readProfile);
  const { ccEmail, cc2Email, cc3Email, ...details } = initial;
  const [recipients, setRecipients] = useState({ ccEmail, cc2Email, cc3Email });
  const [copies, setCopies] = useState(recipients);
  const [copyNotice, setCopyNotice] = useState('');
  const [copyError, setCopyError] = useState('');
  const [saved, setSaved] = useState(details);
  const [draft, setDraft] = useState(saved);
  const [notice, setNotice] = useState('');
  const [segment, setSegment] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [reading, setReading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const sync = () => setShowProfile(location.hash === '#profile');
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  function select(next: boolean) {
    setProfileHash(next);
    setShowProfile(next);
  }

  function toggleMore() {
    if (more) document.querySelector<HTMLButtonElement>('.exact-ai-console [data-tutorial-target="settings-general"]')?.click();
    setMore(!more);
  }

  function openPassword() {
    if (more) toggleMore();
    setPasswordOpen(true);
    select(false);
    requestAnimationFrame(() => {
      const toggle = document.getElementById('account-password-toggle');
      toggle?.closest('main')?.scrollTo(0, 0);
      toggle?.focus({ preventScroll: true });
    });
  }

  function cancel() {
    setDraft(saved);
    setSegment('');
    setPhotoError('');
    setSaveError('');
    setNotice('Changes discarded.');
  }

  function change(patch: Partial<Details>) {
    setNotice('');
    setDraft(current => ({ ...current, ...patch }));
    setSaveError('');
  }

  async function choosePhoto(file?: File) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 1024 * 1024) {
      setPhotoError('Choose a JPG, PNG or WebP image up to 1 MB.');
      return;
    }
    setPhotoError('');
    setReading(true);
    try {
      const photo = await createImageBitmap(file);
      photo.close();
      const reader = new FileReader();
      reader.onload = () => change({ avatar: String(reader.result) });
      reader.onerror = () => setPhotoError('Could not read this photo. Choose another image.');
      reader.onloadend = () => setReading(false);
      reader.readAsDataURL(file);
    } catch {
      setReading(false);
      setPhotoError('Could not read this photo. Choose another image.');
    }
  }

  const segments = draft.businessSegments;
  const pending = segment.trim();
  const withPending = pending && !segments.some(item => item.toLowerCase() === pending.toLowerCase())
    ? [...segments, pending] : segments;
  function addSegment() {
    change({ businessSegments: withPending });
    setSegment('');
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (reading) return;
    const profile = { ...draft, name: draft.name.trim(), country: draft.country.trim(), businessSegments: withPending };
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ...profile, ...recipients }));
    } catch {
      setSaveError('Could not save in this browser. Check storage access or try a smaller photo.');
      return;
    }
    setSaved(profile);
    setDraft(profile);
    setSegment('');
    setSaveError('');
    setNotice('Profile saved in this browser.');
  }

  function saveCopies(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ...saved, ...copies }));
    } catch {
      setCopyError('Could not save the recipients. Check storage access and try again.');
      return;
    }
    setRecipients(copies);
    setCopyNotice('Recipients saved in this browser.');
    setCopyError('');
  }

  function field(key: Exclude<keyof Details, 'businessSegments' | 'avatar' | 'email'>, label: string, autoComplete = 'off') {
    const required = key === 'name' || key === 'country' || key === 'phone';
    return <label>{label}{required && ' *'}
      <input name={key} type={key === 'phone' ? 'tel' : 'text'} autoComplete={autoComplete}
        value={draft[key]} onChange={event => change({ [key]: event.target.value })}
        required={required} maxLength={key === 'officeAddress' ? 500 : 254}
        pattern={key === 'phone' ? String.raw`(?=(?:\D*\d){7,15}\D*$)\+?[\d \(\)\-]{7,24}` : required ? String.raw`.*\S.*` : undefined}
        title={key === 'phone' ? 'Enter a phone number with 7 to 15 digits.' : undefined} />
    </label>;
  }

  const copiesChanged = copyFields.some(key => recipients[key] !== copies[key]);
  const dirty = Boolean(pending) || draft !== saved;
  return <>
    <div className="account-title">
      <h2>Account</h2>
      <p>Manage your profile, account security and notification preferences.</p>
    </div>
    <div className="account-navigation">
      <AccountTabs profile={showProfile} select={select} />
      {!showProfile && <button type="button" className="account-more" aria-expanded={more} onClick={toggleMore}>
        {more ? 'Back to settings' : 'More settings'}
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d={more ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'} />
        </svg>
      </button>}
    </div>
    <section role="tabpanel" id="account-settings" aria-labelledby="account-tab-settings" hidden={showProfile || more}>
      <SecurityPreview email={saved.email} open={passwordOpen} toggle={() => setPasswordOpen(!passwordOpen)} />
    </section>
    <section role="tabpanel" id="account-profile" aria-labelledby="account-tab-profile" hidden={!showProfile}>
      <form id="account-details" className="account-editor" onSubmit={save}>
        <header className="account-summary">
          <Avatar {...draft} />
          <div>
            <h3>{draft.name.trim() || 'Your profile'}</h3>
            <p>{draft.email}</p>
          </div>
          <input type="file" hidden ref={fileInput} accept="image/png,image/jpeg,image/webp"
            onChange={event => { choosePhoto(event.target.files?.[0]); event.target.value = ''; }} />
          <div className="account-quick-actions">
            <button type="button" data-console-button="secondary" disabled={reading} onClick={() => fileInput.current?.click()}>
              {reading ? 'Reading photo…' : 'Change photo'}
            </button>
            <button type="button" data-console-button="secondary" onClick={openPassword}>
              <LockIcon />Change password
            </button>
          </div>
        </header>
        <p className="account-note">Use sample details. Changes stay in this browser and won’t update your live account or AI agents.</p>
        {photoError && <p role="alert">{photoError}</p>}
        <section className="account-card">
          <h3><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4" /><path d="M4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2" /></svg>Personal information</h3>
          <div className="account-fields account-personal">
            {field('name', 'Full name', 'name')}
            {field('position', 'Position', 'organization-title')}
            {field('phone', 'Phone', 'tel')}
          </div>
        </section>
        <section className="account-card">
          <h3><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V3h12v18M16 9h4v12M2 21h20M8 7h4M8 11h4M8 15h4M9 21v-3h2v3" /></svg>Company details</h3>
          <div className="account-fields">
            {field('companyName', 'Company name', 'organization')}
            {field('companyRegNo', 'Registration number')}
            {field('officeAddress', 'Office address', 'street-address')}
            {field('country', 'Country', 'country-name')}
          </div>
          <label htmlFor="account-segment">Business segments</label>
          <div className="account-segments">
            {segments.map(item => <button key={item} type="button" aria-label={`Remove ${item}`}
              onClick={() => change({ businessSegments: segments.filter(value => value !== item) })}>
              {item} <span aria-hidden="true">×</span>
            </button>)}
            <div className="account-add-segment">
              <input id="account-segment" placeholder="Add segment" value={segment} maxLength={80}
                onChange={event => { setNotice(''); setSegment(event.target.value); }}
                onKeyDown={event => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); addSegment(); } }} />
              <button type="button" data-console-button="secondary" disabled={!pending} onClick={addSegment}>Add</button>
            </div>
          </div>
        </section>
        {saveError && <p role="alert">{saveError}</p>}
      </form>
    </section>
    {alertsCard && createPortal(
      <form className="account-copies" onSubmit={saveCopies}>
        <h3>Additional recipients</h3>
        <p>Optional copies of email alerts. This local preview doesn’t send email.</p>
        <div className="account-fields">
          {copyFields.map((key, index) => <label key={key}>CC email {index + 1}
            <input name={key} type="email" autoComplete="off" maxLength={254} value={copies[key]}
              pattern={String.raw`.+@.+\..+`} onChange={event => {
                setCopies({ ...copies, [key]: event.target.value });
                setCopyNotice('');
                setCopyError('');
              }} />
          </label>)}
        </div>
        {copyError && <p role="alert">{copyError}</p>}
        {copyNotice && <p role="status">{copyNotice}</p>}
        {copiesChanged && <div className="account-copy-actions">
          <button type="button" data-console-button="secondary" onClick={() => { setCopies(recipients); setCopyError(''); }}>Cancel</button>
          <button type="submit" data-console-button="primary">Save recipients</button>
        </div>}
      </form>, alertsCard)}
    {showProfile && <div className="account-actions">
      <span role="status">{notice}</span>
      {dirty && <button type="button" data-console-button="secondary" disabled={reading} onClick={cancel}>Cancel</button>}
      <button type="submit" form="account-details" data-console-button="primary" disabled={reading || !dirty}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 3h13l4 4v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM8 3v6h8V3M7 21v-8h10v8" />
        </svg>
        Save changes
      </button>
    </div>}
  </>;
}
