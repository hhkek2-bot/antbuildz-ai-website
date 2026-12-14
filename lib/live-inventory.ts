export type InventoryProvider = 'google' | 'onedrive' | 'notion';

export type SheetTab = { name: string; rows: string[][] };
type Availability = 'Available' | 'Unavailable' | 'Unknown';
export type InventoryRow = {
  tab: string;
  name: string;
  sku: string;
  asset: string;
  depot: string;
  status: Availability;
  details: [string, string][];
};

const normalise = (value: string) => value.normalize('NFKC').toLowerCase().trim().replace(/[\s_-]+/g, ' ');
export function inventoryCategory(row: InventoryRow) {
  return row.details.find(([label]) => ['category', 'equipment category', 'product category', 'item category'].includes(normalise(label)))?.[1] || row.tab;
}

const columns = {
  name: ['equipment', 'equipment name', 'product', 'product name', 'item', 'item name', 'description', 'name', 'model', 'part name', 'equipment description', 'part description', 'machine name'],
  sku: ['sku', 'sku code', 'product code', 'part number', 'item code', 'item number', 'itemid', 'part no', 'stock code'],
  asset: ['equipment id', 'asset id', 'asset number', 'asset no', 'unit id', 'unit number', 'serial number', 'serial no', 's/n'],
  depot: ['depot', 'location', 'warehouse', 'branch', 'site', 'stock location', 'store code'],
  status: ['availability', 'availability status', 'stock status', 'rental status', 'equipment status', 'status'],
  stock: ['available qty', 'available quantity', 'quantity available', 'stock on hand', 'in stock', 'available stock', 'qty in stock', 'stock quantity', 'qty on hand', 'quantity on hand', 'stock qty'],
};

function parseStatus(status: string, stock: string): Availability {
  const value = normalise(status);
  if (['available', 'in stock', 'ready', 'ready to rent', 'yes'].includes(value)) return 'Available';
  if (['unavailable', 'not available', 'out of stock', 'on rent', 'on hire', 'rented', 'booked', 'reserved', 'maintenance', 'under maintenance', 'no'].includes(value)) return 'Unavailable';
  if (!value && /^\d+(?:\.0+)?$/.test(stock.trim())) return Number(stock) > 0 ? 'Available' : 'Unavailable';
  return 'Unknown';
}

export function extractInventory(tabs: SheetTab[], selectedTab?: string) {
  const candidates = tabs.map(({ name }) => name);
  const recognised: string[] = [];
  const rows = tabs.flatMap(({ name, rows }) => {
    if (selectedTab && selectedTab !== name) return [];
    const headerIndex = rows.slice(0, 12).findIndex((row) => {
      const keys = row.map(normalise);
      const hasName = columns.name.some(key => keys.includes(key));
      const hasIdentifier = [...columns.sku, ...columns.asset].some(key => keys.includes(key));
      const hasStock = [...columns.stock, ...columns.status.filter(key => key !== 'status')].some(key => keys.includes(key));
      const hasEquipmentName = columns.name.some(key => key !== 'name' && key !== 'description' && keys.includes(key));
      const hasInventoryStatus = keys.includes('status') && (hasIdentifier || hasEquipmentName);
      return (hasName && hasIdentifier) || ((hasName || hasIdentifier) && (hasStock || hasInventoryStatus || !!selectedTab));
    });
    if (headerIndex < 0) return [];
    recognised.push(name);
    const header = rows[headerIndex];
    const keys = header.map(normalise);
    const positions = Object.fromEntries(Object.entries(columns).map(([key, aliases]) =>
      [key, aliases.map(alias => keys.indexOf(alias)).filter(index => index >= 0)]));
    return rows.slice(headerIndex + 1).flatMap((row): InventoryRow[] => {
      if (keys.every((key, i) => !key || normalise(row[i] ?? '') === key)) return [];
      const read = (key: keyof typeof columns) => positions[key].map(i => row[i]?.trim()).find(Boolean) ?? '';
      const sku = read('sku');
      const asset = read('asset');
      const label = read('name') || sku || asset;
      if (!label) return [];
      return [{
        tab: name, name: label, sku, asset, depot: read('depot'), status: parseStatus(read('status'), read('stock')),
        details: header.flatMap((key, i): [string, string][] => key?.trim() && row[i]?.trim() ? [[key.trim(), row[i].trim()]] : []),
      }];
    });
  });
  return { rows, recognised, candidates };
}

export function inspectInventorySource(tabs: SheetTab[], selectedTab?: string) {
  const inventory = extractInventory(tabs, selectedTab);
  if (inventory.rows.length) {
    return {
      kind: 'ready' as const,
      inventory,
      unknown: inventory.rows.filter(row => row.status === 'Unknown').length,
      ignored: tabs.filter(tab => !inventory.recognised.includes(tab.name)).map(tab => tab.name),
    };
  }

  // Generic names or descriptions alone are common in CRM and notes tables.
  const candidates = selectedTab ? [] : tabs.filter(tab =>
    extractInventory([tab], tab.name).rows.some(row => row.sku || row.asset ||
      row.details.some(([key]) => columns.name.includes(normalise(key)) && !['name', 'description'].includes(normalise(key)))),
  ).map(tab => tab.name);
  if (candidates.length) return { kind: 'review' as const, candidates };

  return {
    kind: 'rejected' as const,
    message: inventory.recognised.length
      ? 'We found inventory headings but no equipment rows. Add at least one listing and check again.'
      : 'No inventory table found. Choose a source with equipment rows and headings such as Equipment, SKU or Unit ID.',
  };
}

type SearchRow = InventoryRow & { source: string };
function unitKey(row: InventoryRow) {
  if (row.asset) return JSON.stringify(['asset', normalise(row.asset)]);
  if (row.sku && row.depot) return JSON.stringify(['sku', normalise(row.sku), normalise(row.depot)]);
  return null;
}

export function conflictingUnits(rows: InventoryRow[]) {
  const statuses = new Map<string, Availability>();
  const conflicts = new Set<string>();
  for (const row of rows) {
    const key = unitKey(row);
    if (!key || row.status === 'Unknown') continue;
    const current = statuses.get(key);
    if (current && row.status !== current) conflicts.add(key);
    statuses.set(key, row.status);
  }
  return conflicts;
}

export function hasInventoryConflict(row: InventoryRow, conflicts: Set<string>) {
  const key = unitKey(row);
  return key !== null && conflicts.has(key);
}

const stopWords = new Set('a an i me we do you have is are any the at in for to on of it this that can could please tell available availability stock rent buy what which condition return date'.split(' '));
const words = (value: string) => (normalise(value).match(/[\p{L}\p{N}]+/gu) ?? []).map(word => word.length > 4 ? word.replace(/s$/, '') : word);

export function answerInventory(question: string, rows: SearchRow[], conflicts = conflictingUnits(rows)) {
  const query = words(question).filter(word => !stopWords.has(word));
  const identity = (row: SearchRow) => [row.name, row.sku, row.asset, row.depot].join(' ');
  const required = query.filter(token => /\d/.test(token) || ['electric', 'diesel', 'lpg', 'petrol', 'gas'].includes(token));
  const ranked = rows.flatMap(row => {
    const tokens = new Set(words(identity(row)));
    if (required.some(token => !tokens.has(token))) return [];
    const hits = query.filter(token => tokens.has(token)).length;
    const score = hits * 2 + Number(query.length > 1 && hits === query.length) * 3;
    return hits ? [{ row, score }] : [];
  }).sort((left, right) => right.score - left.score);
  const best = ranked[0];
  if (!best) return 'I couldn’t find a matching unit in the connected inventory. Could you share the equipment name or SKU?';
  const describe = (row: SearchRow) => row.depot ? `${row.name} at ${row.depot}` : row.name;
  if (hasInventoryConflict(best.row, conflicts)) return `The sheets disagree about availability for ${describe(best.row)}. I can ask the team to confirm.`;
  const tied = ranked.filter(({ row, score }) => score === best.score && normalise(row.name) === normalise(best.row.name));
  const available = tied.filter(({ row }) => row.status === 'Available' && !hasInventoryConflict(row, conflicts));
  const match = available[0]?.row ?? best.row;
  const requestedDetails = match.details.filter(([label]) => words(label).some(word => words(question).includes(word)) &&
    !columns.status.includes(normalise(label)));
  const details = requestedDetails.map(([key, value]) => `${key}: ${value}.`).join(' ');
  const suffix = details ? ` ${details}` : '';
  if (match.status === 'Available') return `${describe(match)} is available.${suffix}`;
  if (match.status === 'Unknown') return `I can ask the team to confirm availability for ${describe(match)}.${suffix}`;
  const identifierTokens = new Set(words(`${match.sku} ${match.asset}`));
  const qualifiers = query.filter(token => !identifierTokens.has(token) &&
    (/^\d/.test(token) || ['electric', 'diesel', 'lpg', 'petrol', 'gas'].includes(token)));
  const alternative = rows.find(row => row.status === 'Available' && !hasInventoryConflict(row, conflicts) &&
    (normalise(row.name) === normalise(match.name) || (match.sku && normalise(row.sku) === normalise(match.sku))) &&
    qualifiers.every(token => words(identity(row)).includes(token)));
  return `${describe(match)} is currently unavailable.${suffix}${alternative
    ? ` ${describe(alternative)} is available. Would you like to compare the specifications?`
    : ' I can ask the team to check alternatives.'}`;
}

type PendingInventory = { snapshot: string; first: number; last: number };

export function pendingInventoryChange(snapshot: string, published: string, previous: PendingInventory | undefined, checked: number, force: boolean) {
  if (force || snapshot === published) return null;
  const change = {
    snapshot,
    first: previous?.first ?? checked,
    last: snapshot === previous?.snapshot ? previous.last : checked,
  };
  return checked - change.first < 15 * 60_000 && checked - change.last < 10 * 60_000 ? change : null;
}
