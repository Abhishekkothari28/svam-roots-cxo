// Construction updates: the videos in SVAM's YouTube playlist, newest first, as JSON for rp/construction.js.
// No API key and no paid service. Order of sources:
//   1. the public playlist page (all videos, up to about 100, in the playlist's own order),
//   2. the playlist RSS feed (only the latest 15),
//   3. rp/construction.json, a copy saved with the site, so the section is never empty.
// Only the one playlist below is served (this is not an open proxy). Vercel caches the answer for 6 hours,
// so a new video in the playlist shows on the page within about 6 hours, with no redeploy.
import fs from 'node:fs/promises';
import path from 'node:path';

export const PLAYLISTS = ['PLvPR3SXFNmj2v6Fp_zR1KyZ5ZJzryqUXY'];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// "... Time Lapse | Week 3  - Jan 2026" -> { label: "January 2026", sub: "Week 3", key: 2026*1000+1*10+3 }
// "... Timelapse June - Sept 2026"      -> { label: "June to September 2026", key by the last month }
export function monthOf(title, published) {
  const t = String(title || '').replace(/\s+/g, ' ');
  const mon = (w) => MONTHS.indexOf(String(w).slice(0, 3).toLowerCase());
  const re = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\b/gi;
  const ms = [...t.matchAll(re)].map((m) => mon(m[1]));
  const yr = (t.match(/\b(20\d\d)\b/) || [])[1];
  const wk = (t.match(/\bweek[\s-]*(\d)\b/i) || [])[1];
  if (ms.length && yr) {
    const a = ms[0], b = ms[ms.length - 1];
    const label = (a !== b ? FULL[a] + ' to ' + FULL[b] : FULL[b]) + ' ' + yr;
    return { label, sub: wk ? 'Week ' + wk : '', key: Number(yr) * 1000 + (b + 1) * 10 + Number(wk || 9) };
  }
  if (published) { const d = new Date(published); if (!isNaN(d)) return { label: FULL[d.getUTCMonth()] + ' ' + d.getUTCFullYear(), sub: '', key: d.getUTCFullYear() * 1000 + (d.getUTCMonth() + 1) * 10 + 9 }; }
  return { label: '', sub: '', key: 0 };
}

function finish(items, source) {
  const seen = new Set();
  const list = items.filter((v) => /^[\w-]{11}$/.test(v.id) && !seen.has(v.id) && seen.add(v.id))
    .map((v, i) => ({ ...v, ...monthOf(v.title, v.published), order: i }));
  // newest first by the month in the title; the playlist's own order breaks ties
  list.sort((a, b) => (b.key - a.key) || (a.order - b.order));
  return { source, count: list.length, videos: list.map(({ id, title, label, sub, len }) => ({ id, title, label, sub, len: len || '' })) };
}

async function fromPage(list) {
  const r = await fetch('https://www.youtube.com/playlist?list=' + list + '&hl=en', { headers: { 'user-agent': UA, 'accept-language': 'en' } });
  if (!r.ok) throw new Error('page ' + r.status);
  const h = await r.text();
  const m = h.match(/var ytInitialData = (\{.*?\});<\/script>/s);
  if (!m) throw new Error('no data');
  const out = [];
  (function walk(o) {
    if (!o || typeof o !== 'object') return;
    const l = o.lockupViewModel, p = o.playlistVideoRenderer;
    if (l && l.contentId && l.metadata) {
      const s = JSON.stringify(l);
      out.push({ id: l.contentId, title: l.metadata.lockupMetadataViewModel?.title?.content || '', len: (s.match(/"text":"(\d+:\d\d(?::\d\d)?)"/) || [])[1] });
      return;
    }
    if (p && p.videoId) { out.push({ id: p.videoId, title: p.title?.runs?.[0]?.text || p.title?.simpleText || '', len: p.lengthText?.simpleText }); return; }
    for (const k in o) walk(o[k]);
  })(JSON.parse(m[1]));
  if (!out.length) throw new Error('no videos');
  return out;
}

async function fromFeed(list) {
  const r = await fetch('https://www.youtube.com/feeds/videos.xml?playlist_id=' + list, { headers: { 'user-agent': UA } });
  if (!r.ok) throw new Error('feed ' + r.status);
  const x = await r.text();
  const un = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  return [...x.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
    id: (e.match(/<yt:videoId>([^<]+)/) || [])[1], title: un((e.match(/<title>([^<]*)/) || [])[1] || ''), published: (e.match(/<published>([^<]+)/) || [])[1],
  }));
}

async function fromCopy(root) {
  const j = JSON.parse(await fs.readFile(path.join(root, 'rp', 'construction.json'), 'utf8'));
  return j.videos || [];
}

export async function getPlaylist(list, root) {
  if (!PLAYLISTS.includes(list)) list = PLAYLISTS[0];
  try { return finish(await fromPage(list), 'playlist'); } catch (e) { /* fall through */ }
  try { return finish(await fromFeed(list), 'feed'); } catch (e) { /* fall through */ }
  return finish(await fromCopy(root), 'copy');
}

export default async function handler(req, res) {
  try {
    const data = await getPlaylist(String(req.query.list || ''), process.cwd());
    res.setHeader('Cache-Control', data.source === 'copy' ? 'public, s-maxage=600' : 'public, max-age=1800, s-maxage=21600, stale-while-revalidate=86400');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.status(200).send(JSON.stringify(data));
  } catch (e) {
    res.status(502).json({ error: 'Could not load the construction videos' });
  }
}
