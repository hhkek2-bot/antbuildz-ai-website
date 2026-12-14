import assert from 'node:assert/strict';
import test from 'node:test';
import { googleExportTitle, googleSheetId, originalInventoryTitle } from '../lib/live-inventory-workbook.ts';
import { answerInventory, extractInventory, inspectInventorySource, inventoryCategory, pendingInventoryChange } from '../lib/live-inventory.ts';

const headers = ['Equipment', 'SKU', 'Unit ID', 'Depot', 'Status', 'Condition'];
const tuas = ['3-tonne electric forklift', 'FLT-3E', 'FLT-03', 'Tuas', 'On rent', 'Recently serviced'];
const jurong = ['3-tonne electric forklift', 'FLT-3E', 'FLT-08', 'Jurong', 'Available', 'Very good'];

const fleet = [
  { name: 'Forklifts', rows: [headers, tuas, jurong] },
  { name: 'Generators', rows: [headers, ['45 kVA generator', 'GEN-45', 'GEN-02', 'Tuas', 'Available']] },
  { name: 'Read me', rows: [['Instructions'], ['Update stock after a return.']] },
];

const withSource = (rows, source) => rows.map(row => ({ ...row, source }));

test('recognises standard Google Sheet links with account or tab selectors', () => {
  const id = 'abcdefghijklmnop';
  assert.equal(googleSheetId(`https://docs.google.com/spreadsheets/d/${id}/edit#gid=471`), id);
  assert.equal(googleSheetId(`https://docs.google.com/spreadsheets/u/1/d/${id}/edit`), id);
  assert.equal(googleSheetId(`https://example.com/spreadsheets/d/${id}/edit`), null);
  assert.equal(googleSheetId(`https://user@docs.google.com/spreadsheets/d/${id}/edit`), null);
});

test('shows the provider file title instead of the connector identifier', () => {
  const id = 'inventory_qa_fixture_20261201';
  assert.equal(originalInventoryTitle(id, id), '');
  assert.equal(originalInventoryTitle(` ${id}.xlsx `, id), '');
  assert.equal(originalInventoryTitle(' Rental Fleet – North ', id), 'Rental Fleet – North');
  assert.equal(originalInventoryTitle('Stock Register.xlsx', id), 'Stock Register.xlsx');
});

test('uses the current export name after a source rename and falls back to embedded metadata', () => {
  const id = 'inventory_qa_fixture_20261201';
  assert.equal(googleExportTitle(id, encodeURIComponent('West Depot Stock.xlsx'), 'East Depot Stock'), 'West Depot Stock');
  assert.equal(googleExportTitle(id, `${id}.xlsx`, 'East Depot Stock'), 'East Depot Stock');
  assert.equal(googleExportTitle(id, 'bad%XX.xlsx', 'East Depot Stock'), 'East Depot Stock');
});

test('tolerates a title row, renamed columns and repeated headers, while ignoring unrelated tabs', () => {
  const header = ['Warehouse', 'Part description', 'Part No', 'Qty on hand', 'Condition'];
  const result = extractInventory([
    { name: 'Warehouse', rows: [
      ['Current fleet'], header, ['Tuas', 'Fuel filter', 'FF-26', '2.0', 'New'],
      header, ['Jurong', 'Hydraulic filter', 'HF-42', '0', 'New'],
    ] },
    { name: 'Notes', rows: [['Instructions'], ['Update on Friday']] },
    { name: 'Staff', rows: [['Name', 'Status'], ['John', 'Active']] },
  ]);
  assert.deepEqual(result.recognised, ['Warehouse']);
  assert.deepEqual(result.rows.map(row => [row.sku, row.status]), [['FF-26', 'Available'], ['HF-42', 'Unavailable']]);
});

test('recognises inventory across tabs and retains equipment details', () => {
  const inventory = extractInventory(fleet);
  assert.deepEqual(inventory.recognised, ['Forklifts', 'Generators']);
  assert.equal(inventory.rows.length, 3);
  assert.deepEqual(inventory.rows[1].details.at(-1), ['Condition', 'Very good']);
  assert.deepEqual(extractInventory([{ name: 'Inventory', rows: [headers] }]).recognised, ['Inventory']);
  const ambiguous = [{ name: 'Stocktake', rows: [['Product', 'Condition'], ['Forklift', 'Good']] }];
  assert.deepEqual(extractInventory(ambiguous).recognised, []);
  assert.equal(extractInventory(ambiguous, 'Stocktake').rows[0].status, 'Unknown');
});

test('validates inventory separately from account access and offers recovery for ambiguous tables', () => {
  const ready = inspectInventorySource(fleet);
  assert.equal(ready.kind, 'ready');
  assert.deepEqual(ready.ignored, ['Read me']);
  assert.equal(ready.inventory.rows.length, 3);

  const inspection = [{ name: 'Inspection', rows: [['Equipment name', 'Condition'], ['Forklift', 'Good']] }];
  assert.deepEqual(inspectInventorySource(inspection), { kind: 'review', candidates: ['Inspection'] });
  assert.equal(inspectInventorySource(inspection, 'Inspection').unknown, 1);

  const contacts = [{ name: 'Contacts', rows: [['Name', 'Status', 'Notes'], ['Sam', 'Active', 'Call Friday']] }];
  assert.equal(inspectInventorySource(contacts).kind, 'rejected');
  const empty = [{ name: 'Equipment', rows: [headers] }];
  assert.match(inspectInventorySource(empty).message, /no equipment rows/);
});

test('uses the category column for mixed tabs and the tab name for older rows', () => {
  const inventory = extractInventory([{ name: 'Fleet', rows: [
    [...headers, 'Equipment Category'],
    [...tuas, 'Forklifts'],
    ['45 kVA generator', 'GEN-45', 'GEN-02', 'Tuas', 'Available', '', 'Generators'],
  ] }]);
  assert.deepEqual(inventory.rows.map(inventoryCategory), ['Forklifts', 'Generators']);
  assert.equal(inventoryCategory(extractInventory(fleet).rows[0]), 'Forklifts');
});

test('finds records across sheets, keeps depots distinct and suggests an available equivalent', () => {
  const rows = [
    ...withSource(extractInventory(fleet).rows, 'Fleet'),
    ...withSource(extractInventory([{ name: 'Parts', rows: [['Part name', 'Part number', 'Stock on hand'], ['Hydraulic return filter', 'HF-42', '12']] }]).rows, 'Parts'),
  ];
  assert.match(answerInventory('Do you have a 3-tonne electric forklift?', rows), /Jurong is available/);
  assert.match(answerInventory('Is FLT-03 available?', rows), /Tuas is currently unavailable.*Jurong is available/);
  assert.match(answerInventory('What condition is FLT-08 in?', rows), /Condition: Very good/);
  assert.match(answerInventory('Is HF-42 available?', rows), /Hydraulic return filter is available/);
  assert.match(answerInventory('Is FLT-99 available?', rows), /couldn’t find a matching unit/);
  assert.match(answerInventory('Is the 3-tonne diesel forklift available?', rows), /couldn’t find a matching unit/);
});

test('conflicting records for one asset require confirmation even if its depot differs', () => {
  const other = [tuas[0], tuas[1], tuas[2], 'Woodlands', 'Available'];
  const rows = [
    ...withSource(extractInventory(fleet).rows, 'Fleet'),
    ...withSource(extractInventory([{ name: 'Stocktake', rows: [headers, other] }]).rows, 'Stocktake'),
  ];
  assert.match(answerInventory('Is FLT-03 available?', rows), /sheets disagree.*confirm/);
  assert.match(answerInventory('Is FLT-08 available?', rows), /Jurong is available/);
});

test('each file waits for a quiet window with a cap on continuous edits', () => {
  const minute = 60_000;
  const firstA = pendingInventoryChange('new-a', 'old-a', undefined, 0, false);
  const firstB = pendingInventoryChange('new-b', 'old-b', undefined, minute, false);
  assert.equal(pendingInventoryChange('new-a', 'old-a', firstA, 10 * minute, false), null);
  assert.ok(pendingInventoryChange('new-b', 'old-b', firstB, 10 * minute, false));
  const edit = pendingInventoryChange('second-b', 'old-b', firstB, 9 * minute, false);
  assert.ok(pendingInventoryChange('third-b', 'old-b', edit, 15 * minute, false));
  assert.equal(pendingInventoryChange('fourth-b', 'old-b', edit, 16 * minute, false), null);
  assert.equal(pendingInventoryChange('new-b', 'old-b', firstB, 2 * minute, true), null);
  assert.equal(pendingInventoryChange('old-b', 'old-b', firstB, 2 * minute, false), null);
});
