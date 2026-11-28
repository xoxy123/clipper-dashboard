import test from 'node:test';
import assert from 'node:assert/strict';
import { summarize, boardFor, cleanUsername } from '../supabase/functions/clippers/board.js';
import { boards, myAccount, chart, num, signed, ordinal, events, clippersAdmin, gameAccess, eventPhase, rel, left, joinForm, instagramBlock } from '../src/view.js';

const acc = u => ({ username: u, joined_at: '2026-11-01T00:00:00Z' });
const snap = (u, day, views, followers = 0, ok = true) => ({ username: u, taken_at: `2026-11-${String(day).padStart(2, '0')}T18:00:00Z`, ok, error: ok ? null : 'private', followers, likes: views / 10, videos: 5, views });

test('cleanUsername accepts @, links and case; refuses junk', () => {
  assert.equal(cleanUsername('@Shred.Clips_1'), 'shred.clips_1');
  assert.equal(cleanUsername('https://www.tiktok.com/@abc_de?lang=en'), 'abc_de');
  assert.equal(cleanUsername('a'), null);
  assert.equal(cleanUsername('bad name'), null);
  assert.equal(cleanUsername('<script>'), null);
});

test('most views ranks by latest total; most improved by views gained in a week', () => {
  const accounts = ['big', 'fast', 'new', 'priv'].map(acc);
  const snaps = [
    snap('big', 2, 900000), snap('big', 9, 950000),       // +50k
    snap('fast', 2, 100000), snap('fast', 9, 300000, 40), // +200k
    snap('new', 9, 500000),                                // one scan only
    snap('priv', 9, 0, 0, false),
  ];
  const s = summarize(accounts, snaps);
  assert.deepEqual(s.views.map(r => r.username), ['big', 'new', 'fast']);
  assert.deepEqual(s.improved.map(r => r.username), ['fast', 'big']);
  const b = boardFor('fast', s);
  assert.equal(b.me.viewsRank, 3);
  assert.equal(b.me.improvedRank, 1);
  assert.equal(b.me.gained.views, 200000);
  assert.equal(b.me.gained.followers, 40);
  assert.equal(b.topViews.length, 3);
  const p = boardFor('priv', s).me;
  assert.equal(p.lastError, 'private');
  assert.equal(p.viewsRank, null);
});

test('a scan less than 5 days after the previous does not count as a week', () => {
  const s = summarize([acc('a')], [snap('a', 7, 100), snap('a', 9, 150)]);
  assert.equal(s.rows[0].gained, null);
  const t = summarize([acc('a')], [snap('a', 2, 80), snap('a', 7, 100), snap('a', 9, 150)]);
  assert.equal(t.rows[0].gained.views, 70);
});

test('views render escaped and readable', () => {
  const s = summarize([acc('a'), acc('b')], [snap('a', 2, 10), snap('a', 9, 1500), snap('b', 9, 300)]);
  const b = boardFor('a', s);
  const html = boards(b, 'a') + myAccount({ ...b.me, access: { code: '0123456789', status: 'active', dueAt: '2099-01-01T00:00:00Z', lastVideoAt: null, lastPlayedAt: null, reason: null, excusedUntil: null } });
  assert.match(html, /Most views/);
  assert.match(html, /\+1,490 this week/);
  assert.match(html, /1st/);
  assert.match(html, /0123456789/);
  assert.match(html, /Post your next video before/);
  assert.doesNotMatch(html, /undefined|NaN/);
  assert.equal(num(1234567), '1.2M');
  assert.equal(signed(-5), '−5');
  assert.equal(ordinal(22), '22nd');
  assert.equal(chart([{ views: 1, takenAt: '2026-11-01' }]), '');
});

test('empty boards say why', () => {
  const html = boards(boardFor('', summarize([acc('a')], [])));
  assert.match(html, /No scan yet/);
  assert.match(html, /Needs a week of scans/);
});

test('game access says the status, the rule and how to appeal', () => {
  const now = Date.parse('2026-11-20T12:00:00Z');
  const base = { code: '4821773091', lastVideoAt: '2026-11-19T12:00:00Z', lastPlayedAt: '2026-11-20T10:00:00Z', reason: null, excusedUntil: null, dueAt: '2026-11-22T12:00:00Z' };
  const active = gameAccess({ ...base, status: 'active' }, now);
  assert.match(active, /Active/);
  assert.match(active, /in 2 days/);
  assert.match(active, /Give a reason/);
  const lost = gameAccess({ ...base, status: 'lost' }, now);
  assert.match(lost, /Lost access/);
  assert.match(lost, /willll0838/);
  assert.match(lost, /shredboundofficial@gmail\.com/);
  assert.doesNotMatch(lost, /Give a reason/);
  const overdue = gameAccess({ ...base, status: 'active', dueAt: '2026-11-19T12:00:00Z' }, now);
  assert.match(overdue, /3 days are up/);
  const excused = gameAccess({ ...base, status: 'active', excusedUntil: '2026-11-25T12:00:00Z', reason: { id: 1, reason: '<b>sick</b>', until: '2026-11-25T12:00:00Z' } }, now);
  assert.match(excused, /Excused until/);
  assert.match(excused, /&lt;b&gt;sick/);
});

test('events: live, upcoming and ended; only the owner gets the editor', () => {
  const now = Date.parse('2026-11-20T12:00:00Z');
  const list = [
    { id: 1, title: 'Live one', details: '', prize: '$50', startsAt: null, endsAt: '2026-11-23T16:00:00Z' },
    { id: 2, title: 'Later', details: 'x', prize: '', startsAt: '2026-11-25T00:00:00Z', endsAt: '2026-11-30T00:00:00Z' },
    { id: 3, title: 'Done', details: '', prize: '', startsAt: null, endsAt: '2026-11-10T00:00:00Z' },
  ];
  assert.deepEqual(list.map(e => eventPhase(e, now)), ['live', 'upcoming', 'ended']);
  assert.equal(left('2026-11-23T16:00:00Z', now), '3d 4h');
  const clipper = events(list, false, now);
  assert.match(clipper, /3d 4h left/);
  assert.match(clipper, /Ended \(1\)/);
  assert.doesNotMatch(clipper, /New event|data-act="event-edit"/);
  const owner = events(list, true, now);
  assert.match(owner, /New event/);
  assert.match(events(list, true, now, '1'), /Edit event/);
  assert.match(events([], false, now), /No events right now/);
});

test('owner table lists codes, status and actions', () => {
  const now = Date.parse('2026-11-20T12:00:00Z');
  const access = { code: '4821773091', status: 'lost', lastVideoAt: null, lastPlayedAt: '2026-11-20T10:00:00Z', dueAt: '2026-11-18T00:00:00Z', excusedUntil: null, reason: null, devices: 2 };
  const html = clippersAdmin([{ username: 'a_b', access, removedAt: null, lastScanError: null }, { username: 'gone', access: { ...access, status: 'taken' }, removedAt: '2026-11-19T00:00:00Z' }], now);
  assert.match(html, /4821773091/);
  assert.match(html, /Give access back/);
  assert.match(html, /1 lost access/);
  assert.match(html, /Removed \(1\)/);
  assert.equal(rel('2026-11-20T09:00:00Z', now), '3 hours ago');
  assert.match(joinForm("x"), /your own code comes by mail/);
});

import { clipRule, accessStatus, RULE_MS } from '../supabase/functions/clippers/board.js';
const NOW = Date.parse('2026-11-20T12:00:00Z');
const ago = h => new Date(NOW - h * 3600e3).toISOString();

test('3-day rule: played without a video for 3 days loses access', () => {
  assert.equal(clipRule({ now: NOW, joinedAt: ago(120), lastPlayedAt: ago(5) }).revoke, true, 'never posted, played today');
  assert.equal(clipRule({ now: NOW, joinedAt: ago(200), lastVideoAt: ago(80), lastPlayedAt: ago(1) }).revoke, true, 'last video 80 h ago');
});

test('3-day rule: not playing excuses, and a video, a new account or a restore restarts the clock', () => {
  assert.equal(clipRule({ now: NOW, joinedAt: ago(500), lastPlayedAt: null }).revoke, false, 'never played');
  assert.equal(clipRule({ now: NOW, joinedAt: ago(500), lastVideoAt: ago(100), lastPlayedAt: ago(80) }).revoke, false, 'played only before the 3 days');
  assert.equal(clipRule({ now: NOW, joinedAt: ago(500), lastVideoAt: ago(70), lastPlayedAt: ago(1) }).revoke, false, 'posted 70 h ago');
  assert.equal(clipRule({ now: NOW, joinedAt: ago(48), lastPlayedAt: ago(1) }).revoke, false, 'joined 2 days ago');
  assert.equal(clipRule({ now: NOW, joinedAt: ago(500), restoredAt: ago(24), lastPlayedAt: ago(1) }).revoke, false, 'access given back yesterday');
  const r = clipRule({ now: NOW, joinedAt: ago(500), lastVideoAt: ago(30), lastPlayedAt: ago(1) });
  assert.equal(Date.parse(r.dueAt), NOW - 30 * 3600e3 + RULE_MS);
  assert.equal(r.playedRecently, true);
});

test('3-day rule: a running reason holds it; an ended reason restarts the 3 days', () => {
  const reason = (fromH, untilH, endedH) => ({ created_at: ago(fromH), until: ago(untilH), ended_at: endedH == null ? null : ago(endedH) });
  const running = clipRule({ now: NOW, joinedAt: ago(500), lastPlayedAt: ago(1), reasons: [reason(100, -48)] });
  assert.equal(running.revoke, false);
  assert.equal(Date.parse(running.excusedUntil), NOW + 48 * 3600e3);
  assert.equal(clipRule({ now: NOW, joinedAt: ago(500), lastPlayedAt: ago(1), reasons: [reason(100, 24)] }).revoke, false, 'ended a day ago');
  assert.equal(clipRule({ now: NOW, joinedAt: ago(500), lastPlayedAt: ago(1), reasons: [reason(200, 100)] }).revoke, true, 'ended 100 h ago');
  assert.equal(clipRule({ now: NOW, joinedAt: ago(500), lastPlayedAt: ago(1), reasons: [reason(100, -48, 80)] }).revoke, true, 'cancelled 80 h ago');
  assert.equal(clipRule({ now: NOW, joinedAt: ago(500), lastPlayedAt: ago(1), reasons: [{ ...reason(100, -48, 2), ended_by: 'owner' }] }).revoke, true, 'turned down by the owner');
});

test('access status words', () => {
  assert.equal(accessStatus({ revoked_at: null }, null), 'active');
  assert.equal(accessStatus({ revoked_at: 'x', revoked_reason: 'inactive' }, null), 'lost');
  assert.equal(accessStatus({ revoked_at: 'x', revoked_reason: null }, null), 'taken');
  assert.equal(accessStatus({ revoked_at: null }, 'x'), 'removed');
});

import { playtestersAdmin } from '../src/view.js';
test('playtesters tab lists buyers and playtest codes apart from clippers', () => {
  const html = playtestersAdmin([
    { id: 31, name: 'Köp jenna burke', type: 'buyer', active: true, code: 'SB-1234', buyer: { name: 'jenna burke', email: 'a@b.c', country: 'CA', amount: 1900, currency: 'usd', paidAt: '2026-11-18T22:01:36Z', mail: 'pending', checkout: true }, gameNames: [], devices: 0, maxDevices: 1, lastSeen: null },
    { id: 28, name: 'Jack', type: 'playtester', active: true, code: null, buyer: null, gameNames: ['jackrides'], devices: 1, maxDevices: 1, lastSeen: '2026-11-18T20:00:00Z' },
    { id: 1, name: 'SBtemp1', type: 'playtester', active: false, code: null, buyer: null, gameNames: [], devices: 21, maxDevices: null, lastSeen: null },
  ], Date.parse('2026-11-19T00:00:00Z'));
  assert.match(html, /2 with access · 1 bought/);
  assert.match(html, /\$19\.00/);
  assert.match(html, /<th>Code delivery<\/th>/);
  assert.match(html, /<span class="ok-text">Checkout<\/span>/);
  assert.match(html, /a@b\.c/);
  assert.match(html, /jackrides/);
  assert.match(html, /No access \(1\)/);
  assert.doesNotMatch(html, /undefined|NaN/);
});

import { applicationsAdmin } from '../src/view.js';
test('applications tab: approve or reject who applied', () => {
  const html = applicationsAdmin([{ username: 'new_one', email: 'n@x.se', appliedAt: '2026-11-19T10:00:00Z', status: 'pending' }, { username: 'no', email: null, appliedAt: null, status: 'rejected' }], Date.parse('2026-11-19T12:00:00Z'));
  assert.match(html, /1 waiting/);
  assert.match(html, /data-act="approve" data-user="new_one"/);
  assert.match(html, /Rejected \(1\)/);
});

test('Instagram: a form until a username is given, then its numbers; owner sees it per clipper', () => {
  const now = Date.parse('2026-11-24T03:00:00Z');
  assert.match(instagramBlock({ handle: null }, now), /id="instagram"/);
  const ig = { handle: 'shred_ig', error: null, latest: { takenAt: '2026-11-24T02:30:00Z', followers: 820, posts: 111, likes: 2834, lastPostAt: '2026-11-23T08:02:19Z' }, previous: null, gained: null };
  const html = instagramBlock(ig, now);
  assert.match(html, /@shred_ig/);
  assert.match(html, /2,834/);
  assert.match(html, /19 hours ago/);
  assert.match(instagramBlock({ ...ig, error: 'private', latest: null }, now), /private/);
  const row = { username: 'a', instagram: ig, access: { status: 'active', code: '1', dueAt: '2026-11-26T00:00:00Z', excusedUntil: null, reason: null, lastVideoAt: null, lastPlayedAt: null, devices: 0 }, reasons: [] };
  const admin = clippersAdmin([row], now);
  assert.match(admin, /<th>Instagram<\/th>/);
  assert.match(admin, /@shred_ig/);
  assert.match(admin, /data-act="ig-set"/);
});

import { daily, postView, postStats } from '../supabase/functions/clippers/board.js';
import { clipperProfile, postsTables, profileHash } from '../src/view.js';

test('charts take the last reading of each day', () => {
  const at = t => ({ taken_at: t, views: 1 });
  const newestFirst = [at('2026-11-25T18:30:00Z'), at('2026-11-25T17:00:00Z'), at('2026-11-24T17:00:00Z'), at('2026-11-24T02:26:00Z'), at('2026-11-23T10:00:00Z')];
  assert.deepEqual(daily(newestFirst).map(s => s.taken_at), ['2026-11-23T10:00:00Z', '2026-11-24T17:00:00Z', '2026-11-25T18:30:00Z']);
  assert.equal(daily(newestFirst, 2).length, 2);
});

const tt = (id, posted, views, more = {}) => ({ platform: 'tiktok', video_id: id, username: 'lewat3r', handle: 'real.handle', posted_at: posted, value: views, views, caption: null, ...more });
test('posts: links, numbers and what they add up to since joining', () => {
  const rows = [
    tt('7711063988712394006', '2026-11-22T18:26:31Z', 272, { caption: '#shredbound new updates', likes: 20, comments: 3, shares: 1, saves: 2 }),
    tt('7708498749219278082', '2026-11-15T07:00:00Z', 298, { caption: '#shredbound Cork 7', likes: 10 }),
    tt('7704035071346396438', '2026-11-03T00:00:00Z', 2862, { caption: 'aleksib #goat', views: null }),
    { platform: 'instagram', video_id: 'DgAB1nPPINp', username: 'lewat3r', handle: 'some_ig', posted_at: '2026-11-21T10:35:58Z', value: 42, likes: null, comments: 1, caption: '@shredbound.game best game ever' },
  ];
  const posts = rows.map(postView);
  assert.equal(posts[0].url, 'https://www.tiktok.com/@real.handle/video/7711063988712394006');
  assert.equal(posts[3].url, 'https://www.instagram.com/p/DgAB1nPPINp/');
  assert.equal(posts[2].views, 2862, 'an older row without views uses the count it was read with');
  assert.equal(posts[3].likes, 42, 'an Instagram row without likes uses its value');
  assert.equal(posts[3].views, null);
  const st = postStats(posts, '2026-11-19T21:19:19Z');
  assert.deepEqual([st.posts, st.sinceJoining, st.shredbound, st.shredboundSinceJoining], [4, 2, 3, 2]);
  assert.deepEqual([st.views, st.viewsSinceJoining, st.shredboundViews, st.averageViews], [272 + 298 + 2862, 272, 272 + 298, Math.round((272 + 298 + 2862) / 3)]);
  assert.equal(st.likes, 20 + 10 + 42);
  assert.equal(st.best.views, 2862);
  assert.equal(st.lastPostAt, '2026-11-22T18:26:31Z');
  const html = postsTables(posts, '2026-11-19T21:19:19Z', Date.parse('2026-11-26T08:00:00Z'));
  assert.match(html, /Before joining \(2\)/);
  assert.match(html, /class="tag">Shredbound/);
  assert.match(html, />8\.8%</, 'engagement (20 + 3 + 1) / 272');
  assert.doesNotMatch(html, /0\.0%/, 'no engagement before the post page is read');
  assert.doesNotMatch(html, /undefined|NaN/);
});

test('a clipper profile shows their status, numbers and posts, and says when the TikTok is wrong', () => {
  const now = Date.parse('2026-11-26T08:00:00Z');
  const posts = [postView(tt('7711063988712394006', '2026-11-22T18:26:31Z', 272, { caption: '#shredbound', likes: 20 }))];
  const p = {
    username: 'lewat3r', tiktok: 'real.handle', email: 'x@y.z', joinedAt: '2026-11-19T21:19:19Z',
    access: { status: 'active', code: '1', dueAt: '2026-11-29T08:00:00Z', lastVideoAt: '2026-11-22T18:26:31Z', lastPlayedAt: '2026-11-24T11:52:47Z', devices: 1, playSeconds: 17630, reason: null, excusedUntil: null },
    tiktokStats: { lastError: null, lastReadAt: '2026-11-26T07:30:00Z', latest: { views: 7000, followers: 438, likes: 570, videos: 15 }, gained: null, history: [] },
    instagram: { handle: null }, stats: postStats(posts, '2026-11-19T21:19:19Z'), posts,
  };
  const html = clipperProfile(p, now);
  assert.match(html, /@lewat3r/);
  assert.match(html, /TikTok @real\.handle/);
  assert.match(html, /data-act="scan-now" data-user="lewat3r"/);
  assert.match(html, /data-act="tiktok-set"/);
  assert.match(html, /7,000/);
  assert.match(html, /4.9 h on 1 device/);
  assert.match(html, /x@y\.z/);
  assert.doesNotMatch(html, /undefined|NaN|class="alert"/);
  const wrong = clipperProfile({ ...p, tiktok: 'lewat3r', tiktokStats: { ...p.tiktokStats, lastError: 'not_found', latest: null } }, now);
  assert.match(wrong, /class="alert">TikTok has no profile <b>@lewat3r<\/b>/);
  assert.equal(profileHash('leo.bormns'), '#clipper/leo.bormns');
});

test('the owner reaches a profile from the clippers table and the leaderboard; a wrong TikTok can be fixed there', () => {
  const now = Date.parse('2026-11-26T08:00:00Z');
  const access = { code: '1', status: 'active', lastVideoAt: null, lastPlayedAt: null, dueAt: '2026-11-22T21:19:19Z', excusedUntil: null, reason: null, devices: 1 };
  const html = clippersAdmin([{ username: 'lewat3r', tiktok: 'lewat3r', access, removedAt: null, lastScanError: 'not_found', views: null, stats: { sinceJoining: 0, shredboundSinceJoining: 0 } }], now);
  assert.match(html, /href="#clipper\/lewat3r"/);
  assert.match(html, /TikTok has no @lewat3r/);
  assert.match(html, /data-act="tiktok-set" data-user="lewat3r"/);
  const board = { lastScan: null, total: 1, topViews: [{ username: 'powwdurr', handle: 'powwdurr', views: 44495 }], topImproved: [], viewsBoard: [], improvedBoard: [] };
  assert.match(boards(board, '', true), /href="#clipper\/powwdurr"/);
  assert.match(boards(board, ''), /href="https:\/\/www\.tiktok\.com\/@powwdurr"/);
});

import { lastShredboundPosts, withShredboundViews } from '../supabase/functions/clippers/board.js';
import { appealsAdmin } from '../src/view.js';
test('only videos about Shredbound count, for the rule and for views', () => {
  const now = Date.parse('2026-11-28T12:00:00Z');
  const rows = [
    { username: 'a', platform: 'tiktok', posted_at: '2026-11-27T10:00:00Z', caption: 'my cat', views: 90000 },
    { username: 'a', platform: 'tiktok', posted_at: '2026-11-20T10:00:00Z', caption: 'sick line #shredbound', views: 500 },
    { username: 'a', platform: 'tiktok', posted_at: '2026-11-27T12:00:00Z', caption: null, views: 10 },
    { username: 'b', platform: 'tiktok', posted_at: '2026-11-26T10:00:00Z', caption: 'Shredbound rail combo', views: 2000 },
  ];
  const { last, unread } = lastShredboundPosts(rows);
  assert.equal(last.get('a'), '2026-11-20T10:00:00.000Z', 'the cat video does not count');
  assert.equal(unread.get('a'), '2026-11-27T12:00:00.000Z');
  const s = withShredboundViews(summarize([acc('a'), acc('b')], []), rows, now);
  assert.deepEqual(s.views.map(r => [r.username, r.latest.views]), [['b', 2000], ['a', 500]]);
  assert.deepEqual(s.improved.map(r => [r.username, r.gained.views]), [['b', 2000], ['a', 0]]);
  const html = appealsAdmin([{ id: 1, username: 'a', message: 'I posted, look', createdAt: '2026-11-28T10:00:00Z', status: 'pending' }], now);
  assert.match(html, /1 waiting/);
  assert.match(html, /data-act="appeal-yes" data-id="1"/);
});
