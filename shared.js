/* Shared by Cami's Travels and Restaurant recommendations. Keep both copies the same. */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const count = (x, one, many = one + 's') => x + ' ' + (x === 1 ? one : many);
const when = d => new Date(+d.slice(0, 4), +d.slice(5, 7) - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const goodMonth = m => /^\d{4}-(0[1-9]|1[0-2])$/.test(m);

/* ---------- database ---------- */
const db = supabase.createClient(CONFIG.url, CONFIG.key);
const ok = ({ data, error }) => { if (error) throw error; return data; };
const TABLES = ['cities', 'trips', 'places', 'tips', 'restaurants', 'reviews', 'photos'];
let owner = false;

/* Supabase returns at most 1,000 rows at a time, so ask until there are no more. */
async function readAll(table) {
  const cols = table === 'photos' && !owner ? 'id,place_id,review_id,position,path,thumb_path,alt' : '*';
  const rows = [];
  for (;;) {
    const part = ok(await db.from(table).select(cols).order('id').range(rows.length, rows.length + 999));
    rows.push(...part);
    if (part.length < 1000) return rows;
  }
}
async function loadAll() {
  const { data } = await db.auth.getSession();
  owner = data.session ? ok(await db.rpc('am_i_owner')) === true : false;
  return Object.fromEntries(await Promise.all(TABLES.map(async t => [t, await readAll(t)])));
}
async function login(email, password) {
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw new Error(/invalid/i.test(error.message) ? 'That email and password don’t match.' : 'Login didn’t work. ' + error.message);
  if (ok(await db.rpc('am_i_owner')) !== true) { await db.auth.signOut(); throw new Error('This account can’t publish here.'); }
}
const explain = e => /fetch|network/i.test(e?.message) ? 'There’s no connection right now. Try again in a moment.' : e?.message || 'Something went wrong. Try again.';

/* ---------- photos ---------- */
const photoUrl = path => /^blob:/.test(path) ? path : `${CONFIG.url}/storage/v1/object/public/photos/${path}`;
const thumbUrl = p => photoUrl(p.thumb_path);
const draw = (im, max, q) => new Promise((yes, no) => {
  const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  c.toBlob(b => b ? yes(b) : no(new Error('One photo could not be prepared.')), 'image/jpeg', q);
});
/* Makes the photo smaller. Redrawing it also removes the location and other hidden data. */
async function preparePhoto(file) {
  let im;
  try { im = await createImageBitmap(file); } catch { throw new Error('One photo could not be opened. Try a JPG or PNG.'); }
  let full = await draw(im, 1600, .78);
  if (full.size > 450000) full = await draw(im, 1400, .66);
  if (full.size > 1000000) full = await draw(im, 1000, .6);
  const thumb = await draw(im, 420, .7);
  im.close();
  return { full, thumb, path: URL.createObjectURL(full), thumb_path: URL.createObjectURL(thumb), alt: '', bytes: full.size + thumb.size };
}
const removeFiles = async photos => { if (photos.length) await db.storage.from('photos').remove(photos.flatMap(p => [p.path, p.thumb_path])); };
/* Uploads the new photos, saves everything, then clears files that are no longer used. */
async function saveWithPhotos(photos, before, folder, save) {
  const list = [], added = [];
  try {
    for (const p of photos) {
      if (!p.full) { list.push(p); continue; }
      const id = crypto.randomUUID(), row = { path: `${folder}/${id}.jpg`, thumb_path: `${folder}/${id}-small.jpg`, alt: p.alt, bytes: p.bytes };
      added.push(row);
      for (const [path, blob] of [[row.path, p.full], [row.thumb_path, p.thumb]])
        ok(await db.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }));
      list.push(row);
    }
    const id = await save(list.map(({ path, thumb_path, alt, bytes }) => ({ path, thumb_path, alt, bytes })));
    const kept = new Set(list.map(p => p.path));
    removeFiles(before.filter(p => !kept.has(p.path))).catch(() => {});
    return id;
  } catch (e) { removeFiles(added).catch(() => {}); throw e; }
}

/* ---------- owner tools ---------- */
const LIMIT = 1e9;
function ownerBox(tables) {
  if (!owner) return '<p class="note"><button class="back" data-a="login">Owner login</button></p>';
  const used = tables.photos.reduce((a, p) => a + (p.bytes || 0), 0), pct = used / LIMIT * 100;
  return `<section class="owner"><h2>Only you see this</h2><p>Photos: ${Math.round(used / 1e6)} MB of 1 GB used, in both apps.</p>
  ${pct >= 80 ? '<p class="err">You’re close to the free limit. Delete some photos before adding more.</p>' : ''}
  <div class="acts"><button class="btn" data-a="download">Download my data</button><button class="btn" data-a="logout">Log out</button></div></section>`;
}
function downloadData(tables) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(tables, null, 2)], { type: 'application/json' }));
  a.download = `my-data-${thisMonth()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const loginForm = err => `<button class="back" data-a="home">Home</button><h1>Owner login</h1><form id="loginform" novalidate>
  <label for="email">Email</label><input id="email" type="email" autocomplete="username"><label for="pass">Password</label><input id="pass" type="password" autocomplete="current-password">
  <p class="err" role="alert">${esc(err)}</p><button class="btn go">Log in</button></form>`;

/* ---------- finding places: OpenStreetMap, one search per second, only on a tap ---------- */
let lastFind = 0;
async function findPlaces(q) {
  const wait = lastFind + 1100 - Date.now(); lastFind = Date.now() + Math.max(0, wait);
  if (wait > 0) await new Promise(r => setTimeout(r, wait));
  const r = await fetch('https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ q, format: 'jsonv2', limit: 5, addressdetails: 1, 'accept-language': 'en' }));
  if (!r.ok) throw new Error('The map search isn’t answering. Try again in a moment.');
  return (await r.json()).map(x => { const a = x.address || {};
    const city = a.city || a.town || a.village || a.municipality || a.county || x.name;
    /* a small place, such as a hamlet, keeps its own name instead of its municipality's */
    return { label: x.display_name, name: x.name, city, place: ['place', 'boundary'].includes(x.category) && x.name || city, country: a.country || '', lat: +(+x.lat).toFixed(5), lng: +(+x.lon).toFixed(5) }; });
}

/* ---------- map: our colors from far away, OpenStreetMap streets up close ---------- */
const STREETS = 9;
const css = v => { const e = document.createElement('i'); e.style.color = `var(${v})`; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; };
const streets = () => L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { minZoom: STREETS, maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>' });
const geo = topojson.feature(WORLD, WORLD.objects.countries);
/* join shapes that cross the 180° line, so no edge is drawn across the whole map */
geo.features.forEach(f => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).forEach(p => p.forEach(q => {
  let k = 0, hit = false;
  for (let i = 1; i < q.length; i++) { const d = q[i][0] + k - q[i - 1][0]; if (d > 180) { k -= 360; hit = true; } else if (d < -180) { k += 360; hit = true; } q[i][0] += k; }
  if (hit && q.reduce((a, c) => a + c[0], 0) < 0) q.forEach(c => c[0] += 360);
})));
function baseMap(id) {
  const map = L.map(id, { zoomControl: false, minZoom: .5, maxZoom: 18, zoomSnap: .25, maxBounds: [[-75, -200], [86, 200]], maxBoundsViscosity: .8 }).setView([25, 12], 1.5);
  map.attributionControl.setPrefix(false);
  const land = L.geoJSON(geo, { renderer: L.canvas({ padding: .4 }), interactive: false }).addTo(map), tiles = streets().addTo(map);
  const paint = () => { const near = map.getZoom() >= STREETS; land.setStyle({ fillColor: css('--land'), fillOpacity: near ? 0 : 1, color: css('--edge'), weight: 1, opacity: near ? 0 : 1 }); $(id).classList.toggle('streets', near); };
  map.on('zoomend', paint); paint();
  new MutationObserver(paint).observe(document.documentElement, { attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', paint);
  return map;
}

/* ---------- short messages ---------- */
let toastTimer;
const toast = m => { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 5000); };
