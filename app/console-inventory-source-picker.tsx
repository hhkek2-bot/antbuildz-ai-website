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
    name: 'Rental & Workshop Fleet',
    demoLink: 'https://docs.google.com/spreadsheets/d/sample-google-fleet/edit',
    tab: 'Workshop & Fleet',
    rows: [
      ['Equipment', 'SKU', 'Unit ID', 'Depot', 'Status', 'Make', 'Model', 'Specification', 'Condition', 'Day rate'],
      ['3-tonne electric forklift', 'FLT-3E', 'FLT-08', 'Jurong', 'Available', 'Toyota', '8FBN30', '3 t · 4.7 m mast', 'Very good', 'S$145'],
      ['5-tonne diesel forklift', 'FLT-5D', 'FLT-12', 'Tuas', 'Maintenance', 'Mitsubishi', 'FD50', '5 t · 4.5 m mast', 'Awaiting inspection', 'S$195'],
      ['1.6-tonne reach truck', 'RCH-16', 'RCH-04', 'Jurong', 'Available', 'Toyota', 'BT Reflex', '1.6 t · 8 m lift', 'Good', 'S$165'],
      ['8 m electric scissor lift', 'SL-08', 'SL-18', 'Jurong', 'Available', 'Genie', 'GS-1932', '8 m working height', 'Good', 'S$110'],
      ['16 m articulated boom lift', 'BL-16', 'BL-07', 'Tuas', 'On rent', 'Genie', 'Z-45', '16 m working height', 'Good', 'S$280'],
      ['45 kVA diesel generator', 'GEN-45', 'GEN-03', 'Tuas', 'Available', 'Denyo', 'DCA-45', '45 kVA · 3 phase', 'Recently serviced', 'S$185'],
      ['Mobile hydraulic press', 'HP-20', 'HP-02', 'Tuas', 'Available', 'Enerpac', 'IP-20', '20 t · workshop frame', 'Good', 'S$95'],
      ['Portable tyre changer', 'TC-08', 'TC-01', 'Jurong', 'On rent', 'Corghi', 'A2024', 'Up to 24 in rim', 'Good', 'S$85'],
    ],
    rejected: 'Supplier directory',
  },
  onedrive: {
    name: 'Regional rental fleet.xlsx',
    demoLink: 'https://onedrive.live.com/edit?id=sample-onedrive-fleet',
    tab: 'Power equipment',
    rows: [
      ['Item name', 'Stock code', 'Warehouse', 'Quantity on hand', 'Category', 'Make', 'Model', 'Specification', 'Day rate'],
      ['20 kVA portable generator', 'GEN-20', 'Woodlands', '3', 'Generators', 'Denyo', 'DCA-25', '20 kVA · 3 phase', 'S$140'],
      ['100 kVA diesel generator', 'GEN-100', 'Tuas', '2', 'Generators', 'Denyo', 'DCA-100', '100 kVA · 3 phase', 'S$310'],
      ['6 kW lighting tower', 'LT-06', 'Tuas', '0', 'Lighting', 'Generac', 'VTevo', '4 × 320 W LED · 8.5 m mast', 'S$125'],
      ['22 kW air compressor', 'AC-22', 'Jurong', '1', 'Compressors', 'Atlas Copco', 'XAS 88', '5 m³/min · 7 bar', 'S$175'],
      ['10 m electric scissor lift', 'SL-10', 'Tuas', '4', 'Access platforms', 'JLG', '2632ES', '10 m working height', 'S$130'],
      ['20 m articulated boom lift', 'BL-20', 'Woodlands', '1', 'Access platforms', 'JLG', '600AJ', '20 m working height', 'S$360'],
    ],
    rejected: 'Customer enquiries.xlsx',
  },
  notion: {
    name: 'Warehouse equipment catalogue',
    demoLink: 'https://www.notion.so/sample-notion-catalogue',
    tab: 'Catalogue',
    rows: [
      ['Equipment name', 'Asset ID', 'Location', 'Equipment status', 'Category', 'Make', 'Model', 'Specification'],
      ['Manual pallet stacker', 'PS-03', 'Jurong', 'Available', 'Warehouse equipment', 'Crown', 'M-10', '1 t · 1.6 m lift'],
      ['Electric pallet truck', 'PT-14', 'Tuas', 'Maintenance', 'Warehouse equipment', 'Crown', 'WP 3200', '2 t · 1.15 m forks'],
      ['2.5-tonne electric forklift', 'FLT-25E', 'Jurong', 'Available', 'Forklifts', 'Toyota', '8FBE25', '2.5 t · 4.5 m mast'],
      ['6 m vertical mast lift', 'VM-06', 'Woodlands', 'Available', 'Access platforms', 'JLG', '1230ES', '6 m working height'],
      ['12 m electric scissor lift', 'SL-12', 'Tuas', 'Available', 'Access platforms', 'Skyjack', 'SJIII 4632', '12 m working height'],
      ['Hydraulic return filter', 'HF-42', 'Jurong', 'Available', 'Spare parts', 'Donaldson', 'P164378', '10 μm · spin-on'],
    ],
    rejected: 'Weekly meeting notes',
  },
} satisfies Record<InventoryProvider, { name: string; demoLink: string; tab: string; rows: string[][]; rejected: string }>;

type ReadyReview = Extract<ReturnType<typeof inspectInventorySource>, { kind: 'ready' }>;
type Review = Exclude<ReturnType<typeof inspectInventorySource>, ReadyReview>;

export function InventorySourcePicker({ provider, authorised, onAuthorise, connectedIds, onPublicLink, onConnect }: {
  provider: InventoryProvider;
  authorised: boolean;
  onAuthorise: () => void;
  connectedIds: string[];
  onPublicLink: (link: string) => void;
  onConnect: (workbook: InventoryWorkbook, review: ReadyReview) => void;
}) {
  const info = inventoryProviders[provider];
  const resource = demoResources[provider];
  const exampleId = `sample-${provider}-account-inventory`;
  const inspectionId = `sample-${provider}-inspection-inventory`;
  const alreadyConnected = connectedIds.includes(exampleId);
  const inspectionConnected = connectedIds.includes(inspectionId);
  const exampleLink = `https://example.com/${provider}/inventory`;
  const [choice, setChoice] = useState('');
  const [link, setLink] = useState(() => alreadyConnected ? '' : resource.demoLink);
  const [linkIssue, setLinkIssue] = useState('');
  const [pending, setPending] = useState<{ workbook: InventoryWorkbook; review: Review } | null>(null);
  const resourcePicker = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (authorised) resourcePicker.current?.focus();
  }, [authorised]);

  if (!authorised) return <div className="inventory-source-picker">
    <p>Authorise access to the {info.resource} you want to sync.</p>
    <div className="inventory-source-sign-in">
      <button type="button" className="live-inventory-primary" onClick={onAuthorise}>Use example {info.account} account</button>
      <small>Simulated sign-in. No account credentials are needed.</small>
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
    if (pastedLink === resource.demoLink || pastedLink === exampleLink) {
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
            if (pastedLink !== resource.demoLink && pastedLink !== exampleLink && !(provider === 'google' && googleSheetId(pastedLink))) return;
            event.preventDefault();
            setLink(pastedLink);
            connectLink(pastedLink);
          }} />
      </div>
      <div className="live-inventory-link-footer">
        <button type="button" className="live-inventory-text-action"
          onClick={() => { setLink(resource.demoLink); setLinkIssue(''); }}>Use example link</button>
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
