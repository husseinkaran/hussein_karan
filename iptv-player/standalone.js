// Replaces the server in the single-file version: channels live in this browser's IndexedDB.
const DB = new Promise((ok, no) => {
  const r = indexedDB.open('cobra-tv', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const kv = async (mode, job) => {
  const db = await DB;
  return new Promise((ok, no) => {
    const t = db.transaction('kv', mode), q = job(t.objectStore('kv'));
    t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(new Error('المتصفح ما كدر يحفظ القنوات.'));
  });
};
const save = () => kv('readwrite', s => s.put(lib, 'lib'));
let lib = null;
const isHttp = u => { try { return /^https?:$/.test(new URL(u).protocol); } catch { return false; } };
const absolute = (u, base) => { try { return new URL(u, base || undefined).href; } catch { return ''; } };
function kindOf(u) {
  const p = new URL(u).pathname.toLowerCase();
  return /\.m3u8?$/.test(p) ? 'hls' : /\.(mp4|mkv|avi|mov|m4v|webm|mp3|aac)$/.test(p) ? 'file' : 'ts';
}
function hlsVariant(u) {
  const x = new URL(u), m = x.pathname.match(/^\/(?:live\/)?([^/]+)\/([^/]+)\/(\d+)(?:\.ts)?$/);
  if (!m) return '';
  x.pathname = `/live/${m[1]}/${m[2]}/${m[3]}.m3u8`; return x.href;
}
function parseM3u(text, base) {
  const out = [], seen = new Map(); let attrs = null, title = '', group = '';
  for (let line of text.split(/\r?\n/)) {
    line = line.replace(/^\ufeff/, '').trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) {
      let quoted = false, i = 0;
      for (; i < line.length; i++) { if (line[i] === '"') quoted = !quoted; else if (line[i] === ',' && !quoted) break; }
      attrs = Object.fromEntries([...line.slice(0, i).matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
      title = line.slice(i + 1).trim(); continue;
    }
    if (line.startsWith('#EXTGRP:')) { group = line.slice(8).trim(); continue; }
    if (line[0] === '#') continue;
    const url = attrs ? absolute(line, base) : line;
    if (isHttp(url)) {
      const a = attrs || {}, name = title || a['tvg-name'] || 'قناة ' + (out.length + 1);
      const key = name + '/' + new URL(url).pathname.split('/').pop(), n = (seen.get(key) || 0) + 1;
      seen.set(key, n);
      out.push({id: n > 1 ? key + '#' + n : key, name, group: a['group-title'] || group || 'بدون تصنيف',
        logo: isHttp(a['tvg-logo']) ? a['tvg-logo'] : '', kind: kindOf(url), url, hls: !!hlsVariant(url)});
    }
    attrs = null; title = group = '';
  }
  return out;
}
function parseManual(text) {
  if (text.includes('#EXTINF')) return parseM3u(text);
  const m3u = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    if (!raw.trim()) return;
    const [name, url, group = '', logo = ''] = raw.split('|').map(x => x.trim().replaceAll('"', "'"));
    if (!name || !isHttp(url)) throw new Error(`السطر ${i + 1} لازم يكون: الاسم | الرابط`);
    m3u.push(`#EXTINF:-1 group-title="${group}" tvg-logo="${logo}",${name}`, url);
  });
  return parseM3u(m3u.join('\n'));
}
async function replaceAll(channels, source) {
  if (!channels.length) throw new Error('ما لكيت قنوات. تأكد انها قائمة M3U.');
  const old = lib;
  lib = {channels, source, favorites: old.favorites};
  try { await save(); } catch (e) { lib = old; throw e; }
}
async function api(path, body) {
  lib ||= await kv('readonly', s => s.get('lib')) || {channels: [], source: '', favorites: []};
  const [route, qs] = path.split('?'), q = new URLSearchParams(qs);
  if (route === '/api/state') {
    const groups = new Map();
    for (const c of lib.channels) groups.set(c.group, (groups.get(c.group) || 0) + 1);
    return {ready: !!lib.channels.length, host: lib.source && new URL(lib.source).hostname, count: lib.channels.length,
      groups: [...groups].map(([name, count]) => ({name, count}))};
  }
  if (route === '/api/channels') {
    const favs = new Set(lib.favorites), words = q.get('q').toLowerCase().split(/\s+/).filter(Boolean), offset = +q.get('offset');
    let hits = lib.channels.filter(c => (!q.get('group') || c.group === q.get('group')) && (q.get('fav') !== '1' || favs.has(c.id))
      && words.every(w => c.name.toLowerCase().includes(w)));
    if (q.get('home') === '1') hits = hits.sort((a, b) => favs.has(b.id) - favs.has(a.id)).slice(0, 10);
    return {total: hits.length, items: hits.slice(offset, offset + 100).map(c => ({...c, fav: favs.has(c.id)}))};
  }
  if (route === '/api/favorite') {
    lib.favorites = lib.favorites.filter(f => f !== body.id).concat(body.on ? body.id : []);
    return save();
  }
  if (route === '/api/clear') { lib = {channels: [], source: '', favorites: []}; return save(); }
  if (route === '/api/manual') return replaceAll(parseManual(body.text), '');
  const url = body.url || lib.source;
  if (!isHttp(url)) throw new Error('الرابط لازم يبدي بـ http أو https');
  let r;
  try { r = await fetch(url, {referrerPolicy: 'no-referrer'}); }
  catch { throw new Error('المتصفح ما كدر يقرأ الرابط، لأن أغلب المزوّدين يمنعون القراءة من صفحة ويب. افتح الرابط بالمتصفح حتى ينزل ملف القائمة، وبعدها اختاره من «ملف M3U».'); }
  if (!r.ok) throw new Error('سيرفر المزوّد رجّع خطأ ' + r.status);
  return replaceAll(parseM3u(await r.text(), r.url), url);
}
