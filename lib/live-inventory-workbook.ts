import type { SheetTab } from './live-inventory';

const MAX_XML_BYTES = 24 * 1024 * 1024;
const MAX_WORKBOOK_XML_BYTES = 72 * 1024 * 1024;

export function googleSheetId(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.origin !== 'https://docs.google.com' || url.username || url.password) return null;
    return url.pathname.match(/^\/spreadsheets\/(?:u\/\d+\/)?d\/([\w-]{15,150})(?:\/|$)/)?.[1] ?? null;
  } catch {
    return null;
  }
}

function zipReader(buffer: ArrayBuffer) {
  const view = new DataView(buffer);
  const decoder = new TextDecoder();
  const entries = new Map<string, { start: number; bytes: number; size: number; method: number }>();
  let end = buffer.byteLength - 22;
  while (end >= Math.max(0, buffer.byteLength - 65_557) && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0 || view.getUint32(end, true) !== 0x06054b50) throw new Error('Could not open the Google workbook.');
  let offset = view.getUint32(end + 16, true);
  const count = view.getUint16(end + 10, true);
  for (let i = 0; i < count; i++) {
    if (view.getUint32(offset, true) !== 0x02014b50) throw new Error('Invalid Google workbook.');
    const nameLength = view.getUint16(offset + 28, true);
    const name = decoder.decode(new Uint8Array(buffer, offset + 46, nameLength));
    const local = view.getUint32(offset + 42, true);
    if (view.getUint32(local, true) !== 0x04034b50) throw new Error('Invalid workbook entry.');
    entries.set(name, {
      start: local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true),
      bytes: view.getUint32(offset + 20, true),
      size: view.getUint32(offset + 24, true),
      method: view.getUint16(offset + 10, true),
    });
    offset += 46 + nameLength + view.getUint16(offset + 30, true) + view.getUint16(offset + 32, true);
  }
  let totalRead = 0;
  return async (path: string, optional = false) => {
    const entry = entries.get(path);
    if (!entry && optional) return null;
    if (!entry || ![0, 8].includes(entry.method)) throw new Error('Could not read a workbook tab.');
    if (entry.size > MAX_XML_BYTES || totalRead + entry.size > MAX_WORKBOOK_XML_BYTES) {
      throw new Error('This workbook exceeds the Console preview size limit.');
    }
    const bytes = new Uint8Array(buffer, entry.start, entry.bytes);
    const stream = new Blob([bytes]).stream();
    const reader = (entry.method === 8 ? stream.pipeThrough(new DecompressionStream('deflate-raw')) : stream).getReader();
    let text = '';
    let length = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > entry.size) {
        await reader.cancel();
        throw new Error('Invalid workbook entry size.');
      }
      text += decoder.decode(value, { stream: true });
    }
    totalRead += length;
    const xml = new DOMParser().parseFromString(text + decoder.decode(), 'application/xml');
    if (xml.querySelector('parsererror')) throw new Error('Could not read a workbook tab.');
    return xml;
  };
}

const descendants = (node: Document | Element, tag: string) => Array.from(node.getElementsByTagNameNS('*', tag));
const textParts = (node: Element) => descendants(node, 't').map(el => el.textContent ?? '').join('');

function workbookNumberFormats(styles: Document | null) {
  if (!styles) return [];
  const custom = new Map(descendants(styles, 'numFmt').map(format =>
    [format.getAttribute('numFmtId'), format.getAttribute('formatCode') ?? '']));
  const formats = descendants(styles, 'cellXfs')[0];
  return formats ? descendants(formats, 'xf').map(format => {
    const id = format.getAttribute('numFmtId');
    const pattern = (custom.get(id) ?? '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, '');
    return {
      date: ['14', '15', '16', '17', '22'].includes(id ?? '') || /[yd]/i.test(pattern),
      padded: /^0{2,}$/.test(pattern) ? pattern.length : 0,
    };
  }) : [];
}

function cellValue(cell: Element, strings: string[], formats: ReturnType<typeof workbookNumberFormats>, dateBase: number) {
  const value = descendants(cell, 'v')[0]?.textContent ?? '';
  const type = cell.getAttribute('t');
  if (type === 's') return strings[Number(value)] ?? '';
  if (type === 'inlineStr') return textParts(cell);
  if (type === 'e') return '';
  if (type === 'b') return value === '1' ? 'Yes' : 'No';
  if (type && type !== 'n') return value;
  const format = formats[Number(cell.getAttribute('s'))];
  const number = Number(value);
  if (value && format?.date && Number.isFinite(number) && number > 0 && number < 2_958_465) {
    return new Date(dateBase + Math.floor(number) * 86_400_000).toISOString().slice(0, 10);
  }
  return format?.padded && /^\d+$/.test(value) ? value.padStart(format.padded, '0') : value;
}

export async function parseGoogleWorkbook(buffer: ArrayBuffer): Promise<{ name: string; tabs: SheetTab[] }> {
  const read = zipReader(buffer);
  const workbook = (await read('xl/workbook.xml'))!;
  const relationships = (await read('xl/_rels/workbook.xml.rels'))!;
  const byId = new Map(descendants(relationships, 'Relationship').map(rel => [rel.getAttribute('Id'), rel.getAttribute('Target') ?? '']));
  const shared = await read('xl/sharedStrings.xml', true);
  const strings = shared ? descendants(shared, 'si').map(textParts) : [];
  const formats = workbookNumberFormats(await read('xl/styles.xml', true));
  const dateBase = descendants(workbook, 'workbookPr')[0]?.getAttribute('date1904') === '1'
    ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
  const core = await read('docProps/core.xml', true);
  const name = core ? descendants(core, 'title')[0]?.textContent?.trim() ?? '' : '';
  const tabs: SheetTab[] = [];
  for (const sheet of descendants(workbook, 'sheet')) {
    if (['hidden', 'veryHidden'].includes(sheet.getAttribute('state') ?? '')) continue;
    const target = byId.get(sheet.getAttribute('r:id')) ?? '';
    const path = target.startsWith('/') ? target.slice(1) : `xl/${target.replace(/^\.\//, '')}`;
    if (!/^xl\/worksheets\/[\w.-]+\.xml$/.test(path)) throw new Error('Could not locate a workbook tab.');
    const xml = (await read(path))!;
    const mergedStarts = new Set(descendants(xml, 'mergeCell').flatMap(merge => {
      const sameRow = merge.getAttribute('ref')?.match(/^([A-Z]{1,3})(\d+):[A-Z]{1,3}\2$/);
      return sameRow ? [sameRow[1] + sameRow[2]] : [];
    }));
    const rows = descendants(xml, 'row').map(element => {
      const row: string[] = [];
      const populated: string[] = [];
      for (const cell of descendants(element, 'c')) {
        const address = cell.getAttribute('r') ?? '';
        const letters = address.match(/^[A-Z]{1,3}/)?.[0];
        if (!letters) continue;
        const index = [...letters].reduce((value, letter) => value * 26 + letter.charCodeAt(0) - 64, 0) - 1;
        row[index] = cellValue(cell, strings, formats, dateBase);
        if (row[index].trim()) populated.push(address);
      }
      // A merged title or footer by itself has no per-item fields.
      if (populated.length === 1 && mergedStarts.has(populated[0])) return [];
      return Array.from(row, value => value ?? '');
    });
    tabs.push({ name: sheet.getAttribute('name') ?? 'Sheet', rows });
  }
  return { name, tabs };
}

export function originalInventoryTitle(name: string, id: string) {
  const title = name.trim();
  return title.replace(/\.xlsx$/i, '') === id ? '' : title;
}

export function googleExportTitle(id: string, encodedName: string | null, workbookName: string) {
  if (encodedName) {
    try {
      const title = originalInventoryTitle(decodeURIComponent(encodedName).replace(/\.xlsx$/i, ''), id);
      if (title) return title;
    } catch {
      // A malformed export name should not prevent reading the workbook.
    }
  }
  return originalInventoryTitle(workbookName, id);
}

export async function loadGoogleWorkbook(id: string) {
  const response = await fetch(`/api/console/inventory-sheet?id=${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (!response.ok) {
    const message = response.status === 403
      ? 'This sheet needs Google authorisation. Public links require Viewer access.'
      : response.status === 413
        ? 'This workbook exceeds the 12 MB import limit.'
        : 'Could not read the Google Sheet. Try again shortly.';
    throw Object.assign(new Error(message), { accessLost: response.status === 403 });
  }
  const workbook = await parseGoogleWorkbook(await response.arrayBuffer());
  // The export name is supplied by Google for this response. The embedded title can be older.
  return { ...workbook, name: googleExportTitle(id, response.headers.get('x-workbook-name'), workbook.name) };
}
