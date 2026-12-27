import test from 'node:test';
import assert from 'node:assert/strict';
import { farm, farmSnapshot, nav } from '../src/view.js';

const rows = [11, 7, 4, 3].map(views => ({ views, gained: 1, username: 'PRIVATE' }));
const board = { total: 4, viewsBoard: rows, improvedBoard: rows, lastScan: '2026-12-26T09:00:00Z' };

test('Farm is owner-only and carries the complete Shredbound board totals', () => {
  assert.doesNotMatch(nav('clipper', 'farm'), /farm/i);
  assert.equal(farm('clipper', board), '');
  assert.match(nav('owner', 'farm'), /href="#farm" aria-current="page"/);
  const html = farm('owner', board);
  assert.match(html, /<iframe .*title="Shredbound Clippers · Farm" referrerpolicy="no-referrer"/);
  assert.doesNotMatch(html, /target="_blank"|dashboard-farm-wille/);
  const url = new URL(html.match(/src="([^"]+)"/)[1]);
  assert.equal(url.origin + url.pathname + url.search, 'https://shredbound-dashboard.gabriel-erikss137086.chatgpt.site/farm/?company=shredbound');
  const metrics = JSON.parse(decodeURIComponent(url.hash.slice(9)));
  assert.deepEqual(metrics, farmSnapshot("owner", board));
  assert.equal(farmSnapshot("clipper", board), null);
  assert.deepEqual(metrics.social.map(m => m.value), [25, 4]);
  assert.doesNotMatch(JSON.stringify(metrics), /PRIVATE|username|previous/);
});

test('missing scans or incomplete rows never turn into zero views', () => {
  assert.doesNotMatch(farm('owner', { ...board, lastScan: null }), /#metrics/);
  assert.doesNotMatch(farm('owner', { ...board, total: 5 }), /#metrics/);
  assert.doesNotMatch(farm('owner', { ...board, viewsBoard: null, improvedBoard: [] }), /#metrics/);
});
