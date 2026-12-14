'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { inspectInventorySource, type InventoryProvider, type SheetTab } from '../lib/live-inventory';
import { googleSheetId } from '../lib/live-inventory-workbook';

export const INVENTORY_TEMPLATE_URL = '/inventory-template.xlsx';

export const inventoryProviders = {
  google: { label: 'Google Sheets', account: 'Google', resource: 'spreadsheet' },
  onedrive: { label: 'Excel on OneDrive', account: 'Microsoft', resource: 'workbook' },
  notion: { label: 'Notion', account: 'Notion', resource: 'database' },
} satisfies Record<InventoryProvider, { label: string; account: string; resource: string }>;

const providerOptions = Object.keys(inventoryProviders) as InventoryProvider[];

export function InventoryProviderLabel({ provider }: { provider: InventoryProvider }) {
  return <>
    <InventoryProviderIcon provider={provider} />
    <span>{inventoryProviders[provider].label}</span>
  </>;
}

export function InventoryProviderIcon({ provider, size = 22 }: { provider: InventoryProvider; size?: number }) {
  return <Image src={`/inventory-providers/${provider}.png`} alt="" width={size} height={size} unoptimized />;
}

export function InventoryProviderChoices({ onSelect }: { onSelect: (provider: InventoryProvider) => void }) {
  return <div className="live-inventory-provider-options" role="group" aria-label="Inventory provider">
    {providerOptions.map(provider => <button key={provider} type="button" onClick={() => onSelect(provider)}>
      <InventoryProviderLabel provider={provider} />
    </button>)}
  </div>;
}

export type InventoryWorkbook = { id: string; name: string; provider?: InventoryProvider; tabs: SheetTab[] };

const demoResources = {
  google: {
    name: 'Workshop equipment',
    tab: 'Workshop',
    rows: [
      ['Equipment', 'SKU', 'Depot', 'Status', 'Category'],
      ['Mobile hydraulic press', 'HP-20', 'Tuas', 'Available', 'Workshop equipment'],
      ['Portable tyre changer', 'TC-08', 'Jurong', 'On rent', 'Workshop equipment'],
    ],
    rejected: 'Supplier directory',
  },
  onedrive: {
    name: 'Regional rental fleet.xlsx',
    tab: 'Power equipment',
    rows: [
      ['Item name', 'Stock code', 'Warehouse', 'Quantity on hand', 'Category'],
      ['20 kVA portable generator', 'GEN-20', 'Woodlands', '3', 'Generators'],
      ['6 kW lighting tower', 'LT-06', 'Tuas', '0', 'Lighting'],
      ['22 kW air compressor', 'AC-22', 'Jurong', '1', 'Compressors'],
    ],
    rejected: 'Customer enquiries.xlsx',
  },
  notion: {
    name: 'Warehouse equipment catalogue',
    tab: 'Catalogue',
    rows: [
      ['Equipment name', 'Asset ID', 'Location', 'Equipment status', 'Category'],
      ['Manual pallet stacker', 'PS-03', 'Jurong', 'Available', 'Warehouse equipment'],
      ['Electric pallet truck', 'PT-14', 'Tuas', 'Maintenance', 'Warehouse equipment'],
    ],
    rejected: 'Weekly meeting notes',
  },
} satisfies Record<InventoryProvider, { name: string; tab: string; rows: string[][]; rejected: string }>;

type ReadyReview = Extract<ReturnType<typeof inspectInventorySource>, { kind: 'ready' }>;
type Review = Exclude<ReturnType<typeof inspectInventorySource>, ReadyReview>;

export function InventorySourcePicker({ provider, preview, previewUrl, authorised, onAuthorise, connectedIds, onPublicLink, onConnect }: {
  provider: InventoryProvider;
  preview: boolean;
  previewUrl: string;
  authorised: boolean;
  onAuthorise: () => void;
  connectedIds: string[];
  onPublicLink: (link: string) => void;
  onConnect: (workbook: InventoryWorkbook, review: ReadyReview) => void;
}) {
  const [choice, setChoice] = useState('');
  const [link, setLink] = useState('');
  const [linkIssue, setLinkIssue] = useState('');
  const [pending, setPending] = useState<{ workbook: InventoryWorkbook; review: Review } | null>(null);
  const resourcePicker = useRef<HTMLSelectElement>(null);
  const info = inventoryProviders[provider];
  const resource = demoResources[provider];
  const exampleId = `sample-${provider}-account-inventory`;
  const inspectionId = `sample-${provider}-inspection-inventory`;
  const alreadyConnected = connectedIds.includes(exampleId);
  const inspectionConnected = connectedIds.includes(inspectionId);
  const exampleLink = `https://example.com/${provider}/inventory`;

  useEffect(() => {
    if (authorised) resourcePicker.current?.focus();
  }, [authorised]);

  if (!preview || !authorised) return <div className="inventory-source-picker">
    <p>Authorise access to the {info.resource} you want to sync.</p>
    <div className="inventory-source-sign-in">
      {preview ? <>
        <button type="button" className="live-inventory-primary" onClick={onAuthorise}>Use example {info.account} account</button>
        <small>Simulated sign-in. No account credentials are needed.</small>
      </> : <a href={previewUrl}>Preview {info.account} sign-in</a>}
    </div>
  </div>;

  function inspect(workbook: InventoryWorkbook, tab?: string) {
    const review = inspectInventorySource(workbook.tabs, tab);
    if (review.kind === 'ready') onConnect(workbook, review);
    else setPending({ workbook, review });
  }

  function choose(value: string) {
    setChoice(value);
    setLinkIssue('');
    switch (value) {
      case 'inventory':
        inspect({ id: exampleId, provider, name: resource.name, tabs: [{ name: resource.tab, rows: resource.rows }] });
        break;
      case 'inspection':
        inspect({
          id: inspectionId, provider, name: 'Equipment inspection log',
          tabs: [{ name: 'Inspections', rows: [['Equipment name', 'Condition'], ['Mobile hydraulic lift table', 'Recently serviced']] }],
        });
        break;
      case 'other':
        inspect({
          id: `sample-${provider}-non-inventory`, provider, name: resource.rejected,
          tabs: [{ name: 'Notes', rows: [['Name', 'Status', 'Notes'], ['Alex', 'Completed', 'Follow up on Friday']] }],
        });
        break;
      default:
        setPending(null);
    }
  }

  function connectLink(value: string) {
    const pastedLink = value.trim();
    if (pastedLink === exampleLink) {
      if (alreadyConnected) setLinkIssue('This example is already connected.');
      else choose('inventory');
    } else if (provider === 'google' && googleSheetId(pastedLink)) {
      onPublicLink(pastedLink);
    } else {
      setLinkIssue(`Use the example ${info.resource} link to try this step.`);
    }
  }

  return <div className="inventory-source-picker">
    <p className="inventory-source-demo-account">Example {info.account} account connected</p>
    <label htmlFor="inventory-demo-resource">Choose a {info.resource}</label>
    <select id="inventory-demo-resource" ref={resourcePicker} value={choice} onChange={event => choose(event.target.value)}>
      <option value="">Select a {info.resource}</option>
      <option value="inventory" disabled={alreadyConnected}>{resource.name}{alreadyConnected ? ' (connected)' : ''}</option>
      <option value="inspection" disabled={inspectionConnected}>Equipment inspection log{inspectionConnected ? ' (connected)' : ''}</option>
      <option value="other">{resource.rejected}</option>
    </select>
    <form onSubmit={event => { event.preventDefault(); connectLink(link); }}>
      <div>
        <label htmlFor="inventory-resource-link">Or paste a {info.resource} link</label>
        <input id="inventory-resource-link" type="url" placeholder="https://…" value={link} required
          onChange={event => { setLink(event.target.value); setLinkIssue(''); }}
          onPaste={event => {
            const pastedLink = event.clipboardData.getData('text').trim();
            if (pastedLink !== exampleLink && !(provider === 'google' && googleSheetId(pastedLink))) return;
            event.preventDefault();
            setLink(pastedLink);
            connectLink(pastedLink);
          }} />
      </div>
      <div className="live-inventory-link-footer">
        <button type="button" className="live-inventory-text-action"
          onClick={() => { setLink(exampleLink); setLinkIssue(''); }}>Use example link</button>
        <button type="submit" className="live-inventory-primary" disabled={!link.trim()}>Connect link</button>
      </div>
      {provider === 'google' && <small>Real links in this preview need public Viewer access.</small>}
      {linkIssue && <p className="live-inventory-warning" role="status">{linkIssue}</p>}
    </form>
    {pending && <div className="inventory-source-review" aria-live="polite">
      {pending.review.kind === 'review' ? <>
        <p><strong>Choose the inventory table</strong></p>
        <p>We found equipment details. Availability will show as Unknown.</p>
        <div className="live-inventory-actions">
          {pending.review.candidates.map(name => <button type="button" key={name} onClick={() => inspect(pending.workbook, name)}>Use {name}</button>)}
        </div>
      </> : <>
        <p><strong className="live-inventory-warning">No inventory table found</strong></p>
        <p>Choose another source or use the template to see which headings the importer recognises.</p>
        <a href={INVENTORY_TEMPLATE_URL} download>Download inventory template</a>
      </>}
    </div>}
  </div>;
}
