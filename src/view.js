// Pure HTML builders for the dashboard. No DOM access, so the tests can run them.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const full = new Intl.NumberFormat('en-US');
const short = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
export const num = v => (v == null ? '—' : v >= 100000 ? short.format(v) : full.format(v));
export const signed = v => (v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '±') + num(Math.abs(v)));
export const ordinal = n => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };
export const date = iso => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const dateTime = iso => (iso ? new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');

// "in 2 days", "3 hours ago", "in 25 minutes".
export function rel(iso, now = Date.now()) {
  if (!iso) return '—';
  const d = Date.parse(iso) - now, a = Math.abs(d);
  const [n, unit] = a >= 2 * 86400e3 ? [Math.round(a / 86400e3), 'day'] : a >= 2 * 3600e3 ? [Math.round(a / 3600e3), 'hour'] : [Math.max(1, Math.round(a / 60e3)), 'minute'];
  const s = `${n} ${unit}${n === 1 ? '' : 's'}`;
  return d >= 0 ? `in ${s}` : `${s} ago`;
}
// "3d 4h" left, for event countdowns.
export function left(iso, now = Date.now()) {
  const d = Date.parse(iso) - now;
  if (!(d > 0)) return '';
  const days = Math.floor(d / 86400e3), hours = Math.floor((d % 86400e3) / 3600e3), mins = Math.floor((d % 3600e3) / 60e3);
  return days ? `${days}d ${hours}h` : hours ? `${hours}h ${mins}m` : `${Math.max(1, mins)}m`;
}

const profile = u => `https://www.tiktok.com/@${encodeURIComponent(u)}`;
const igProfile = u => `https://www.instagram.com/${encodeURIComponent(u)}/`;
// The owner opens a clipper's profile in the dashboard; a clipper opens the TikTok profile.
export const profileHash = u => `#clipper/${encodeURIComponent(u)}`;
const nameLink = (r, owner) => owner
  ? `<a href="${profileHash(r.username)}">@${esc(r.username)}</a>`
  : `<a href="${profile(r.handle || r.username)}" target="_blank" rel="noopener">@${esc(r.username)}</a>`;
export const pct = v => (v == null || !Number.isFinite(v) ? '—' : `${(v * 100).toFixed(v >= 0.1 ? 0 : 1)}%`);
export const length = s => (s == null ? '—' : s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s}s`);
export const APPEAL = 'To appeal, DM <b>willll0838</b> on Discord or mail <a href="mailto:shredboundofficial@gmail.com">shredboundofficial@gmail.com</a>.';

// ------------------------------------------------------------------ frame

export const TABS = { clipper: [['board', 'Leaderboard'], ['account', 'My account'], ['events', 'Events']], owner: [['applications', 'Applications'], ['appeals', 'Appeals'], ['board', 'Leaderboard'], ['events', 'Events'], ['clippers', 'Clippers'], ['playtesters', 'Playtesters'], ['farm', 'Farm']] };
export const nav = (role, current) => TABS[role].map(([id, label]) => `<a href="#${id}"${id === current ? ' aria-current="page"' : ''}>${label}</a>`).join('');

// ------------------------------------------------------------------ leaderboard

function podium(rows, me, value, sub, owner) {
  if (!rows.length) return '';
  return `<ol class="podium">${rows.map((r, i) => `<li class="p${i + 1}${r.username === me ? ' me' : ''}"><span class="place">${i + 1}</span><span class="name">${nameLink(r, owner)}${r.username === me ? ' <span class="muted">(you)</span>' : ''}</span><span class="value">${value(r)}<small>${sub(r)}</small></span></li>`).join('')}</ol>`;
}

function fullTable(rows, me, cols, owner) {
  if (rows.length <= 3) return '';
  return `<details class="all"><summary>Show all ${rows.length}</summary><div class="scroll"><table><thead><tr><th>#</th><th>Clipper</th>${cols.map(c => `<th class="n">${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr${r.username === me ? ' class="me"' : ''}><td>${i + 1}</td><td>${nameLink(r, owner)}</td>${cols.map(c => `<td class="n">${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
}

export function boards(b, me = '', owner = false) {
  const views = podium(b.topViews, me, r => num(r.views), () => 'total views', owner)
    || '<p class="empty">No scan yet. The daily scan fills this in.</p>';
  const improved = podium(b.topImproved, me, r => signed(r.gained), r => r.followersGained == null ? 'views this week' : `${signed(r.followersGained)} followers`, owner)
    || '<p class="empty">Needs a week of scans. Check back in a few days.</p>';
  return `<section aria-labelledby="lb"><div class="section-head"><h1 id="lb">Leaderboard</h1><span class="eyebrow">${b.total} clipper${b.total === 1 ? '' : 's'} · updated daily</span></div>
<div class="boards"><article class="board"><h2>Most views</h2><p class="rule muted">Total views on their videos about Shredbound (#shredbound in the caption).${owner ? ' Click a name for their profile.' : ''}</p>${views}${fullTable(b.viewsBoard, me, [['Views', r => num(r.views)]], owner)}</article>
<article class="board"><h2>Most improved</h2><p class="rule muted">Views on Shredbound videos posted in the last 7 days.</p>${improved}${fullTable(b.improvedBoard, me, [['Gained', r => signed(r.gained)]], owner)}</article></div></section>`;
}

// Owner only. Use complete boards, never podium rows, account details or codes.
export function farm(role, board) {
  if (role !== 'owner') return '';
  const scan = Date.parse(board.lastScan);
  const social = [];
  function total(rows, key, metric) {
    if (!Number.isFinite(scan) || !Array.isArray(rows) || !rows.length || rows.length !== board.total ||
        !rows.every(row => Number.isSafeInteger(row[key]) && row[key] >= 0)) return;
    const value = rows.reduce((sum, row) => sum + row[key], 0);
    if (Number.isSafeInteger(value)) social.push({ platform: 'TikTok', metric, value });
  }
  total(board.viewsBoard, 'views', 'Shredbound clip views');
  total(board.improvedBoard, 'gained', 'Views on clips posted in the last 7 days');
  let url = 'https://dashboard-farm-wille.gabriel-erikss137086.chatgpt.site/?company=shredbound';
  if (social.length) {
    const asOf = new Date(scan).toISOString();
    url += '#metrics=' + encodeURIComponent(JSON.stringify({
      company: 'shredbound', source: 'Shredbound Clippers', asOf,
      period: 'Leaderboard · last scan ' + asOf.slice(0, 10), social
    }));
  }
  return `<section aria-labelledby="farm-title">
    <div class="section-head"><h1 id="farm-title">Farm</h1><span class="eyebrow">Owner only</span></div>
    <article class="board"><h2>Shredbound · TikTok</h2>
      <p class="rule muted">Open your private Farm to plan the next post with Finn, review Shredbound clip performance with Freya or talk to Jack, your coach.</p>
      ${social.length ? `<p class="eyebrow">Last scan · ${date(board.lastScan)}</p>
        ${social.map(m => `<p><strong>${full.format(m.value)}</strong> · ${m.metric}</p>`).join('')}` :
        '<p>No complete scan to share yet.</p>'}
      <p class="rule muted">Only the totals shown here and the scan date go to Farm when you open it.</p>
      <div class="row-actions"><a class="primary" href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open Farm ↗</a></div>
    </article>
  </section>`;
}

// ------------------------------------------------------------------ my account

function stat(label, value, gain) {
  const cls = gain == null ? 'flat' : gain > 0 ? 'up' : gain < 0 ? 'down' : 'flat';
  return `<div class="stat"><div class="label">${label}</div><div class="num">${num(value)}</div><div class="delta ${cls}">${gain == null ? 'no week yet' : signed(gain) + ' this week'}</div></div>`;
}

const scanError = { not_found: "TikTok couldn't find this username. Message willll0838 on Discord to fix it.", private: 'Your profile is private, so its numbers cannot be read. Make it public to be on the leaderboard.', no_data: 'The last scan could not read your profile. It tries again tomorrow.', blocked: 'TikTok blocked the last scan. It tries again tomorrow.' };

const STATUS = {
  active: ['ok', 'Active', 'Your code works in the game.'],
  lost: ['bad', 'Lost access', 'You didn\'t post videos about Shredbound like promised.'],
  taken: ['bad', 'Access taken', 'The owner took your access.'],
  none: ['bad', 'No code', 'Message willll0838 on Discord.'],
};

export function gameAccess(a, now = Date.now()) {
  if (!a) return '';
  const [cls, word, line] = STATUS[a.status] || STATUS.none;
  const blocked = a.status === 'lost' || a.status === 'taken';
  let rule = '';
  if (!blocked) {
    if (a.excusedUntil) {
      rule = `<p class="due ok-text">Excused until <b>${esc(dateTime(a.excusedUntil))}</b>. The 3 days start again after that.</p>`;
    } else if (Date.parse(a.dueAt) > now) {
      rule = `<p class="due">Post your next video before <b>${esc(dateTime(a.dueAt))}</b> <span class="muted">(${rel(a.dueAt, now)})</span>.</p>`;
    } else {
      rule = `<p class="due warn-text"><b>Your 3 days are up.</b> Post a video before you play again, or give a reason below.</p>`;
    }
  }
  const reason = a.reason
    ? `<div class="reason-now"><p><span class="eyebrow">Your reason</span><br>${esc(a.reason.reason)}</p><p class="muted">Until ${esc(dateTime(a.reason.until))}</p><button class="text-button" data-act="reason-end">End my reason</button></div>`
    : blocked ? '' : `<details class="reason-form"><summary>Can't post for a while? Give a reason</summary><form id="reason" class="stack"><label>Why can't you post?<textarea name="reason" maxlength="500" required minlength="3" placeholder="Sick, travelling, exams…"></textarea></label><label>Until<input type="date" name="until" required min="${esc(isoDay(now + 86400e3))}" max="${esc(isoDay(now + 30 * 86400e3))}"></label><button class="primary" type="submit">Send reason</button></form></details>`;
  return `<article class="card access ${cls}"><div class="access-top"><div><p class="eyebrow">Game access code</p><p class="code" id="game-code">${esc(a.code || '—')}</p><button class="chip-button" data-act="copy" data-copy="${esc(a.code || '')}">Copy code</button></div><div class="status ${cls}"><b>${word}</b><span>${line}</span></div></div>
${blocked ? `<p class="appeal">You lost access because you didn\'t post videos about Shredbound for 3 days while playing. Appeal below and we\'ll look at it.</p>${appealForm(a)}<p class="note">${APPEAL.replace('To appeal, ', 'Or ')}</p>` : rule}
<dl class="facts"><div><dt>Last video</dt><dd>${a.lastVideoAt ? `${rel(a.lastVideoAt, now)}` : 'none seen yet'}</dd></div><div><dt>Last played</dt><dd>${a.lastPlayedAt ? rel(a.lastPlayedAt, now) : 'not yet'}</dd></div></dl>
<p class="rulebox"><b>The rule:</b> post a video <b>about Shredbound</b> on TikTok (or Instagram, once you add it below) at least every 3 days, with <b>#shredbound</b> in the caption. Other videos don't count. If you play Shredbound and haven't posted for 3 days, your code stops working. Not playing at all? Then you're fine.</p>
${reason}</article>`;
}
const isoDay = t => new Date(t - new Date(t).getTimezoneOffset() * 60e3).toISOString().slice(0, 10);

export function myAccount(m, now = Date.now()) {
  if (!m) return '';
  const rank = (r, of, label) => `<div class="rank"><b>${r ? ordinal(r) : '—'}</b><span>${label}${r ? ` of ${of}` : ''}</span></div>`;
  const l = m.latest, g = m.gained;
  const body = l
    ? `<div class="stats">${stat('Views', l.views, g?.views)}${stat('Followers', l.followers, g?.followers)}${stat('Likes', l.likes, g?.likes)}${stat('Videos', l.videos, g?.videos)}</div>
${m.previous ? `<p class="note">This week = ${date(m.previous.takenAt)} to ${date(l.takenAt)}.</p>` : `<p class="note">First scan ${date(l.takenAt)}. Weekly gains show after a week of scans.</p>`}
${chart(m.history)}`
    : `<p class="note">Your TikTok numbers appear after the next daily scan.</p>`;
  return `<section aria-labelledby="mine"><div class="section-head"><h1 id="mine">My account</h1><a class="eyebrow handle" href="${profile(m.handle || m.username)}" target="_blank" rel="noopener">@${esc(m.handle || m.username)} ↗</a></div>
${gameAccess(m.access, now)}
<h2 class="sub">TikTok</h2>
<div class="ranks">${rank(m.viewsRank, m.viewsRanked, 'Most views')}${rank(m.improvedRank, m.improvedRanked, 'Most improved')}</div>
${m.lastError ? `<p class="note error">${esc(scanError[m.lastError] || scanError.no_data)}</p>` : ''}${body}
${instagramBlock(m.instagram, now)}
${m.posts ? `<h2 class="sub">Your posts</h2>
<div class="row-actions"><button class="chip-button" data-act="scan-me">Just posted? Check now</button><span class="muted">The scan reads your profile every 2 hours.</span></div>
${postStatsCards(m.stats)}${postsTables(m.posts, m.joinedAt, now)}` : ''}</section>`;
}

const igError = {
  not_found: "Instagram couldn't find this username. Check it below.",
  private: 'Your Instagram is private, so it cannot be read. Make it public to count.',
  no_data: "Instagram didn't answer the last scan. It tries again tomorrow.",
  blocked: "Instagram didn't answer the last scan. It tries again tomorrow.",
};

// Instagram counts like TikTok for the 3-day rule. Instagram shows no views
// without a login, so the numbers are followers, posts and likes.
export function instagramBlock(ig, now = Date.now()) {
  if (!ig) return '';
  const form = `<form id="instagram" class="inline-form"><label>Instagram username<input name="instagram" value="${esc(ig.handle || '')}" placeholder="your_instagram" autocapitalize="none" autocomplete="off" spellcheck="false" maxlength="60"></label><button class="primary" type="submit">${ig.handle ? 'Save' : 'Add'}</button></form>`;
  if (!ig.handle) {
    return `<h2 class="sub">Instagram</h2><p class="note">Post your clips on Instagram too? Add your username. Your posts and reels there count for the 3-day rule, and your numbers show here.</p>${form}`;
  }
  const l = ig.latest, g = ig.gained;
  const body = l
    ? `<div class="stats">${stat('Followers', l.followers, g?.followers)}${stat('Posts', l.posts, g?.posts)}${stat('Likes', l.likes, g?.likes)}</div>
<p class="note">Last post ${l.lastPostAt ? rel(l.lastPostAt, now) : 'none seen yet'}. Likes are counted on the posts the daily scan sees; Instagram shows no views without a login.</p>`
    : '<p class="note">Your Instagram numbers appear after the next daily scan.</p>';
  return `<h2 class="sub">Instagram <a class="eyebrow handle" href="${igProfile(ig.handle)}" target="_blank" rel="noopener">@${esc(ig.handle)} ↗</a></h2>
${ig.error ? `<p class="note error">${esc(igError[ig.error] || igError.no_data)}</p>` : ''}${body}
<details class="reason-form"><summary>Change or remove your Instagram</summary>${form}<p class="muted">Leave it empty and save to remove it.</p></details>`;
}

// Total views at each scan, one line. Needs two points.
export function chart(history, { width = 900, height = 200 } = {}) {
  const pts = (history || []).filter(h => h.views != null);
  if (pts.length < 2) return '';
  const pad = { l: 56, r: 14, t: 14, b: 26 }, w = width - pad.l - pad.r, h = height - pad.t - pad.b;
  const lo = Math.min(...pts.map(p => p.views)), hi = Math.max(...pts.map(p => p.views)), span = hi - lo || 1;
  const x = i => pad.l + (i / (pts.length - 1)) * w, y = v => pad.t + h - ((v - lo) / span) * h;
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.views).toFixed(1)}`).join('');
  const ticks = [lo, hi].map(v => `<line class="chart-grid" x1="${pad.l}" x2="${width - pad.r}" y1="${y(v)}" y2="${y(v)}"/><text class="chart-axis" x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${num(v)}</text>`).join('');
  const dots = pts.map((p, i) => `<circle class="chart-dot" cx="${x(i)}" cy="${y(p.views)}" r="3.5"><title>${date(p.takenAt)}: ${full.format(p.views)} views</title></circle>`).join('');
  const labels = pts.map((p, i) => i === 0 || i === pts.length - 1 ? `<text class="chart-axis" x="${x(i)}" y="${height - 6}" text-anchor="${i ? 'end' : 'start'}">${date(p.takenAt)}</text>` : '').join('');
  return `<svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Total views per scan">${ticks}<path class="chart-line" d="${line}"/>${dots}${labels}</svg>`;
}

// ------------------------------------------------------------------ posts and profiles

const plain = (label, value, note = '') => `<div class="stat"><div class="label">${label}</div><div class="num">${value}</div>${note ? `<div class="delta flat">${note}</div>` : ''}</div>`;

// What a clipper's posts add up to (postStats in board.js).
export function postStatsCards(st) {
  if (!st) return '';
  return `<div class="stats">${plain('Posts since joining', num(st.sinceJoining), `${num(st.posts)} seen in all`)}${plain('Shredbound clips', num(st.shredboundSinceJoining), `${num(st.shredbound)} in all`)}${plain('Views on Shredbound clips', num(st.shredboundViews), `TikTok, on all ${num(st.shredbound)}`)}${plain('Average views', num(st.averageViews), 'per TikTok post')}${plain('Last post', st.lastPostAt ? esc(rel(st.lastPostAt)) : '—', st.lastShredboundAt ? `Shredbound ${esc(rel(st.lastShredboundAt))}` : 'no Shredbound clip yet')}</div>`;
}

function postRow(p, now) {
  const tiktok = p.platform === 'tiktok';
  // Engagement needs the post's own page (likes, comments, shares); until it is read, none is shown.
  const engaged = tiktok && p.views && p.likes != null ? (p.likes + (p.comments || 0) + (p.shares || 0)) / p.views : null;
  const text = p.caption || (tiktok ? 'TikTok video' : 'Instagram post');
  return `<tr><td><span title="${esc(dateTime(p.postedAt))}">${esc(date(p.postedAt))}</span><br><small class="muted">${esc(rel(p.postedAt, now))}</small></td>
<td><span class="pill ${tiktok ? 'ok' : 'upcoming'}">${tiktok ? 'TikTok' : 'Instagram'}</span>${p.kind && p.kind !== 'video' ? `<br><small class="muted">${esc(p.kind)}</small>` : ''}</td>
<td class="post"><a class="cap" href="${esc(p.url)}" target="_blank" rel="noopener" title="${esc(text)}">${esc(text)}</a>${p.shredbound ? '<span class="tag">Shredbound</span>' : ''}</td>
<td class="n">${num(p.views)}</td><td class="n">${num(p.likes)}</td><td class="n">${num(p.comments)}</td><td class="n">${tiktok ? num(p.shares) : '—'}</td><td class="n">${tiktok ? num(p.saves) : '—'}</td><td class="n">${pct(engaged)}</td><td class="n">${length(p.durationS)}</td></tr>`;
}

// Every post the scan has seen: the ones since joining first, the older ones folded away.
export function postsTables(posts, joinedAt, now = Date.now()) {
  if (!posts?.length) return '<p class="empty">No posts seen yet. They show after the next scan.</p>';
  const since = joinedAt ? Date.parse(joinedAt) : 0;
  const mine = posts.filter(p => p.postedAt && Date.parse(p.postedAt) >= since), older = posts.filter(p => !mine.includes(p));
  const head = '<thead><tr><th>Posted</th><th>Where</th><th>Post</th><th class="n">Views</th><th class="n">Likes</th><th class="n">Comments</th><th class="n">Shares</th><th class="n">Saves</th><th class="n" title="(likes + comments + shares) / views">Engagement</th><th class="n">Length</th></tr></thead>';
  const table = list => `<div class="scroll"><table class="posts">${head}<tbody>${list.map(p => postRow(p, now)).join('')}</tbody></table></div>`;
  return `${mine.length ? table(mine) : '<p class="empty">No posts since joining yet.</p>'}
${older.length ? `<details class="all"><summary>Before joining (${older.length})</summary>${table(older)}</details>` : ''}
<p class="note">Views, likes, comments, shares and saves are read from each post's public page. Instagram shows no views without a login.</p>`;
}

const scanWords = { not_found: 'no such TikTok profile', private: 'profile is private', no_data: 'TikTok did not answer', blocked: 'TikTok blocked the scan' };

// One clipper, for the owner: access, numbers over time and every post.
export function clipperProfile(p, now = Date.now()) {
  if (!p) return '';
  const a = p.access || {}, t = p.tiktokStats || {}, l = t.latest, g = t.gained, ig = p.instagram || {};
  const [cls, word] = STATUS[a.status] || ['bad', a.status === 'removed' ? 'Removed' : 'No code'];
  const due = a.status !== 'active' ? '—' : a.excusedUntil ? `excused till ${esc(dateTime(a.excusedUntil))}` : Date.parse(a.dueAt) > now ? `${esc(dateTime(a.dueAt))} (${rel(a.dueAt, now)})` : '<b class="warn-text">overdue</b>';
  const wrong = t.lastError === 'not_found'
    ? `<p class="alert">TikTok has no profile <b>@${esc(p.tiktok)}</b>, so none of their posts can be read. Find their real @username (the one under the name on their TikTok profile) and press <b>Change TikTok</b>.</p>`
    : t.lastError ? `<p class="note error">Last TikTok reading: ${esc(scanWords[t.lastError] || t.lastError)}.</p>` : '';
  const igCards = ig.handle && ig.latest
    ? `<h2 class="sub">Instagram <a class="eyebrow handle" href="${igProfile(ig.handle)}" target="_blank" rel="noopener">@${esc(ig.handle)} ↗</a></h2><div class="stats">${stat('Followers', ig.latest.followers, ig.gained?.followers)}${stat('Posts', ig.latest.posts, ig.gained?.posts)}${stat('Likes', ig.latest.likes, ig.gained?.likes)}</div>`
    : ig.handle ? `<p class="note">Instagram @${esc(ig.handle)}: ${ig.error ? esc(ig.error.replace('_', ' ')) : 'not read yet'}.</p>` : '';
  return `<section aria-labelledby="pf" class="profile"><a class="eyebrow back" href="#clippers">← Clippers</a>
<div class="section-head"><h1 id="pf">@${esc(p.username)}</h1><div class="row-actions"><a class="eyebrow handle" href="${profile(p.tiktok)}" target="_blank" rel="noopener">TikTok @${esc(p.tiktok)} ↗</a>${ig.handle ? `<a class="eyebrow handle" href="${igProfile(ig.handle)}" target="_blank" rel="noopener">Instagram @${esc(ig.handle)} ↗</a>` : ''}</div></div>
${wrong}
<div class="row-actions"><button class="primary small" data-act="scan-now" data-user="${esc(p.username)}">Check now</button><button class="text-button" data-act="tiktok-set" data-user="${esc(p.username)}" data-tiktok="${esc(p.tiktok)}">Change TikTok</button><button class="text-button" data-act="ig-set" data-user="${esc(p.username)}" data-ig="${esc(ig.handle || '')}">${ig.handle ? 'Change' : 'Add'} Instagram</button><span class="muted">Last read ${t.lastReadAt ? esc(rel(t.lastReadAt, now)) : 'never'}</span></div>
<dl class="facts"><div><dt>Status</dt><dd><span class="pill ${cls}">${esc(word)}</span></dd></div><div><dt>Last post</dt><dd>${a.lastVideoAt ? esc(rel(a.lastVideoAt, now)) : 'none seen'}</dd></div><div><dt>Next post due</dt><dd>${due}</dd></div><div><dt>Last played</dt><dd>${a.lastPlayedAt ? esc(rel(a.lastPlayedAt, now)) : 'never'}</dd></div><div><dt>Played</dt><dd>${a.playSeconds ? `${Math.round(a.playSeconds / 360) / 10} h` : '—'} on ${num(a.devices ?? 0)} device${a.devices === 1 ? '' : 's'}</dd></div><div><dt>Joined</dt><dd>${esc(date(p.joinedAt))}</dd></div>${p.email ? `<div><dt>Email</dt><dd>${esc(p.email)}</dd></div>` : ''}</dl>
${a.reason ? `<p class="note">Reason: ${esc(a.reason.reason)} <span class="muted">(until ${esc(date(a.reason.until))})</span></p>` : ''}
<h2 class="sub">TikTok</h2>
${l ? `<div class="stats">${stat('Total views', l.views, g?.views)}${stat('Followers', l.followers, g?.followers)}${stat('Likes', l.likes, g?.likes)}${stat('Videos', l.videos, g?.videos)}</div>${chart(t.history)}` : '<p class="note">No TikTok reading yet.</p>'}
${igCards}
<h2 class="sub">Posts</h2>
${postStatsCards(p.stats)}
${postsTables(p.posts, p.joinedAt, now)}</section>`;
}

// ------------------------------------------------------------------ events

export function eventPhase(e, now = Date.now()) {
  if (Date.parse(e.endsAt) <= now) return 'ended';
  if (e.startsAt && Date.parse(e.startsAt) > now) return 'upcoming';
  return 'live';
}

function eventCard(e, owner, now) {
  const phase = eventPhase(e, now);
  const when = phase === 'live' ? `Ends ${esc(dateTime(e.endsAt))} · <b>${left(e.endsAt, now)} left</b>`
    : phase === 'upcoming' ? `Starts ${esc(dateTime(e.startsAt))} (${rel(e.startsAt, now)}) · ends ${esc(dateTime(e.endsAt))}`
    : `Ended ${esc(date(e.endsAt))}`;
  return `<article class="card event ${phase}"><div class="event-head"><span class="pill ${phase}">${phase === 'live' ? 'Live' : phase === 'upcoming' ? 'Upcoming' : 'Ended'}</span>${e.prize ? `<span class="prize">${esc(e.prize)}</span>` : ''}</div>
<h2>${esc(e.title)}</h2>${e.details ? `<p class="details">${esc(e.details)}</p>` : ''}<p class="when">${when}</p>
${owner ? `<div class="row-actions"><button class="text-button" data-act="event-edit" data-id="${esc(e.id)}">Edit</button><button class="text-button danger" data-act="event-delete" data-id="${esc(e.id)}">Delete</button></div>` : ''}</article>`;
}

const local = iso => (iso ? new Date(Date.parse(iso) - new Date(iso).getTimezoneOffset() * 60e3).toISOString().slice(0, 16) : '');
export function eventForm(e = null) {
  return `<form id="event-form" class="card stack event-form" data-id="${esc(e?.id ?? '')}"><h2>${e ? 'Edit event' : 'New event'}</h2>
<label>Title<input name="title" maxlength="80" required value="${esc(e?.title ?? '')}" placeholder="Most views this week"></label>
<label><span>Prize <span class="muted">(optional)</span></span><input name="prize" maxlength="120" value="${esc(e?.prize ?? '')}" placeholder="$50 to the winner"></label>
<label><span>Details <span class="muted">(optional)</span></span><textarea name="details" maxlength="2000" placeholder="Rules, how to win…">${esc(e?.details ?? '')}</textarea></label>
<div class="two"><label><span>Starts <span class="muted">(optional)</span></span><input type="datetime-local" name="startsAt" value="${esc(local(e?.startsAt))}"></label><label>Ends<input type="datetime-local" name="endsAt" required value="${esc(local(e?.endsAt))}"></label></div>
<div class="row-actions"><button class="primary" type="submit">${e ? 'Save' : 'Add event'}</button><button class="text-button" type="button" data-act="event-cancel">Cancel</button></div></form>`;
}

export function events(list, owner, now = Date.now(), editing = null) {
  const by = { live: [], upcoming: [], ended: [] };
  for (const e of list) by[eventPhase(e, now)].push(e);
  by.live.sort((a, b) => Date.parse(a.endsAt) - Date.parse(b.endsAt));
  by.upcoming.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
  by.ended.sort((a, b) => Date.parse(b.endsAt) - Date.parse(a.endsAt));
  const open = [...by.live, ...by.upcoming];
  const form = owner ? (editing === 'new' ? eventForm() : editing ? eventForm(list.find(e => String(e.id) === String(editing))) : `<button class="primary" data-act="event-new">+ New event</button>`) : '';
  return `<section aria-labelledby="ev"><div class="section-head"><h1 id="ev">Events</h1>${owner ? '<span class="eyebrow">Only you can write here</span>' : ''}</div>
${form}
<div class="events">${open.length ? open.map(e => eventCard(e, owner, now)).join('') : '<p class="empty">No events right now. Check back soon.</p>'}</div>
${by.ended.length ? `<details class="all"><summary>Ended (${by.ended.length})</summary><div class="events">${by.ended.map(e => eventCard(e, owner, now)).join('')}</div></details>` : ''}</section>`;
}

// ------------------------------------------------------------------ owner: clippers

const statusCell = a => {
  const [cls, word] = STATUS[a.status] || ['bad', a.status === 'removed' ? 'Removed' : a.status];
  return `<span class="pill ${a.status === 'removed' ? 'ended' : cls}">${a.status === 'removed' ? 'Removed' : word}</span>`;
};

const igCell = (c, now) => {
  const ig = c.instagram || {};
  const set = c.removedAt ? '' : `<br><button class="text-button" data-act="ig-set" data-user="${esc(c.username)}" data-ig="${esc(ig.handle || '')}">${ig.handle ? 'Change' : 'Add'}</button>`;
  if (!ig.handle) return `<span class="muted">—</span>${set}`;
  const state = ig.error ? `<small class="warn-text">${esc(ig.error.replace('_', ' '))}</small>` : ig.latest?.lastPostAt ? `<small class="muted">posted ${rel(ig.latest.lastPostAt, now)}</small>` : '<small class="muted">not scanned yet</small>';
  return `<a href="${igProfile(ig.handle)}" target="_blank" rel="noopener">@${esc(ig.handle)}</a><br>${state}${set}`;
};

export function clippersAdmin(list, now = Date.now()) {
  const live = list.filter(c => !c.removedAt), removed = list.filter(c => c.removedAt);
  const lost = live.filter(c => c.access.status === 'lost').length;
  const row = c => {
    const a = c.access, r = a.reason;
    const due = a.status !== 'active' ? '—' : a.excusedUntil ? `excused till ${esc(date(a.excusedUntil))}` : Date.parse(a.dueAt) > now ? rel(a.dueAt, now) : '<b class="warn-text">overdue</b>';
    const acts = c.removedAt ? '' : [
      a.status === 'active' ? `<button class="text-button" data-act="take" data-user="${esc(c.username)}">Take access</button>` : `<button class="text-button" data-act="give" data-user="${esc(c.username)}">Give access back</button>`,
      r ? `<button class="text-button" data-act="reason-turn-down" data-id="${esc(r.id)}">Turn down reason</button>` : '',
      c.email ? `<button class="text-button" data-act="welcome" data-user="${esc(c.username)}">Mail code again</button>` : '',
      `<button class="text-button danger" data-act="remove" data-user="${esc(c.username)}">Remove</button>`,
    ].join('');
    const handle = c.tiktok || c.username;
    const scan = !c.lastScanError ? ''
      : c.lastScanError === 'not_found' ? `<br><small class="warn-text">TikTok has no @${esc(handle)}</small> <button class="text-button" data-act="tiktok-set" data-user="${esc(c.username)}" data-tiktok="${esc(handle)}">Fix</button>`
      : `<br><small class="error">scan: ${esc(c.lastScanError)}</small>`;
    return `<tr><td><a class="user" href="${profileHash(c.username)}"><b>@${esc(c.username)}</b></a> <a class="muted" href="${profile(handle)}" target="_blank" rel="noopener" title="TikTok profile">↗</a>${handle !== c.username ? `<br><small class="muted">TikTok @${esc(handle)}</small>` : ''}${c.email ? `<br><small class="muted">${esc(c.email)}</small>` : ''}${c.welcome ? `<br><small class="${c.welcome === 'sent' ? 'ok-text' : 'warn-text'}">code mail: ${esc(c.welcome)}</small>` : ''}${scan}</td>
<td>${igCell(c, now)}</td>
<td class="mono">${esc(a.code || '—')}</td><td>${statusCell(c.removedAt ? { status: 'removed' } : a)}</td>
<td class="n">${num(c.views)}${c.stats ? `<br><small class="muted">${num(c.stats.sinceJoining)} posts · ${num(c.stats.shredboundSinceJoining)} Shredbound</small>` : ''}</td>
<td>${a.lastVideoAt ? rel(a.lastVideoAt, now) : 'none'}</td><td>${a.lastPlayedAt ? rel(a.lastPlayedAt, now) : 'never'}</td><td>${due}</td>
<td class="reason-cell">${r ? `${esc(r.reason)}<br><small class="muted">until ${esc(date(r.until))}</small>` : '—'}</td>
<td class="n">${a.devices}</td><td class="actions">${acts}</td></tr>`;
  };
  return `<section aria-labelledby="cl"><div class="section-head"><h1 id="cl">Clippers</h1><span class="eyebrow">${live.length} active · ${lost} lost access</span></div>
<p class="note">Click a clipper for their profile: total views and every post with its own numbers. The scan reads their TikTok and Instagram every 2 hours; at 17:00 UTC each day it also takes the game code of anyone who played without posting on either for 3 days, unless they gave a reason.</p>
${live.length ? `<div class="scroll"><table class="admin"><thead><tr><th>Clipper</th><th>Instagram</th><th>Game code</th><th>Status</th><th class="n">Views</th><th>Last video</th><th>Last played</th><th>Next video due</th><th>Reason</th><th class="n">Devices</th><th></th></tr></thead><tbody>${live.map(row).join('')}</tbody></table></div>` : '<p class="empty">Nobody has joined yet.</p>'}
${removed.length ? `<details class="all"><summary>Removed (${removed.length})</summary><div class="scroll"><table class="admin"><tbody>${removed.map(row).join('')}</tbody></table></div></details>` : ''}</section>`;
}

// ------------------------------------------------------------------ owner: playtesters and buyers

const money = (cents, cur) => (cents == null ? '—' : new Intl.NumberFormat('en-US', { style: 'currency', currency: (cur || 'usd').toUpperCase() }).format(cents / 100));

// Everyone with a game code who is not a clipper: buyers (added by themselves when they pay)
// and playtest codes made by hand. The 3-day rule never touches them.
export function playtestersAdmin(list, now = Date.now()) {
  const active = list.filter(p => p.active), off = list.filter(p => !p.active);
  const buyers = active.filter(p => p.type === 'buyer').length;
  const row = p => `<tr><td><b>${esc(p.buyer?.name || p.name)}</b>${p.buyer?.email ? `<br><small class="muted">${esc(p.buyer.email)}</small>` : ''}</td>
<td><span class="pill ${p.type === 'buyer' ? 'upcoming' : 'ok'}">${p.type === 'buyer' ? 'Bought' : 'Playtester'}</span></td>
<td class="mono">${esc(p.code || '—')}</td>
<td>${p.gameNames.length ? p.gameNames.map(esc).join(', ') : '<span class="muted">not yet</span>'}</td>
<td>${p.buyer ? `${money(p.buyer.amount, p.buyer.currency)}<br><small class="muted">${esc(date(p.buyer.paidAt))}${p.buyer.country ? ' · ' + esc(p.buyer.country) : ''}</small>` : '—'}</td>
<td>${p.buyer?.checkout ? '<span class="ok-text">Checkout</span>' : p.buyer ? (p.buyer.mail === 'sent' ? '<span class="ok-text">Email sent</span>' : `<span class="warn-text">Email ${esc(p.buyer.mail)}</span>`) : '—'}</td>
<td class="n">${p.devices}${p.maxDevices ? ` / ${p.maxDevices}` : ''}</td>
<td>${p.lastSeen ? rel(p.lastSeen, now) : 'never'}</td>
<td class="actions">${p.active ? `<button class="text-button danger" data-act="code-off" data-id="${esc(p.id)}">Take access</button>` : `<button class="text-button" data-act="code-on" data-id="${esc(p.id)}">Give access back</button>`}</td></tr>`;
  const table = rows => `<div class="scroll"><table class="admin"><thead><tr><th>Who</th><th>Type</th><th>Game code</th><th>In-game name</th><th>Paid</th><th>Code delivery</th><th class="n">Devices</th><th>Last seen</th><th></th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>`;
  return `<section aria-labelledby="pt"><div class="section-head"><h1 id="pt">Playtesters</h1><span class="eyebrow">${active.length} with access · ${buyers} bought</span></div>
<p class="note">Paid Shredbound orders appear here with the buyer’s checkout email, personal game code and delivery method.</p>
${active.length ? table(active) : '<p class="empty">Nobody yet.</p>'}
${off.length ? `<details class="all"><summary>No access (${off.length})</summary>${table(off)}</details>` : ''}</section>`;
}

// ------------------------------------------------------------------ appeals

// A clipper who lost access writes why; the owner decides in the Appeals tab.
function appealForm(a) {
  if (a.appeal?.status === 'pending') return `<p class="note">Your appeal is sent. You get a mail when it is approved.</p>`;
  return `<form id="appeal" class="stack reason-form"><label>Your appeal<textarea name="message" maxlength="1000" required minlength="3" placeholder="Why should you get access back? Links to your Shredbound videos help."></textarea></label><button class="primary" type="submit">Send appeal</button></form>`;
}

// Owner only: appeals from clippers who lost access. Approve gives access back (their 3 days
// restart) and mails them; Reject keeps it taken.
export function appealsAdmin(list, now = Date.now()) {
  const pending = list.filter(a => a.status === 'pending'), done = list.filter(a => a.status !== 'pending');
  const row = a => `<tr><td><a href="#clipper/${encodeURIComponent(a.username)}">@${esc(a.username)}</a></td><td class="reason-cell">${esc(a.message)}</td><td>${rel(a.createdAt, now)}</td>
<td class="actions">${a.status === 'pending' ? `<button class="primary small" data-act="appeal-yes" data-id="${esc(a.id)}">Approve</button><button class="text-button danger" data-act="appeal-no" data-id="${esc(a.id)}">Reject</button>` : `<span class="pill ${a.status === 'approved' ? 'ok' : 'bad'}">${esc(a.status)}</span>`}</td></tr>`;
  const table = rows => `<div class="scroll"><table class="admin"><thead><tr><th>Clipper</th><th>Appeal</th><th>Sent</th><th></th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>`;
  return `<section aria-labelledby="apl"><div class="section-head"><h1 id="apl">Appeals</h1><span class="eyebrow">${pending.length} waiting</span></div>
<p class="note">Clippers who lost game access for not posting about Shredbound. Approve gives their access back and their 3 days start again.</p>
${pending.length ? table(pending) : '<p class="empty">No appeals waiting.</p>'}
${done.length ? `<details class="all"><summary>Decided (${done.length})</summary>${table(done)}</details>` : ''}</section>`;
}

// ------------------------------------------------------------------ owner: applications

// Who applied with the clipper code. Approve makes their game code and mails it with the
// dashboard link and the home-screen steps; Reject turns them down (they cannot apply again).
export function applicationsAdmin(list, now = Date.now()) {
  const pending = list.filter(a => a.status === 'pending'), rejected = list.filter(a => a.status === 'rejected');
  const row = a => `<tr><td><a href="${profile(a.username)}" target="_blank" rel="noopener">@${esc(a.username)}</a></td><td>${esc(a.email || '—')}</td><td>${a.appliedAt ? rel(a.appliedAt, now) : '—'}</td>
<td class="actions">${a.status === 'pending' ? `<button class="primary small" data-act="approve" data-user="${esc(a.username)}">Approve</button><button class="text-button danger" data-act="reject" data-user="${esc(a.username)}">Reject</button>` : ''}</td></tr>`;
  const table = rows => `<div class="scroll"><table class="admin"><thead><tr><th>TikTok</th><th>Email</th><th>Applied</th><th></th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>`;
  return `<section aria-labelledby="ap"><div class="section-head"><h1 id="ap">Applications</h1><span class="eyebrow">${pending.length} waiting</span></div>
<p class="note">Approve sends them a mail: they're approved, their own game code, the dashboard link and how to add it to the iPhone home screen.</p>
${pending.length ? table(pending) : '<p class="empty">No applications waiting.</p>'}
${rejected.length ? `<details class="all"><summary>Rejected (${rejected.length})</summary>${table(rejected)}</details>` : ''}</section>`;
}

// ------------------------------------------------------------------ login

export const joinForm = (error = '') => `<section class="join" aria-labelledby="join-title"><div><p class="eyebrow">Shredbound clippers</p><h1 id="join-title">Clipper dashboard</h1></div>
<form id="join" novalidate><label>Your code <span class="muted">(leave empty to apply)</span><input name="code" type="password" autocomplete="off" autocapitalize="none" spellcheck="false"></label><label>TikTok username<input name="username" placeholder="@yourname" autocomplete="off" autocapitalize="none" spellcheck="false"></label><label>Email <span class="muted">(first time: we mail you when you're approved)</span><input name="email" type="email" placeholder="you@mail.com" autocomplete="email" autocapitalize="none" spellcheck="false"></label><p class="hint muted">First time? Leave the code empty and apply with your TikTok username and your email. When you're approved, your own code comes by mail, and that code is all you need after that.</p><p class="error" id="join-error">${esc(error)}</p><button class="primary" type="submit">Enter</button></form>
<p class="muted">Your public TikTok profile (and Instagram, if you add it) is read once a day: followers, likes, views and when you last posted. Nothing is posted or changed.</p></section>`;
