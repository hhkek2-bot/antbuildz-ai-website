'use client';

import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { answerInventory, conflictingUnits, extractInventory, hasInventoryConflict, inspectInventorySource, inventoryCategory, pendingInventoryChange, type InventoryProvider, type InventoryRow } from '../lib/live-inventory';
import { googleSheetId, loadGoogleWorkbook, originalInventoryTitle } from '../lib/live-inventory-workbook';
import { readSources, saveSource, type InventorySource } from '../lib/live-inventory-storage';
import { InventoryProviderChoices, InventoryProviderIcon, InventoryProviderLabel, InventorySourcePicker, INVENTORY_TEMPLATE_URL, inventoryProviders, type InventoryWorkbook } from './console-inventory-source-picker';
import './console-live-inventory.css';

const MINUTE = 60_000;
const PAGE_SIZE = 50;
const INDEXING_DELAY = 600;
const DEMO_REVEAL_MIN_INTERVAL = 70;
const DEMO_REVEAL_MAX_INTERVAL = 200;
const DEMO_REVEAL_BUDGET = 3500;
const IMPORT_DONE_HOLD = 1600;
const INVENTORY_URL = '/ai-agent-console?tab=inventory';
const PREVIEW_URL = `${INVENTORY_URL}&inventoryPreview=1`;
const PREVIEW_ROW_COUNTS = [1_000, 100_000] as const;
const sheetUrl = (id: string) => `https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/edit`;
const FLEET_HEADERS = ['Equipment', 'SKU', 'Unit ID', 'Depot', 'Status', 'Make', 'Model', 'Specification', 'Condition'];
const BASE_COLUMN_WIDTHS = [62, 222, 124, 108, 174, 138];
const DETAIL_COLUMNS = [
  ['Make', ['make', 'manufacturer', 'brand'], 120],
  ['Model', ['model', 'model number'], 108],
  ['Specification', ['specification', 'specifications'], 180],
  ['Condition', ['condition', 'equipment condition'], 148],
  ['Stock on hand', ['stock on hand', 'quantity on hand', 'qty on hand', 'qty in stock', 'stock quantity'], 104, true],
  ['Power', ['power', 'power source', 'fuel type'], 94],
  ['Year', ['year', 'model year'], 68, true],
  ['Meter hours', ['meter hours', 'operating hours'], 104, true],
  ['Last service', ['last service', 'last service date'], 112],
  ['Next inspection', ['next inspection', 'next inspection date'], 120],
  ['Day rate', ['day rate', 'daily rate'], 100, true],
  ['Min. hire', ['min. hire', 'minimum hire'], 92, true],
  ['Notes', ['notes', 'remarks'], 264],
] as const;

const SAMPLE_SHEETS = [
  { id: 'sample-fleet', name: 'Rental Operations – Equipment Fleet', remark: 'Main hire fleet across three depots', tabs: [
    { name: 'Forklifts', rows: [
      FLEET_HEADERS,
      ['3-tonne electric forklift', 'FLT-3E', 'FLT-03', 'Tuas', 'On rent', 'Toyota', '8FBN30', '3 t · 4.7 m mast', 'Recently serviced'],
      ['3-tonne electric forklift', 'FLT-3E', 'FLT-08', 'Jurong', 'Available', 'Toyota', '8FBN30', '3 t · 4.7 m mast', 'Very good'],
      ['5-tonne diesel forklift', 'FLT-5D', 'FLT-12', 'Tuas', 'Maintenance', 'Mitsubishi', 'FD50', '5 t · 4.5 m mast', 'Awaiting inspection'],
      ['2-tonne electric forklift', 'FLT-2E', 'FLT-21', 'Woodlands', 'Available', 'Crown', 'SC 6000', '2 t · 4.3 m mast', 'Good'],
      ['2.5-tonne LPG forklift', 'FLT-25L', 'FLT-22', 'Jurong', 'Available', 'Toyota', '8FG25', '2.5 t · 4.5 m mast', 'Good'],
      ['3.5-tonne diesel forklift', 'FLT-35D', 'FLT-28', 'Tuas', 'On rent', 'Mitsubishi', 'FD35', '3.5 t · 4.5 m mast', 'Good'],
      ['7-tonne diesel forklift', 'FLT-7D', 'FLT-30', 'Woodlands', 'Available', 'Hyster', 'H7.0FT', '7 t · 4 m mast', 'Recently serviced'],
      ['1.6-tonne reach truck', 'RCH-16', 'RCH-04', 'Jurong', 'Available', 'Toyota', 'BT Reflex', '1.6 t · 8 m lift', 'Good'],
      ['2-tonne electric pallet truck', 'PLT-2E', 'PLT-03', 'Jurong', 'Available', 'Crown', 'WP 3200', '2 t · 1.15 m forks', 'Good'],
      ['2.5-tonne rough-terrain forklift', 'FLT-25RT', 'FLT-33', 'Tuas', 'Reserved', 'Manitou', 'M 25', '2.5 t · 4WD', 'Good'],
    ] },
    { name: 'Generators', rows: [
      FLEET_HEADERS,
      ['45 kVA diesel generator', 'GEN-45', 'GEN-03', 'Tuas', 'Available', 'Denyo', 'DCA-45', '45 kVA · 3 phase', 'Recently serviced'],
      ['100 kVA diesel generator', 'GEN-100', 'GEN-06', 'Jurong', 'On rent', 'Denyo', 'DCA-100', '100 kVA · 3 phase', 'Good'],
      ['25 kVA diesel generator', 'GEN-25', 'GEN-09', 'Woodlands', 'Available', 'Atlas Copco', 'QAS 25', '25 kVA · 3 phase', 'Good'],
      ['60 kVA diesel generator', 'GEN-60', 'GEN-12', 'Tuas', 'Available', 'Denyo', 'DCA-60', '60 kVA · 3 phase', 'Good'],
      ['80 kVA diesel generator', 'GEN-80', 'GEN-13', 'Tuas', 'Reserved', 'Atlas Copco', 'QAS 80', '80 kVA · 3 phase', 'Good'],
      ['125 kVA diesel generator', 'GEN-125', 'GEN-15', 'Jurong', 'Available', 'Denyo', 'DCA-125', '125 kVA · 3 phase', 'Recently serviced'],
      ['150 kVA diesel generator', 'GEN-150', 'GEN-16', 'Woodlands', 'Maintenance', 'Denyo', 'DCA-150', '150 kVA · 3 phase', 'Awaiting inspection'],
      ['200 kVA diesel generator', 'GEN-200', 'GEN-20', 'Tuas', 'Available', 'Atlas Copco', 'QAS 200', '200 kVA · 3 phase', 'Good'],
    ] },
    { name: 'Access platforms', rows: [
      FLEET_HEADERS,
      ['8 m electric scissor lift', 'SL-08', 'SL-18', 'Jurong', 'Available', 'Genie', 'GS-1932', '8 m working height', 'Good'],
      ['16 m articulated boom lift', 'BL-16', 'BL-07', 'Tuas', 'On rent', 'Genie', 'Z-45', '16 m working height', 'Good'],
      ['10 m electric scissor lift', 'SL-10', 'SL-21', 'Tuas', 'Available', 'JLG', '2632ES', '10 m working height', 'Good'],
      ['12 m electric scissor lift', 'SL-12', 'SL-22', 'Woodlands', 'Available', 'Skyjack', 'SJIII 4632', '12 m working height', 'Recently serviced'],
      ['14 m diesel scissor lift', 'SL-14D', 'SL-24', 'Jurong', 'Reserved', 'Genie', 'GS-4069 RT', '14 m working height', 'Good'],
      ['20 m articulated boom lift', 'BL-20', 'BL-11', 'Tuas', 'Available', 'JLG', '600AJ', '20 m working height', 'Good'],
      ['22 m telescopic boom lift', 'BL-22', 'BL-15', 'Woodlands', 'Available', 'Genie', 'S-65', '22 m working height', 'Recently serviced'],
      ['26 m telescopic boom lift', 'BL-26', 'BL-18', 'Tuas', 'Maintenance', 'JLG', '800S', '26 m working height', 'Awaiting inspection'],
      ['6 m vertical mast lift', 'VM-06', 'VM-04', 'Jurong', 'Available', 'JLG', '1230ES', '6 m working height', 'Good'],
      ['10 m vertical mast lift', 'VM-10', 'VM-06', 'Woodlands', 'Available', 'JLG', 'Toucan 10E', '10 m working height', 'Good'],
    ] },
    { name: 'Read me', rows: [['Equipment instructions'], ['Update the availability column after returns.']] },
  ] },
  { id: 'sample-parts', name: 'Parts and Consumables – Stock Register', remark: 'Filters and replacement parts', tabs: [
    { name: 'Parts stock', rows: [
      ['Part name', 'Part number', 'Warehouse', 'Stock on hand', 'Category', 'Specification'],
      ['Hydraulic return filter', 'HF-42', 'Jurong', '12', 'Filters', '10 μm · spin-on'],
      ['Diesel fuel filter', 'FF-26', 'Tuas', '0', 'Filters', 'Water separator'],
      ['Engine oil filter', 'OF-33', 'Jurong', '18', 'Filters', 'Spin-on'],
      ['Air filter element', 'AF-19', 'Woodlands', '7', 'Filters', 'Primary element'],
      ['Hydraulic hose assembly', 'HS-12', 'Tuas', '10', 'Hydraulics', '½ in · 1.2 m'],
      ['Hydraulic quick coupler', 'QC-08', 'Tuas', '6', 'Hydraulics', '½ in · flat face'],
      ['Lift-chain master link', 'CL-11', 'Jurong', '14', 'Lift components', 'Leaf chain'],
      ['Fork carriage roller', 'CR-55', 'Woodlands', '4', 'Lift components', '55 mm'],
      ['Solid forklift tyre', 'TY-650', 'Jurong', '8', 'Tyres', '6.50–10'],
      ['Pallet truck load wheel', 'LW-82', 'Woodlands', '16', 'Wheels', '82 mm · polyurethane'],
      ['Amber beacon', 'EL-24B', 'Tuas', '9', 'Electrical', '24 V · LED'],
      ['Battery connector', 'BC-175', 'Jurong', '11', 'Electrical', '175 A'],
    ] },
  ] },
];

const EXTRA_SAMPLE: InventoryWorkbook = { id: 'sample-attachments', name: 'Forklift attachments', tabs: [{
  name: 'Attachments', rows: [
    ['Item name', 'Item code', 'Warehouse', 'Qty in stock'],
    ['Forklift fork extensions', 'FE-18', 'Tuas', '4'],
    ['Adjustable forklift jib', 'FJ-30', 'Jurong', '1'],
    ['Forklift side-shift carriage', 'SC-25', 'Tuas', '2'],
    ['Hydraulic fork positioner', 'FP-32', 'Jurong', '0'],
  ],
}] };

const FLEET_NOTES = [
  'Confirm mast clearance before delivery',
  'Includes charger and site induction',
  'Collection by appointment only',
  'Delivery available on a low-loader. Confirm access and unloading space with the depot.',
];

const FLEET_EXTRA_HEADERS = ['Power', 'Year', 'Meter hours', 'Last service', 'Next inspection', 'Day rate', 'Min. hire', 'Notes'];

function fleetExtraValues(name: string, tab: string, index: number) {
  return [
    name.includes('LPG') ? 'LPG' : name.includes('diesel') || tab === 'Generators' ? 'Diesel' : 'Electric',
    String(2020 + index % 7),
    (260 + index * 137).toLocaleString('en-SG'),
    `2026-11-${String(1 + index).padStart(2, '0')}`,
    `2027-02-${String(1 + index).padStart(2, '0')}`,
    `S$${(120 + 25 * index).toLocaleString('en-SG')}`,
    index % 3 === 0 ? '3 days' : '1 day',
    FLEET_NOTES[index % FLEET_NOTES.length],
  ];
}

function enrichFleetWorkbook(): InventoryWorkbook {
  let rowIndex = 0;
  return {
    id: 'sample-rental-fleet',
    name: SAMPLE_SHEETS[0].name,
    tabs: SAMPLE_SHEETS[0].tabs.map(tab => {
      if (tab.rows[0]?.[0] !== 'Equipment') return tab;
      return {
        name: tab.name,
        rows: tab.rows.map((row, idx) => idx === 0
          ? [...row, ...FLEET_EXTRA_HEADERS]
          : [...row, ...fleetExtraValues(row[0] ?? '', tab.name, rowIndex++)]),
      };
    }),
  };
}

const DEMO_PUBLIC_WORKBOOKS: Record<string, { workbook: InventoryWorkbook; remark?: string }> = {
  'sample-rental-fleet': { workbook: enrichFleetWorkbook(), remark: SAMPLE_SHEETS[0].remark },
  'sample-parts-stock': { workbook: { id: 'sample-parts-stock', name: SAMPLE_SHEETS[1].name, tabs: SAMPLE_SHEETS[1].tabs }, remark: SAMPLE_SHEETS[1].remark },
  [EXTRA_SAMPLE.id]: { workbook: EXTRA_SAMPLE },
};

const PRIMARY_DEMO_PUBLIC_IDS = ['sample-rental-fleet', 'sample-parts-stock'] as const;

function defaultPublicDemoLinks(connected: InventorySource[]) {
  const connectedIds = new Set(connected.map(source => source.id));
  const primary = PRIMARY_DEMO_PUBLIC_IDS.filter(id => !connectedIds.has(id));
  if (primary.length) return primary.map(sheetUrl).join('\n');
  return !connectedIds.has(EXTRA_SAMPLE.id) ? sheetUrl(EXTRA_SAMPLE.id) : '';
}

function sampleFleetRows(rows: InventoryRow[], count: number) {
  const sample = rows.map((row, index): InventoryRow => ({
    ...row,
    details: [
      ...row.details,
      ...FLEET_EXTRA_HEADERS.map((label, detailIndex): [string, string] => [label, fleetExtraValues(row.name, row.tab, index)[detailIndex]]),
    ],
  }));
  return Array.from({ length: count }, (_, index) => {
    const row = sample[index % sample.length];
    if (index < sample.length) return row;
    return { ...row, asset: `UNIT-${String(index + 1).padStart(6, '0')}` };
  });
}

type SheetAttempt = {
  key: string;
  id: string | null;
  status: 'Queued' | 'Reading' | 'Needs attention' | 'Choose a tab' | 'Not inventory' | 'Google access required';
  message?: string;
  workbook?: InventoryWorkbook;
  candidates?: string[];
};
type Pending = { snapshot: string; first: number; last: number };

type SheetDialog = { action: 'disconnect'; sourceId: string };
type SourceChanges = Partial<Pick<InventorySource, 'remark' | 'enabled' | 'autoSync'>>;

function sourceLabel(source: InventorySource) {
  return originalInventoryTitle(source.name, source.id) ||
    originalInventoryTitle(source.tabs[0] ?? '', source.id) || inventoryProviders[source.provider ?? 'google'].label;
}

function isCurrent(source: InventorySource, time: number) {
  return !source.blocked && (source.id.startsWith('sample-') || time - source.checked < 30 * MINUTE);
}

function activeAgent() {
  try {
    const id: unknown = JSON.parse(localStorage.getItem('antbuildz_agents') ?? '{}').activeId;
    return typeof id === 'string' && id ? id : null;
  } catch {
    return null;
  }
}

/** Mount at the transferred Inventory toolbar without changing the copied bundle. */
export function ConsoleLiveInventory() {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [agent, setAgent] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    if (!['/app', '/ai-agent-console'].includes(location.pathname)) return;
    const root = document.getElementById('root');
    if (!root) return;
    const preview = new URLSearchParams(location.search).get('inventoryPreview') === '1';
    if (preview) root.dataset.inventorySample = 'true';
    let host: HTMLDivElement | null = null;
    let frame = 0;
    const sync = () => {
      frame = 0;
      const toolbar = [...root.querySelectorAll<HTMLButtonElement>('.exact-ai-console main button')]
        .find(button => button.textContent?.trim() === 'Add Inventory')?.closest<HTMLElement>('.dashboard-panel-tight');
      if (toolbar && host?.nextElementSibling !== toolbar) {
        host?.remove();
        host = document.createElement('div');
        host.className = 'live-inventory-host';
        toolbar.parentNode?.insertBefore(host, toolbar);
      }
      if (!toolbar && host) {
        host.remove();
        host = null;
      }
      setHost(host);
      setAgent(activeAgent());
      setPreview(preview);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };
    const observer = new MutationObserver(schedule);
    observer.observe(root, { childList: true, subtree: true });
    window.addEventListener('storage', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('storage', schedule);
      host?.remove();
      if (preview) delete root.dataset.inventorySample;
    };
  }, []);

  return agent ? <LiveInventory key={`${agent}:${preview}`} agent={agent} host={host} preview={preview} /> : null;
}

function LiveInventory({ agent, host, preview }: { agent: string; host: HTMLElement | null; preview: boolean }) {
  const previewFleetSize = preview && new URLSearchParams(window.location.search).get('inventoryRows') === '100000'
    ? PREVIEW_ROW_COUNTS[1] : PREVIEW_ROW_COUNTS[0];
  const [sources, setSources] = useState<InventorySource[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);
  const guideId = useId();
  const [dialog, setDialog] = useState<'test' | 'connect' | 'public' | 'settings' | InventoryProvider | SheetDialog | null>(() => {
    const provider = new URLSearchParams(window.location.search).get('sourceProvider');
    return preview && (provider === 'google' || provider === 'onedrive' || provider === 'notion') ? provider : null;
  });
  const [authorisedProviders, setAuthorisedProviders] = useState<InventoryProvider[]>([]);
  const [issues, setIssues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string[]>([]);
  const [view, setView] = useState<{ id: string; page: number; draftPage?: string }>({ id: '', page: 0 });
  const tableRef = useRef<HTMLDivElement>(null);
  const pageInputId = useId();
  const pending = useRef(new Map<string, Pending>());
  const inFlight = useRef(new Set<string>());
  const current = useRef(sources);
  const [now, setNow] = useState(Date.now);
  const [returned, setReturned] = useState(false);
  const [links, setLinks] = useState('');
  const [attempts, setAttempts] = useState<SheetAttempt[]>([]);
  const [connecting, setConnecting] = useState(false);
  const connectingRef = useRef(false);
  const [selection, setSelection] = useState<SheetAttempt | null>(null);
  const [latestImport, setLatestImport] = useState<{ id: string; total: number; visible: number; phase: 'indexing' | 'populating' | 'done' } | null>(null);
  const importRunId = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      importRunId.current += 1;
    };
  }, []);


  const updateSources = (next: InventorySource[]) => {
    current.current = next;
    setSources(next);
  };

  useEffect(() => {
    if (preview) {
      updateSources(SAMPLE_SHEETS.map(workbook => {
        const inventory = extractInventory(workbook.tabs);
        const checked = Date.now();
        return {
          id: workbook.id, agent, name: workbook.name, remark: workbook.remark,
          rows: workbook.id === 'sample-fleet' ? sampleFleetRows(inventory.rows, previewFleetSize) : inventory.rows,
          tabs: inventory.recognised, checked, lastSynced: checked,
        };
      }));
      setLoaded(true);
      return;
    }
    let active = true;
    void readSources(agent).then(data => {
      if (active) updateSources(data);
    }).catch(() => {
      if (active) setNotice('Browser storage is unavailable. Enable site storage to keep connected sheets.');
    }).finally(() => {
      if (active) setLoaded(true);
    });
    return () => { active = false; };
  }, [agent, preview, previewFleetSize]);

  useEffect(() => {
    const workspace = host?.parentElement;
    if (!workspace) return;
    workspace.dataset.sheetInventory = 'true';
    return () => { delete workspace.dataset.sheetInventory; };
  }, [host]);

  function simulateReturn() {
    const fleet = current.current.find(source => source.id === 'sample-fleet');
    if (!fleet || fleet.autoSync === false) return;
    const checked = Date.now();
    updateSources(current.current.map(source => source.id === 'sample-fleet' ? {
      ...source,
      checked,
      lastSynced: checked,
      rows: source.rows.map(row => row.asset === 'FLT-03' ? {
        ...row, status: 'Available', details: row.details.map(([label, value]) => [label, label === 'Status' ? 'Available' : value]),
      } : row),
    } : source));
    setReturned(true);
  }

  async function refresh(source: InventorySource, force: boolean) {
    if (source.id.startsWith('sample-') || inFlight.current.has(source.id) || (!force && source.autoSync === false)) return;
    inFlight.current.add(source.id);
    setBusy(ids => [...ids, source.id]);
    try {
      const workbook = await loadGoogleWorkbook(source.id);
      const result = extractInventory(workbook.tabs, source.selectedTab);
      if (!result.recognised.length || source.tabs.some(tab =>
        result.candidates.includes(tab) && !result.recognised.includes(tab))) {
        throw new Error('The inventory columns or tab changed. Check the Google Sheet.');
      }
      const checked = Date.now();
      const previous = pending.current.get(source.id);
      const snapshot = JSON.stringify([result.recognised, result.rows]);
      const existingSnapshot = JSON.stringify([source.tabs, source.rows]);
      const wait = pendingInventoryChange(snapshot, existingSnapshot, previous, checked, force || !!source.blocked);
      if (wait) pending.current.set(source.id, wait);
      else pending.current.delete(source.id);
      if (!current.current.includes(source)) return;
      const name = workbook.name || source.name;
      const synced = !wait && (force || source.blocked || snapshot !== existingSnapshot || name !== source.name);
      const next = { ...source, name, checked, blocked: false,
        lastSynced: synced ? checked : source.lastSynced ?? source.checked,
        rows: wait ? source.rows : result.rows, tabs: wait ? source.tabs : result.recognised };
      if (!preview) await saveSource(next);
      updateSources(current.current.map(item => item.id === source.id ? next : item));
      setIssues(all => ({ ...all, [source.id]: '' }));
    } catch (error) {
      if (!current.current.includes(source)) return;
      if (error && typeof error === 'object' && 'accessLost' in error && error.accessLost) {
        const next = { ...source, rows: [], blocked: true, lastSynced: source.lastSynced ?? source.checked };
        updateSources(current.current.map(item => item.id === source.id ? next : item));
        pending.current.delete(source.id);
        try { if (!preview) await saveSource(next); }
        catch { setNotice('Could not save the latest connection state in this browser.'); }
      }
      setIssues(all => ({ ...all, [source.id]: error instanceof Error ? error.message : 'Could not check the sheet.' }));
    } finally {
      inFlight.current.delete(source.id);
      setBusy(ids => ids.filter(id => id !== source.id));
    }
  }

  useEffect(() => {
    // Conversation tests read the local inventory snapshot.
    const tick = () => {
      setNow(Date.now());
      current.current.filter(source => !source.blocked).forEach(source => { void refresh(source, false); });
    };
    const timer = window.setInterval(tick, MINUTE);
    return () => window.clearInterval(timer);
    // The timer reads the current sources ref so its cadence survives individual refreshes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startStagedReveal(sourceId: string, total: number) {
    const runId = ++importRunId.current;
    setLatestImport({ id: sourceId, total, visible: 0, phase: 'indexing' });
    void (async () => {
      await new Promise(resolve => window.setTimeout(resolve, INDEXING_DELAY));
      if (!mountedRef.current || importRunId.current !== runId) return;
      const steps = Math.min(total, PAGE_SIZE);
      const interval = Math.max(DEMO_REVEAL_MIN_INTERVAL, Math.min(DEMO_REVEAL_MAX_INTERVAL, Math.floor(DEMO_REVEAL_BUDGET / steps)));
      for (let shown = 1; shown <= steps; shown++) {
        if (!mountedRef.current || importRunId.current !== runId) return;
        const visible = shown === steps ? total : shown;
        setLatestImport({ id: sourceId, total, visible, phase: shown === steps ? 'done' : 'populating' });
        if (shown < steps) await new Promise(resolve => window.setTimeout(resolve, interval));
      }
      await new Promise(resolve => window.setTimeout(resolve, IMPORT_DONE_HOLD));
      if (!mountedRef.current || importRunId.current !== runId) return;
      setLatestImport(value => value?.id === sourceId ? null : value);
    })();
  }

  async function connect(
    workbook: InventoryWorkbook,
    inventory: ReturnType<typeof extractInventory>,
    selectedTab?: string,
    closeOnConnect = false,
    selectSource = true,
    remark?: string,
  ) {
    if (!inventory.rows.length) throw new Error('No equipment rows were found in this source.');
    if (current.current.some(source => source.id === workbook.id)) return;
    const checked = Date.now();
    const source: InventorySource = {
      agent, id: workbook.id, name: originalInventoryTitle(workbook.name, workbook.id), remark, provider: workbook.provider, selectedTab,
      tabs: inventory.recognised, rows: inventory.rows, checked, lastSynced: checked,
    };
    if (!preview) await saveSource(source);
    const total = source.rows.length;
    const staged = selectSource && total > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    updateSources([...current.current, source]);
    setAttempts(previous => previous.filter(attempt => attempt.key !== source.id));
    if (selectSource) setView({ id: source.id, page: 0 });
    if (closeOnConnect) setDialog(value => value === 'public' ? null : value);
    if (staged) startStagedReveal(source.id, total);
  }

  function updateAttempt(key: string, change: Partial<SheetAttempt>) {
    setAttempts(previous => previous.map(attempt => attempt.key === key ? { ...attempt, ...change } : attempt));
  }

  async function readAttempt(attempt: SheetAttempt, closeOnConnect = false, selectSource = true) {
    if (!attempt.id) {
      updateAttempt(attempt.key, { status: 'Needs attention', message: 'Paste the link from a Google Sheet’s address bar.' });
      return false;
    }
    updateAttempt(attempt.key, { status: 'Reading', message: undefined });
    try {
      const demo = DEMO_PUBLIC_WORKBOOKS[attempt.id];
      const workbook = demo ? demo.workbook : { id: attempt.id, ...await loadGoogleWorkbook(attempt.id) };
      const result = inspectInventorySource(workbook.tabs);
      if (result.kind === 'rejected') {
        updateAttempt(attempt.key, { status: 'Not inventory', message: result.message });
        return false;
      }
      if (result.kind === 'review') {
        updateAttempt(attempt.key, {
          status: 'Choose a tab', workbook, candidates: result.candidates,
          message: 'We found a possible inventory table. Choose the tab your agent should use.',
        });
        return false;
      }
      await connect(workbook, result.inventory, undefined, closeOnConnect, selectSource, demo?.remark);
      return true;
    } catch (error) {
      const accessRequired = error && typeof error === 'object' && 'accessLost' in error && error.accessLost;
      updateAttempt(attempt.key, {
        status: accessRequired ? 'Google access required' : 'Needs attention',
        message: error instanceof Error ? error.message : 'Could not connect this sheet.',
      });
      return false;
    }
  }

  async function withConnectionProgress(work: () => Promise<void>) {
    if (connectingRef.current) return;
    connectingRef.current = true;
    setConnecting(true);
    try { await work(); }
    finally {
      connectingRef.current = false;
      setConnecting(false);
    }
  }

  function openPublicDialog() {
    setNotice('');
    setAttempts([]);
    setLinks(defaultPublicDemoLinks(current.current));
    setDialog('public');
  }

  async function connectLinks(input: string) {
    if (connectingRef.current || !loaded) return;
    const existing = new Set([...current.current.map(source => source.id), ...attempts.map(attempt => attempt.key)]);
    const batch = input.trim().split(/\s+/).flatMap((url): SheetAttempt[] => {
      if (!url) return [];
      const id = googleSheetId(url);
      const key = id ?? url;
      if (existing.has(key)) return [];
      existing.add(key);
      return [{ key, id, status: 'Queued' }];
    });
    setLinks('');
    if (!batch.length) {
      setNotice('These links have already been added.');
      return;
    }
    setNotice('');
    await withConnectionProgress(async () => {
      setAttempts(previous => [...previous, ...batch]);
      let complete = attempts.length === 0;
      let selectedNew = false;
      for (const attempt of batch) {
        const connected = await readAttempt(attempt, complete && batch.length === 1, !selectedNew);
        if (connected) selectedNew = true;
        else complete = false;
      }
      if (complete && batch.length > 1) setDialog(value => value === 'public' ? null : value);
    });
  }

  async function updateSourceSettings(id: string, changes: SourceChanges) {
    const source = current.current.find(item => item.id === id);
    if (!source || inFlight.current.has(id)) throw new Error('Wait for the current sheet update to finish.');
    const next = { ...source, ...changes };
    inFlight.current.add(id);
    setBusy(ids => [...ids, id]);
    try {
      if (!preview) await saveSource(next);
      if (changes.autoSync === false) pending.current.delete(id);
      updateSources(current.current.map(item => item.id === id ? next : item));
    } finally {
      inFlight.current.delete(id);
      setBusy(ids => ids.filter(item => item !== id));
    }
  }

  async function changeSetting(source: InventorySource, key: 'enabled' | 'autoSync', value: boolean) {
    try {
      await updateSourceSettings(source.id, { [key]: value });
    } catch {
      setNotice('Could not save this sheet’s settings. Try again.');
    }
  }

  async function disconnect(source: InventorySource) {
    if (inFlight.current.has(source.id)) {
      setNotice('A check is in progress. Try disconnecting again in a moment.');
      setDialog(null);
      return;
    }
    try {
      inFlight.current.add(source.id);
      setBusy(ids => [...ids, source.id]);
      if (!preview) await saveSource(source, true);
      const remaining = current.current.filter(item => item.id !== source.id);
      if (latestImport?.id === source.id) {
        importRunId.current += 1;
        setLatestImport(null);
      }
      updateSources(remaining);
      pending.current.delete(source.id);
      setView(value => value.id === source.id ? { id: remaining[0]?.id ?? '', page: 0 } : value);
      setDialog(null);
      setNotice(`${sourceLabel(source)} disconnected.`);
    } catch {
      setNotice('Could not disconnect this sheet. Try again.');
      setDialog(null);
    } finally {
      inFlight.current.delete(source.id);
      setBusy(ids => ids.filter(id => id !== source.id));
    }
  }

  const conflicts = useMemo(() => conflictingUnits(sources
    .filter(source => source.enabled !== false && isCurrent(source, now)).flatMap(source => source.rows)), [sources, now]);
  const selected = sources.find(source => source.id === view.id) ?? sources[0];
  const listings = selected?.rows;
  const displayDetails = useMemo(() => {
    const detailLabels = new Set<string>();
    for (const row of listings ?? []) {
      for (const [label] of row.details) detailLabels.add(label.toLowerCase());
    }
    return DETAIL_COLUMNS.filter(([, labels]) => labels.some(label => detailLabels.has(label)));
  }, [listings]);

  if (!host) return null;
  const activeImport = latestImport && selected?.id === latestImport.id ? latestImport : null;
  const importing = !!(activeImport && activeImport.phase !== 'done');
  const count = importing && activeImport ? activeImport.visible : listings?.length ?? 0;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const page = Math.min(view.page, pages - 1);
  const firstRow = page * PAGE_SIZE;
  const endRow = Math.min(firstRow + PAGE_SIZE, count);
  const pageRows = listings?.slice(firstRow, endRow) ?? [];
  const columnWidths = [...BASE_COLUMN_WIDTHS, ...displayDetails.map(([, , width]) => width)];

  function goToPage(next: number) {
    if (!selected || !Number.isInteger(next) || next < 0 || next >= pages) return;
    setView({ id: selected.id, page: next });
    if (tableRef.current) tableRef.current.scrollTop = 0;
  }
  const selectedBusy = !!selected && busy.includes(selected.id);
  const selectedName = selected ? sourceLabel(selected) : '';
  const dialogSource = dialog && typeof dialog === 'object'
    ? sources.find(source => source.id === dialog.sourceId)
    : undefined;
  const selectedWorkbook = selection?.workbook;
  const providerDialog = dialog === 'google' || dialog === 'onedrive' || dialog === 'notion' ? dialog : null;
  const demoPublicLinks = defaultPublicDemoLinks(sources);

  return createPortal(
    <section className="live-inventory" aria-label="Live inventory">
      <header className="live-inventory-heading live-inventory-page-heading">
        <h2>Live inventory</h2>
        <button type="button" className="live-inventory-help-action" aria-expanded={guideOpen}
          aria-controls={guideId} onClick={() => setGuideOpen(open => !open)}>How it works</button>
        <p>Connect your product or stock list so your agent can answer questions about availability.</p>
      </header>
      <p id={guideId} className="live-inventory-guide" hidden={!guideOpen}>
        Turn on <strong>Use in agent</strong> for your product list and <strong>Auto-sync</strong> to pick up stock changes while the Console is open.
      </p>
      {!loaded && <p className="live-inventory-notice" role="status">Loading inventory…</p>}
      {loaded && !selected && <div className="live-inventory-panel live-inventory-empty">
        <button type="button" className="live-inventory-primary live-inventory-empty-action" disabled={connecting} onClick={() => setDialog('connect')}>
          <span aria-hidden="true">+</span>Connect inventory
        </button>
        <ul className="live-inventory-empty-providers" aria-label="Inventory providers">
          <li><InventoryProviderLabel provider="google" /></li>
          <li><InventoryProviderLabel provider="onedrive" /></li>
          <li><InventoryProviderLabel provider="notion" /></li>
        </ul>
      </div>}
      {notice && dialog !== 'public' && <p role="status" className="live-inventory-notice">{notice}</p>}
      {selected && <>
        <section className="live-inventory-panel live-inventory-connectors" aria-labelledby="live-inventory-connectors-title">
          <header className="live-inventory-connectors-heading">
            <h3 id="live-inventory-connectors-title">Sheet connectors</h3>
            <button type="button" className="live-inventory-primary live-inventory-connect-icon"
              aria-label="Connect sheet" title="Connect sheet" disabled={connecting} onClick={() => setDialog('connect')}>
              <span aria-hidden="true" />
            </button>
          </header>
          <fieldset className="live-inventory-connector-picker">
            <legend className="sr-only">Choose the inventory sheet to display</legend>
            <div className="live-inventory-connector-scroll" role="region" aria-label="Connected sheet columns" tabIndex={0}>
              <div className="live-inventory-connector-row live-inventory-connector-columns" aria-hidden="true">
                <span className="live-inventory-connector-first">
                  <span className="live-inventory-connector-index">#</span>
                  <span>File name</span>
                </span>
                <span>Remark</span>
                <span>Last synced</span>
                <span className="live-inventory-connector-centred">Use in agent</span>
                <span className="live-inventory-connector-centred">Auto-sync</span>
                <span className="live-inventory-connector-end" />
              </div>
              <ul className="live-inventory-connector-list" role="list">
                {sources.map((source, index) => {
                  const isSelected = source.id === selected.id;
                  const isBusy = busy.includes(source.id);
                  const lastSync = new Date(source.lastSynced ?? source.checked);
                  const formattedSync = lastSync.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
                  const provider = source.provider ?? 'google';
                  const name = sourceLabel(source);
                  const issue = issues[source.id];
                  const isIndexing = latestImport?.id === source.id && latestImport.phase !== 'done';
                  const syncStatus = isIndexing ? (latestImport?.phase === 'indexing' ? 'Indexing…' : 'Populating…')
                    : isBusy ? 'Checking…'
                    : source.blocked ? 'Access unavailable'
                    : !isCurrent(source, now) ? 'Out of date'
                    : issue ? 'Check failed'
                    : pending.current.has(source.id) ? 'Update pending' : '';

                  return <li className="live-inventory-connector-row" key={source.id} data-selected={isSelected}>
                    <div className="live-inventory-connector-first">
                      <span className="live-inventory-connector-index" aria-hidden="true">{index + 1}</span>
                      <label className="live-inventory-connector-name">
                        <input type="radio" name="live-inventory-sheet" value={source.id} checked={isSelected}
                          onChange={() => { setView({ id: source.id, page: 0 }); setNotice(''); }} />
                        <InventoryProviderIcon provider={provider} size={14} />
                        <span className="live-inventory-connector-text" title={name}>{name}</span>
                      </label>
                    </div>
                    <InventoryRemark name={name} remark={source.remark}
                      save={remark => updateSourceSettings(source.id, { remark })} />
                    <div className="live-inventory-connector-text live-inventory-sheet-meta"
                      title={syncStatus ? `${formattedSync} · ${issue || syncStatus}` : undefined}>
                      <span className="sr-only">Last synced </span>
                      <time dateTime={lastSync.toISOString()}>{formattedSync}</time>
                      {syncStatus && <span className={issue || source.blocked || !isCurrent(source, now) ? 'live-inventory-warning' : undefined}>
                        {' · '}{syncStatus}
                      </span>}
                    </div>
                    <label className="live-inventory-connector-switch">
                      <input type="checkbox" role="switch" aria-label={`Use in agent for ${name}`}
                        checked={source.enabled !== false} disabled={isBusy}
                        onChange={event => void changeSetting(source, 'enabled', event.target.checked)} />
                    </label>
                    <label className="live-inventory-connector-switch" title="Checks for changes while the Console is open.">
                      <input type="checkbox" role="switch" aria-label={`Auto-sync for ${name}`}
                        checked={source.autoSync !== false} disabled={isBusy}
                        onChange={event => void changeSetting(source, 'autoSync', event.target.checked)} />
                    </label>
                    <div className="live-inventory-connector-end">
                      <button type="button" className="live-inventory-disconnect-action" aria-label={`Disconnect ${name}`} title="Disconnect sheet"
                        disabled={isBusy || (isSelected && importing)}
                        onClick={() => setDialog({ action: 'disconnect', sourceId: source.id })}>
                        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                          strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18M9 6V4h6v2m4 0-1 14H6L5 6m5 4v6m4-6v6" />
                        </svg>
                      </button>
                    </div>
                  </li>;
                })}
              </ul>
            </div>
          </fieldset>
        </section>
        <section className="live-inventory-panel live-inventory-results" aria-labelledby="live-inventory-results-title">
          <header className="live-inventory-results-heading">
            <h3 id="live-inventory-results-title">{selectedName}</h3>
            <div className="live-inventory-results-meta">
              <span>{columnWidths.length - 1} columns</span>
              <button type="button" className="live-inventory-settings-action" aria-label="Sheet actions"
                onClick={() => setDialog('settings')}>Actions</button>
            </div>
          </header>
          {activeImport && <div className="live-inventory-import-progress" data-phase={activeImport.phase} role="status">
            <span className="live-inventory-import-dot" aria-hidden="true" />
            <span className="live-inventory-import-label">
              {activeImport.phase === 'indexing'
                ? 'Reading sheet & indexing columns…'
                : activeImport.phase === 'populating'
                  ? 'Populating inventory…'
                  : `Indexed ${activeImport.total.toLocaleString()} ${activeImport.total === 1 ? 'row' : 'rows'}`}
            </span>
            <progress aria-label="Rows indexed" value={activeImport.visible} max={activeImport.total} />
            <span className="live-inventory-import-count">{activeImport.visible.toLocaleString()} of {activeImport.total.toLocaleString()}</span>
          </div>}
          {activeImport?.phase === 'indexing' ? <div className="live-inventory-indexing-skeleton" aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => <div key={index} className="live-inventory-skeleton-row">
              <span className="live-inventory-skeleton-cell" style={{ width: '28%' }} />
              <span className="live-inventory-skeleton-cell" style={{ width: '14%' }} />
              <span className="live-inventory-skeleton-cell" style={{ width: '12%' }} />
              <span className="live-inventory-skeleton-cell" style={{ width: '18%' }} />
              <span className="live-inventory-skeleton-cell" style={{ width: '16%' }} />
            </div>)}
          </div> : count > 0 ? <>
            <InventoryGrid key={selected.id} tableRef={tableRef} name={selectedName}>
              <table style={{ minWidth: columnWidths.reduce((total, width) => total + width, 0) }}>
                <caption className="sr-only">{selectedName}, read-only listings</caption>
                <colgroup>
                  {columnWidths.map((width, index) => <col key={index} style={{ width }} />)}
                </colgroup>
                <thead><tr>
                  <th scope="col" className="live-inventory-row-index"><span aria-hidden="true">#</span><span className="sr-only">Row</span></th>
                  <th scope="col">Item</th>
                  <th scope="col">Availability</th>
                  <th scope="col">Depot</th>
                  <th scope="col">SKU / unit ID</th>
                  <th scope="col">Category</th>
                  {displayDetails.map(([label, , , numeric]) => <th key={label} scope="col" className={numeric ? 'live-inventory-quantity' : undefined}>{label}</th>)}
                </tr></thead>
                <tbody>
                  {pageRows.map((row, index) => {
                    const status = !isCurrent(selected, now) ? 'Needs a check'
                      : selected.enabled !== false && hasInventoryConflict(row, conflicts) ? 'Conflicting status' : row.status;
                    const identifier = [row.sku, row.asset].filter(Boolean).join(' / ');
                    const category = inventoryCategory(row);
                    return <tr key={firstRow + index} data-new-listing={importing || undefined}>
                      <td className="live-inventory-row-index">{(firstRow + index + 1).toLocaleString()}</td>
                      <th scope="row" className="live-inventory-item" title={row.name}>{row.name}</th>
                      <td>{status}</td>
                      <td title={row.depot || undefined}>{row.depot || '—'}</td>
                      <td className="live-inventory-identifier" title={identifier || undefined}>{identifier || '—'}</td>
                      <td title={category}>{category}</td>
                      {displayDetails.map(([label, aliases, , numeric]) => {
                        const value = row.details.find(([heading]) => aliases.some(alias => alias === heading.toLowerCase()))?.[1];
                        return <td key={label} title={value} className={numeric ? 'live-inventory-quantity' : undefined}>{value || '—'}</td>;
                      })}
                    </tr>;
                  })}
                </tbody>
              </table>
            </InventoryGrid>
            <footer className="live-inventory-pagination">
              <span aria-live="polite">{(firstRow + 1).toLocaleString()}–{endRow.toLocaleString()} of {count.toLocaleString()} {count === 1 ? 'row' : 'rows'}</span>
              {pages > 1 && <nav className="live-inventory-page-controls" aria-label="Inventory pages">
                <button type="button" disabled={page === 0} onClick={() => goToPage(page - 1)}>Previous</button>
                <button type="button" disabled={page >= pages - 1} onClick={() => goToPage(page + 1)}>Next</button>
                <form className="live-inventory-page-jump" onSubmit={event => {
                  event.preventDefault();
                  goToPage(Number(view.draftPage ?? page + 1) - 1);
                }}>
                  <label htmlFor={pageInputId}>Page</label>
                  <input id={pageInputId} type="number" inputMode="numeric" required min={1} max={pages}
                    aria-describedby={`${pageInputId}-total`} value={view.draftPage ?? String(page + 1)}
                    onChange={event => setView({ id: selected.id, page, draftPage: event.target.value })} />
                  <span id={`${pageInputId}-total`}>of {pages.toLocaleString()}</span>
                  <button type="submit">Go</button>
                </form>
              </nav>}
            </footer>
          </> : !importing && <p className="live-inventory-notice">{selected.blocked ? 'Restore sheet access and sync again to see the listings.' : 'No inventory rows in this sheet.'}</p>}
        </section>
      </>}
      {dialog === 'connect' && <InventoryDialog title="Connect inventory" close={() => setDialog(null)}>
        <p className="live-inventory-connect-intro">Choose where you keep your product or stock list.</p>
        <InventoryProviderChoices onSelect={setDialog} />
        <div className="live-inventory-connect-links">
          <button type="button" className="live-inventory-text-action" onClick={openPublicDialog}>Use a public Google Sheets link</button>
          <a href={INVENTORY_TEMPLATE_URL} download>Inventory template</a>
        </div>
      </InventoryDialog>}
      {dialog === 'public' && <InventoryDialog title="Connect a public Google Sheet" close={() => setDialog(null)}>
        <form onSubmit={(event: FormEvent) => {
          event.preventDefault();
          void connectLinks(links);
        }}>
          <div className="live-inventory-link-entry">
            <label htmlFor="inventory-sheet-links">Google Sheets links</label>
            <textarea id="inventory-sheet-links" rows={Math.min(4, Math.max(2, links.split('\n').length))}
              placeholder="Paste a Google Sheets link"
              aria-describedby="inventory-sheet-link-help" spellCheck={false} autoCapitalize="none" value={links}
              onChange={event => setLinks(event.target.value)}
              onPaste={event => {
                const field = event.currentTarget;
                const allSelected = field.selectionStart === 0 && field.selectionEnd === field.value.length;
                if (connectingRef.current || !loaded || (field.value.trim() && !allSelected)) return;
                const pasted = event.clipboardData.getData('text').trim();
                if (!pasted || !pasted.split(/\s+/).every(link => googleSheetId(link))) return;
                event.preventDefault();
                void connectLinks(pasted);
              }} />
            <p id="inventory-sheet-link-help">Use public Viewer links, one per line.</p>
          </div>
          <div className="live-inventory-link-footer">
            <div className="live-inventory-actions">
              <button type="button" className="live-inventory-text-action" onClick={() => setDialog('connect')}>Back</button>
              {demoPublicLinks && links.trim() !== demoPublicLinks &&
                <button type="button" className="live-inventory-text-action" disabled={connecting || !loaded}
                  onClick={() => setLinks(demoPublicLinks)}>Use example links</button>}
            </div>
            <button type="submit" className="live-inventory-primary" disabled={!loaded || connecting || !links.trim()}>
              {connecting ? 'Connecting…' : 'Connect sheets'}
            </button>
          </div>
        </form>
        {notice && <p role="status" className="live-inventory-notice">{notice}</p>}
        {attempts.length > 0 && <ul className="live-inventory-link-list" aria-label="Connection attempts" aria-live="polite">
          {attempts.map(attempt => <li key={attempt.key} className="live-inventory-link-attempt">
            <div className="live-inventory-link-label">
              <strong>{(attempt.workbook && originalInventoryTitle(attempt.workbook.name, attempt.workbook.id)) || 'Google Sheet link'}</strong>
              {attempt.message && <small>{attempt.message}</small>}
            </div>
            <div className="live-inventory-actions">
              {attempt.status === 'Choose a tab'
                ? <button type="button" disabled={connecting} onClick={() => setSelection(attempt)}>Choose a tab</button>
                : <span className="live-inventory-link-state" data-state={['Needs attention', 'Not inventory', 'Google access required'].includes(attempt.status) ? 'attention' : 'working'}>{attempt.status}</span>}
              {['Needs attention', 'Not inventory', 'Google access required'].includes(attempt.status) && <>
                {attempt.status === 'Not inventory' && <a href={INVENTORY_TEMPLATE_URL} download>Download template</a>}
                {attempt.status === 'Google access required' &&
                  <button type="button" disabled={connecting} onClick={() => setDialog('google')}>Connect Google account</button>}
                {attempt.id && <button type="button" disabled={connecting} onClick={() => void withConnectionProgress(async () => {
                  await readAttempt(attempt, attempts.length === 1);
                })}>Retry</button>}
                <button type="button" onClick={() => setAttempts(previous => previous.filter(item => item.key !== attempt.key))}>Dismiss</button>
              </>}
            </div>
          </li>)}
        </ul>}
      </InventoryDialog>}
      {providerDialog && <InventoryDialog title={authorisedProviders.includes(providerDialog)
        ? `Connect a ${inventoryProviders[providerDialog].resource}` : `Connect your ${inventoryProviders[providerDialog].account} account`}
        close={() => setDialog(null)}>
        <InventorySourcePicker key={providerDialog} provider={providerDialog}
          authorised={authorisedProviders.includes(providerDialog)}
          onAuthorise={() => setAuthorisedProviders(previous => [...previous, providerDialog])}
          connectedIds={sources.map(source => source.id)}
          onPublicLink={link => { setAttempts([]); setLinks(''); setDialog('public'); void connectLinks(link); }}
          onConnect={(workbook, review) => {
            setDialog(null);
            void withConnectionProgress(() => connect(workbook, review.inventory));
          }} />
        <div className="live-inventory-connect-links">
          <button type="button" className="live-inventory-text-action" onClick={() => setDialog('connect')}>Back to providers</button>
          {providerDialog === 'google' && <button type="button" className="live-inventory-text-action"
            onClick={openPublicDialog}>Use a public link</button>}
        </div>
      </InventoryDialog>}
      {selection && selectedWorkbook && <ChooseInventoryTab attempt={selection} close={() => setSelection(null)} connect={tab => withConnectionProgress(async () => {
        const review = inspectInventorySource(selectedWorkbook.tabs, tab);
        if (review.kind !== 'ready') throw new Error('This tab has no equipment rows.');
        await connect(selectedWorkbook, review.inventory, tab);
        setSelection(null);
        if (attempts.length === 1) setDialog(null);
      })} />}
      {dialog === 'settings' && selected && <InventoryDialog title="Sheet actions" close={() => setDialog(null)}>
        <p className="live-inventory-settings-name">{selectedName}</p>
        {issues[selected.id] && <p role="status" className="live-inventory-warning">{issues[selected.id]}</p>}
        <div className="live-inventory-actions live-inventory-settings-links">
          {!selected.id.startsWith('sample-') && <>
            <button type="button" disabled={selectedBusy || importing} onClick={() => { setDialog(null); void refresh(selected, true); }}>Sync now</button>
            <a href={sheetUrl(selected.id)} target="_blank" rel="noopener noreferrer">Open in Google Sheets</a>
          </>}
          <button type="button" onClick={() => setDialog('test')}>Test inventory</button>
        </div>
        {preview && selected.id === 'sample-fleet' && <div className="live-inventory-sample-sizes">
          <p>Sample size</p>
          {PREVIEW_ROW_COUNTS.map(size => <a key={size} href={`${PREVIEW_URL}&inventoryRows=${size}`}
            aria-current={size === previewFleetSize ? 'page' : undefined}>{size.toLocaleString()} rows</a>)}
        </div>}
      </InventoryDialog>}
      {dialog === 'test' && <TestInventory close={() => setDialog(null)} simulateReturn={preview && sources.some(source => source.id === 'sample-fleet' && source.autoSync !== false && source.enabled !== false) ? simulateReturn : undefined} returned={returned} answer={question => {
        const time = Date.now();
        const rows = current.current.filter(source => source.enabled !== false && isCurrent(source, time)).flatMap(source => {
          const name = sourceLabel(source);
          return source.rows.map(row => ({ ...row, source: name }));
        });
        return rows.length ? answerInventory(question, rows) : 'I don’t have current inventory to confirm availability. I can ask the team to check.';
      }} />}
      {dialogSource && <InventoryDialog title="Disconnect sheet" close={() => setDialog(null)}>
          <p>This agent will stop using equipment from {sourceLabel(dialogSource)}.</p>
          <div className="live-inventory-actions">
            <button type="button" onClick={() => setDialog(null)}>Cancel</button>
            <button type="button" data-console-button="danger" disabled={busy.includes(dialogSource.id)}
              onClick={() => void disconnect(dialogSource)}>Disconnect</button>
          </div>
        </InventoryDialog>}
    </section>, host);
}

function InventoryDialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const modal = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => { modal.current?.showModal(); }, []);
  return <dialog ref={modal} className="live-inventory-dialog" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); close(); }}>
    <div className="live-inventory-heading">
      <h2 id={titleId}>{title}</h2>
      <button type="button" aria-label="Close dialog" onClick={close}>×</button>
    </div>
    {children}
  </dialog>;
}

function InventoryGrid({ tableRef, name, children }: { tableRef: RefObject<HTMLDivElement | null>; name: string; children: ReactNode }) {
  const [maxScroll, setMaxScroll] = useState(0);
  const [position, setPosition] = useState(0);
  useEffect(() => {
    const grid = tableRef.current;
    const table = grid?.querySelector('table');
    if (!grid || !table) return;
    const update = () => {
      setMaxScroll(Math.max(0, grid.scrollWidth - grid.clientWidth));
      setPosition(Math.round(grid.scrollLeft));
    };
    const resize = new ResizeObserver(update);
    resize.observe(grid);
    resize.observe(table);
    return () => resize.disconnect();
  }, [tableRef]);

  return <>
    <div ref={tableRef} className="live-inventory-table" role="region" aria-label={`${name} inventory table`} tabIndex={0}
      onScroll={event => setPosition(Math.round(event.currentTarget.scrollLeft))}>
      {children}
    </div>
    {maxScroll > 0 && <div className="live-inventory-scroll-control">
      <input type="range" min={0} max={maxScroll} value={Math.min(position, maxScroll)} aria-label="Scroll inventory columns"
        aria-valuetext={`${Math.min(100, Math.round(position / maxScroll * 100))}% across columns`}
        onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          tableRef.current?.scrollBy({ left: event.key === 'ArrowLeft' ? -80 : 80 });
        }}
        onChange={event => {
          const next = event.currentTarget.valueAsNumber;
          if (tableRef.current) tableRef.current.scrollLeft = next;
          setPosition(next);
        }} />
    </div>}
  </>;
}

function InventoryRemark({ name, remark, save }: { name: string; remark?: string; save: (remark?: string) => Promise<void> }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const pending = useRef(false);
  const field = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const fieldId = useId();
  const editing = draft !== null;

  useEffect(() => {
    if (editing) {
      field.current?.focus({ preventScroll: true });
      field.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      trigger.current?.focus({ preventScroll: true });
    }
  }, [editing]);

  function close(focusTrigger: boolean) {
    restoreFocus.current = focusTrigger;
    setDraft(null);
    setFailed(false);
  }

  async function commit(focusTrigger: boolean) {
    if (draft === null || pending.current) return;
    const value = draft.trim() || undefined;
    if (value === remark) {
      close(focusTrigger);
      return;
    }
    pending.current = true;
    setSaving(true);
    setFailed(false);
    try {
      await save(value);
      close(focusTrigger && document.activeElement === field.current);
    } catch {
      setFailed(true);
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return <div className="live-inventory-connector-remark">
    {editing ? <>
      <input id={fieldId} ref={field} className="live-inventory-remark-input" value={draft} maxLength={240}
        aria-label={`Remark for ${name}`} aria-describedby={failed ? `${fieldId}-error` : undefined}
        placeholder="Add a remark" enterKeyHint="done" readOnly={saving}
        onChange={event => setDraft(event.target.value)}
        onBlur={() => void commit(false)}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Enter') {
            event.preventDefault();
            void commit(true);
          } else if (event.key === 'Escape' && !pending.current) {
            event.preventDefault();
            close(true);
          }
        }} />
      {failed && <span id={`${fieldId}-error`} className="live-inventory-warning" role="alert">Could not save. Try again.</span>}
    </> : <button ref={trigger} type="button" className="live-inventory-remark-action" aria-label={remark
      ? `Edit remark for ${name}: ${remark}` : `Add remark for ${name}`}
      title={remark || 'Add a remark'} onClick={() => setDraft(remark ?? '')}>
      <span className="live-inventory-connector-text">{remark || 'Add remark'}</span>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="m15 5 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20Z" />
      </svg>
    </button>}
  </div>;
}

function ChooseInventoryTab({ attempt, close, connect }: {
  attempt: SheetAttempt; close: () => void; connect: (tab: string) => Promise<void>;
}) {
  const [tab, setTab] = useState('');
  const [saving, setSaving] = useState(false);
  const [issue, setIssue] = useState('');
  return <InventoryDialog title="Choose an inventory tab" close={close}>
    <p>Select the tab that contains equipment rows in {(attempt.workbook && originalInventoryTitle(attempt.workbook.name, attempt.workbook.id)) || 'this Google Sheet'}.</p>
    <form onSubmit={async event => {
      event.preventDefault();
      setSaving(true);
      setIssue('');
      try { await connect(tab); }
      catch (error) { setIssue(error instanceof Error ? error.message : 'Could not connect this tab.'); }
      finally { setSaving(false); }
    }}>
      <div>
        <label htmlFor="live-inventory-source-tab">Inventory tab</label>
        <select id="live-inventory-source-tab" value={tab} required onChange={event => setTab(event.target.value)}>
          <option value="">Choose a tab</option>
          {attempt.candidates?.map(name => <option key={name}>{name}</option>)}
        </select>
      </div>
      {issue && <p role="alert" className="live-inventory-warning">{issue}</p>}
      <button type="submit" className="live-inventory-primary" disabled={saving || !tab}>Connect tab</button>
    </form>
  </InventoryDialog>;
}

function TestInventory({ close, answer, simulateReturn, returned }: {
  close: () => void; answer: (question: string) => string; simulateReturn?: () => void; returned: boolean;
}) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<{ question: string; answer: string }[]>([]);
  const ask = (value: string) => {
    const text = value.trim();
    if (!text) return;
    setMessages(previous => [...previous, { question: text, answer: answer(text) }]);
    setQuestion('');
  };
  return <InventoryDialog title="Test inventory" close={close}>
    <p>{simulateReturn ? 'Ask about FLT-03, simulate its return, then ask again to see how the answer changes.' : 'Try a customer question against this agent’s synced inventory.'}</p>
    {simulateReturn && <div className="live-inventory-test-controls">
      <button type="button" onClick={() => ask('Is FLT-03 available?')}>Ask about FLT-03</button>
      <button type="button" onClick={simulateReturn} disabled={returned}>{returned ? 'Return synced' : 'Simulate a forklift return'}</button>
    </div>}
    {returned && <p role="status" className="live-inventory-status">FLT-03 at Tuas is now available.</p>}
    <div className="live-inventory-transcript" role="log" aria-label="Inventory test conversation">
      {messages.map((message, index) => <div key={index}><p><strong>You</strong> {message.question}</p><p><strong>Agent</strong> {message.answer}</p></div>)}
    </div>
    <form onSubmit={event => {
      event.preventDefault();
      ask(question);
    }}>
      <label>Equipment question<input placeholder="Do you have a 3-tonne electric forklift?" value={question} maxLength={400}
        onChange={event => setQuestion(event.target.value)} required /></label>
      <button type="submit" className="live-inventory-primary" disabled={!question.trim()}>Ask agent</button>
    </form>
  </InventoryDialog>;
}
