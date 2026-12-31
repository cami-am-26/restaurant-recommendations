/* Restaurant recommendations */
let tables = null, posts = [], travelPlaces = new Map(), st = { v: 'home', tab: 'home', sort: 'new', city: '', q: '', id: 0, pick: [] }, form = null, err = '', busy = false, armed = false, mini = null;

/* ---------- data ---------- */
async function load() {
  tables = await loadAll();
  const city = Object.fromEntries(tables.cities.map(c => [c.id, c])), rest = Object.fromEntries(tables.restaurants.map(r => [r.id, r])), pics = {};
  tables.photos.forEach(p => p.review_id && (pics[p.review_id] ??= []).push(p));
  posts = tables.reviews.map(v => { const r = rest[v.restaurant_id], c = city[r.city_id];
    return { id: v.id, rid: r.id, cityId: c.id, name: r.name, city: c.name, country: c.country, cityLat: c.lat, cityLng: c.lng, lat: r.lat, lng: r.lng, maps: r.google_maps_url || '', date: v.month.slice(0, 7), score: v.rating, note: v.note, pics: (pics[v.id] || []).sort((a, b) => a.position - b.position) }; });
  travelPlaces = new Map(tables.places.map(p => [p.city_id, p.id]));
}
const get = id => posts.find(p => p.id === id);
const byDate = (a, b) => b.date.localeCompare(a.date) || b.id - a.id, byBest = (a, b) => b.score - a.score || byDate(a, b);
const shown = () => { const q = norm(st.q); return posts.filter(p => (!st.city || p.cityId === st.city) && (!q || [p.name, p.city, p.country, p.note].some(x => norm(x).includes(q)))).sort(st.sort === 'best' ? byBest : byDate); };

/* ---------- screens ---------- */
const duo = (p, small) => `<div class="duo">${p.pics.length ? p.pics.map((x, i) => `<img src="${esc(small ? thumbUrl(x) : photoUrl(x.path))}" alt="${small ? '' : esc(x.alt || `${p.name}, photo ${i + 1}`)}" loading="lazy">`).join('') : '<div class="none">No photo</div>'}</div>`;
const rate = p => `<span class="rate" aria-label="${p.score} out of 7">${p.score}<small>/7</small></span>`;
const bar = p => `<div class="bar" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7].map(i => `<i class="${i <= p.score ? 'on' : ''}"></i>`).join('')}</div>`;
const card = p => `<button class="post" data-open="${p.id}">${duo(p)}<div class="txt"><div><h2>${esc(p.name)}</h2><span class="mut">${esc(p.city)}, ${when(p.date)}</span></div>${rate(p)}${bar(p)}${p.note ? `<p>${esc(p.note)}</p>` : ''}</div></button>`;
const row = p => `<button class="row" data-open="${p.id}">${duo(p, true)}<span><h3>${esc(p.name)}</h3><span class="mut">${esc(p.city)}, ${when(p.date)}</span></span>${rate(p)}</button>`;
const none = '<div class="box" style="margin-top:16px"><h2>The first review is on its way</h2><p class="mut">Soon you’ll find restaurants, photos and ratings here.</p></div>';
const list = () => { const ps = shown(); return ps.length ? ps.map(card).join('') : posts.length ? '<div class="box"><h2>Nothing here yet</h2><p class="mut">Try another restaurant, city or dish.</p></div>' : none; };
const V = {
  home: () => { const uniq = f => new Set(posts.map(f)).size, spots = uniq(p => p.rid), cs = uniq(p => p.cityId), ks = uniq(p => p.country), tally = [0, 1, 2, 3, 4, 5, 6, 7].map(i => posts.filter(p => p.score === i).length), max = Math.max(1, ...tally), avg = posts.reduce((a, p) => a + p.score, 0) / (posts.length || 1);
    return `<h1>Restaurant recommendations</h1><div class="stats">${[[spots, 'restaurant', 'restaurants'], [cs, 'city', 'cities'], [ks, 'country', 'countries']].map(([v, a, b]) => `<div><b>${v}</b><span>${v === 1 ? a : b}</span></div>`).join('')}</div>
    ${posts.length ? `<section class="sum"><div><b>${avg.toFixed(1)}<small> out of 7</small></b>my average rating</div><div class="dist" role="img" aria-label="Reviews by rating: ${tally.map((c, i) => i + ' out of 7, ' + c).join('; ')}">${tally.map((c, i) => `<div><span>${c || ''}</span><i style="height:${c ? c / max * 64 : 2}px"></i><b>${i}</b></div>`).join('')}</div><p>${count(posts.length, 'review')} by rating, from 0 to 7</p></section>
    ${posts.length > 1 ? `<div class="box"><h2>My favorites</h2>${[...posts].sort(byBest).slice(0, 3).map(row).join('')}</div>` : ''}<h2 style="margin:22px auto 10px">Latest review</h2>${card([...posts].sort(byDate)[0])}` : none}${ownerBox(tables)}`; },
  feed: () => { const cs = [...new Map([...posts].sort(byDate).map(p => [p.cityId, p.city]))];
    return `<h1>Reviews</h1><label class="search" for="q"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6"/><path d="M13 13l5 5"/></svg><input id="q" aria-label="Search" placeholder="Restaurant, city or dish" autocomplete="off" value="${esc(st.q)}"><button class="x" data-a="clear" aria-label="Clear search" ${st.q ? '' : 'hidden'}>×</button></label>
    <div class="chips"><button data-sort="new" aria-pressed="${st.sort === 'new'}">Newest</button><button data-sort="best" aria-pressed="${st.sort === 'best'}">Best first</button>${cs.map(([id, c]) => `<button data-city="${id}" aria-pressed="${st.city === id}">${esc(c)}</button>`).join('')}</div><div id="list">${list()}</div>`; },
  post: () => { const p = get(st.id), more = posts.filter(x => x !== p && x.cityId === p.cityId).sort(byBest), tp = travelPlaces.get(p.cityId);
    return `<div><button class="back" data-a="reviews">All reviews</button></div><article class="post">${duo(p)}<div class="txt"><div><h1>${esc(p.name)}</h1><span class="mut">${esc(p.city)}, ${esc(p.country)}, ${when(p.date)}</span></div>${rate(p)}${bar(p)}${p.note ? `<p>${esc(p.note)}</p>` : ''}</div></article>
    <div class="acts" style="margin-bottom:18px">${/^https:\/\//.test(p.maps) ? `<a class="btn" style="background:var(--card)" href="${esc(p.maps)}" target="_blank" rel="noopener">Open in Google Maps</a>` : ''}<button class="btn" style="background:var(--card)" data-a="onmap">See on the map</button></div>
    ${more.length ? `<div class="box"><h2>More in ${esc(p.city)}</h2>${more.map(row).join('')}</div>` : ''}
    ${CONFIG.travelsUrl && tp ? `<div class="box"><h2>Traveling to ${esc(p.city)}?</h2><p class="mut" style="margin:4px 0 12px">See what to do, see and buy there.</p><a class="btn" href="${esc(CONFIG.travelsUrl)}#/place/${tp}">Open Cami’s Travels</a></div>` : ''}
    ${owner ? `<div class="acts"><button class="btn" style="background:var(--card)" data-a="edit">Edit review</button><button class="btn danger" style="background:var(--card)" data-a="del">${armed ? 'Tap again to delete for good' : 'Delete'}</button></div>` : ''}`; },
  login: () => `<div class="box">${loginForm(err)}</div>`,
  form: () => `<div class="head"><h1>${form.id ? 'Edit review' : 'New review'}</h1><button class="back" data-a="cancel">Cancel</button></div><form id="f" class="box" style="margin-top:14px" novalidate>
    <div class="slots"><div class="duo">${form.pics.map((x, i) => `<div class="pic"><img src="${esc(photoUrl(x.path))}" alt="Photo ${i + 1}"><button type="button" data-a="rmpic" data-i="${i}" aria-label="Remove photo ${i + 1}">×</button></div>`).join('')}${form.pics.length < 2 ? `<label class="slot" for="pics"><span>${form.pics.length ? 'Add a second photo' : 'Add 1 or 2 photos'}</span><span class="mut">${form.pics.length ? 'Optional' : 'They join into one picture'}</span><input id="pics" type="file" accept="image/*" multiple></label>` : ''}</div></div>
    ${form.pics.length > 1 ? '<button type="button" class="back" data-a="swap">Swap sides</button>' : ''}
    <label for="name">Restaurant</label><input id="name" data-f="name" maxlength="160" value="${esc(form.name)}" autocomplete="off" placeholder="Jack’s Wife Freda">
    <div class="two" style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label for="city">City</label><input id="city" data-f="city" value="${esc(form.city)}" autocomplete="off" placeholder="New York"></div><div><label for="country">Country</label><input id="country" data-f="country" value="${esc(form.country)}" autocomplete="off" placeholder="United States"></div></div>
    <button type="button" class="btn" style="margin-top:14px" data-a="find">Find on the map</button>
    ${form.found ? `<ul class="found">${form.found.map((x, i) => `<li><button type="button" data-a="pick" data-i="${i}">${esc(x.label)}</button></li>`).join('')}</ul><p class="mut">${form.found.length ? 'Search by OpenStreetMap' : ''}</p>` : ''}
    ${form.lat == null ? '' : '<div id="mini" aria-label="Restaurant location"></div><p class="mut" style="margin-top:6px">Tap the map or drag the pin to the exact spot.</p>'}
    <label for="maps">Google Maps link <span class="mut">Optional</span></label><input id="maps" type="url" data-f="maps" maxlength="500" value="${esc(form.maps)}" autocomplete="off" placeholder="https://maps.app.goo.gl/…">
    <label for="date">Month and year</label><input id="date" type="month" data-f="date" value="${esc(form.date)}" placeholder="2025-11">
    <fieldset><legend>Rating, 0 to 7</legend><div class="nums">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<label class="${form.score === i ? 'on' : ''}"><input type="radio" name="score" value="${i}" aria-label="${i} out of 7" ${form.score === i ? 'checked' : ''}><span>${i}</span></label>`).join('')}</div></fieldset>
    <label for="note">What did you get? <span class="mut">Optional</span></label><textarea id="note" rows="3" maxlength="200" data-f="note" placeholder="Great food. We got the steak and the limonada.">${esc(form.note)}</textarea>
    <p class="err" role="alert">${esc(err)}</p><button class="btn go" ${busy ? 'disabled' : ''}>${busy ? 'Saving…' : form.id ? 'Save' : 'Post'}</button></form>` };
function render(keep) {
  const f = $('feed'), y = f.scrollTop; mini?.remove(); mini = null; f.innerHTML = V[st.v](); f.scrollTop = keep ? y : 0; $('main').className = st.tab === 'map' ? 'map' : ''; $('add').hidden = !owner || st.v === 'form';
  document.querySelectorAll('[data-tab]').forEach(b => b.dataset.tab === st.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')); sheet(); pins(); if ($('mini')) miniMap();
}
const sheet = () => { const ps = posts.filter(p => st.pick.includes(p.rid)).sort(byBest), s = $('sheet'); s.hidden = !ps.length || st.tab !== 'map'; s.innerHTML = ps.length ? `<div class="head"><h2 style="align-self:center">${esc(st.pick.length === 1 ? ps[0].name : ps[0].city)}</h2><button class="x" data-a="unpick" aria-label="Close">×</button></div>${ps.map(row).join('')}` : ''; };

/* ---------- moving around: each review has its own link ---------- */
const hash = () => st.v === 'post' ? '#/review/' + st.id : st.v === 'feed' ? '#/reviews' : st.v === 'login' ? '#/login' : '#/';
const parse = () => { const [, n, id] = location.hash.split('/'); return n === 'review' && get(+id) ? ['post', { id: +id }] : n === 'reviews' ? ['feed'] : n === 'login' && !owner ? ['login'] : ['home']; };
function show(v, o = {}, push = true) {
  Object.assign(st, { v, tab: v === 'home' ? 'home' : 'feed', pick: [] }, o); err = ''; armed = false; if (v !== 'form') { form = null; if (push && (location.hash || '#/') !== hash()) history.pushState(null, '', hash()); }
  document.title = (v === 'post' ? get(st.id).name + ' · ' : '') + 'Restaurant recommendations'; render();
}
const back = () => tables && show(...parse().concat({}).slice(0, 2), false);
addEventListener('popstate', back); addEventListener('hashchange', back);

/* ---------- map ---------- */
const wide = () => innerWidth >= 860;
const map = baseMap('map');
if (wide()) L.control.zoom({ position: 'bottomright' }).addTo(map);
const fit = (ps, z = 5) => ps.length && map.fitBounds(L.latLngBounds(ps.map(p => [p.lat, p.lng])), { padding: [50, 70], maxZoom: z, animate: false });
const layer = L.layerGroup().addTo(map);
/* one label per restaurant; those too close on screen share one until you zoom in */
function pins() {
  layer.clearLayers(); const gs = [], px = p => map.project([p.lat, p.lng]), latest = [...new Map([...posts].sort(byDate).reverse().map(p => [p.rid, p])).values()];
  latest.sort(byDate).forEach(p => { const g = gs.find(g => { const d = px(g[0]).subtract(px(p)); return Math.abs(d.x) < 74 && Math.abs(d.y) < 34; }); g ? g.push(p) : gs.push([p]); });
  gs.forEach(g => { const one = g.length === 1, t = one ? g[0].score + '/7' : count(g.length, 'place'), ids = g.map(p => p.rid), on = st.v === 'post' && ids.includes(get(st.id)?.rid) || ids.some(i => st.pick.includes(i));
    const m = L.marker([g[0].lat, g[0].lng], { riseOnHover: true, icon: L.divIcon({ className: 'pill ' + (on ? 'on' : ''), html: `<b>${t}</b>`, iconSize: null }) }).addTo(layer);
    m.getElement().setAttribute('aria-label', g.map(p => p.name).join(', ') + ': ' + t);
    m.on('click keypress', e => { if (e.type !== 'click' && e.originalEvent.key !== 'Enter' || st.v === 'form') return;
      if (!one && map.getZoom() < 17) return fit(g, 17); if (wide()) return show('post', { id: g[0].id }); st.pick = ids; render(true); }); });
}
map.on('zoomend', pins); new ResizeObserver(() => map.invalidateSize()).observe($('map'));
function miniMap() {
  mini = L.map('mini', { zoomControl: false, scrollWheelZoom: false }).setView([form.lat, form.lng], form.zoom || 16); mini.attributionControl.setPrefix(false); streets().addTo(mini);
  const f = form, m = L.marker([f.lat, f.lng], { draggable: true, icon: L.divIcon({ className: 'pill', html: '<b>Here</b>', iconSize: null }) }).addTo(mini), move = p => { f.lat = +p.lat.toFixed(6); f.lng = +p.lng.toFixed(6); m.setLatLng(p); };
  mini.on('click', e => move(e.latlng)); m.on('dragend', () => move(m.getLatLng()));
}

/* ---------- owner actions ---------- */
async function cityPoint(f) {
  const known = tables.cities.find(c => norm(c.name) === norm(f.city) && norm(c.country) === norm(f.country)); if (known) return known;
  const hit = await findPlaces(`${f.city}, ${f.country}`).catch(() => []); return hit[0] || { lat: f.lat, lng: f.lng };
}
async function submit() {
  const f = form; if (busy) return;
  err = !f.name.trim() ? 'Add the restaurant.' : !f.city.trim() ? 'Add the city.' : !f.country.trim() ? 'Add the country.' : f.lat == null ? 'Tap Find on the map to place the pin.' : f.maps.trim() && !/^https:\/\//.test(f.maps.trim()) ? 'The Google Maps link should start with https://' : !goodMonth(f.date) ? 'Add the month and year, such as 2025-11.' : f.score == null ? 'Tap a rating from 0 to 7.' : '';
  if (!err) {
    busy = true; render(true);
    try {
      const c = await cityPoint(f);
      const id = await saveWithPhotos(f.pics, f.before, 'food', async photos => ok(await db.rpc('save_review', { r: { id: f.id ?? null, name: f.name.trim(), city: { name: f.city.trim(), country: f.country.trim(), lat: c.lat, lng: c.lng }, lat: f.lat, lng: f.lng, google_maps_url: f.maps.trim(), rating: f.score, note: f.note.trim(), month: f.date + '-01', photos } })));
      busy = false; await load(); show('post', { id, city: '', q: '' }); toast('Review saved'); return;
    } catch (e) { busy = false; err = explain(e); }
  }
  render(true); document.querySelector('.err').scrollIntoView({ block: 'nearest' });
}
const A = {
  new() { form = { name: '', city: '', country: '', lat: null, lng: null, maps: '', date: thisMonth(), score: null, note: '', pics: [], before: [] }; show('form'); },
  edit() { const p = get(st.id); form = { ...p, pics: [...p.pics], before: p.pics }; show('form'); },
  cancel() { const id = form.id; id ? show('post', { id }) : show('feed'); }, home() { show('home'); }, reviews() { show('feed'); }, login() { show('login'); },
  clear() { st.q = ''; render(); $('q').focus(); }, unpick() { st.pick = []; render(true); }, download() { downloadData(tables); },
  onmap() { const p = get(st.id); st.tab = 'map'; st.pick = [p.rid]; render(true); map.invalidateSize(); fit([p], 16); },
  async logout() { await db.auth.signOut(); await load(); show('home'); toast('Logged out'); },
  async find() { const f = form; if (busy) return; if (!f.city.trim()) { err = 'Add the city first.'; return render(true); } err = '';
    try { let l = await findPlaces([f.name, f.city, f.country].filter(x => x.trim()).join(', ')); if (!l.length) { l = await findPlaces([f.city, f.country].filter(x => x.trim()).join(', ')); if (form !== f) return; if (l[0]) { Object.assign(f, { lat: l[0].lat, lng: l[0].lng, country: f.country || l[0].country, zoom: 13, found: null }); err = 'I couldn’t find the restaurant, so the pin is in the middle of the city. Move it to the right spot.'; return render(true); } err = 'Nothing found. Check the city.'; } if (form !== f) return; f.found = l; } catch (e) { err = explain(e); } render(true); },
  pick(i) { const x = form.found[i]; Object.assign(form, { lat: x.lat, lng: x.lng, city: form.city.trim() || x.city, country: x.country || form.country, zoom: 16, found: null }); render(true); },
  rmpic(i) { form.pics.splice(i, 1); render(true); }, swap() { form.pics.reverse(); render(true); },
  async del() { if (busy) return; if (!armed) { armed = true; render(true); return; } const p = get(st.id); busy = true; try { ok(await db.rpc('delete_review', { vid: p.id })); removeFiles(p.pics).catch(() => {}); await load(); show('feed', { city: '' }); toast(p.name + ' deleted'); } catch (e) { armed = false; render(true); toast(explain(e)); } busy = false; } };
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !tables) return; const d = b.dataset;
  if (d.open) { if (st.v !== 'form') show('post', { id: +d.open }); } else if (d.sort) { st.sort = d.sort; render(true); } else if (d.city) { st.city = st.city === +d.city ? '' : +d.city; render(true); }
  else if (d.tab) { if (busy) return; if (d.tab !== 'map') return show(d.tab); if (st.v === 'form') return; st.tab = 'map'; st.pick = []; render(true); map.invalidateSize(); fit(posts, 5); } else if (d.a) A[d.a](d.i); });
$('feed').addEventListener('input', e => { const t = e.target; if (t.id === 'q') { st.q = t.value; document.querySelector('[data-a=clear]').hidden = !st.q; $('list').innerHTML = list(); }
  else if (t.name === 'score') { form.score = +t.value; document.querySelectorAll('.nums label').forEach((l, i) => l.className = i === form.score ? 'on' : ''); } else if (form && t.dataset.f) form[t.dataset.f] = t.value; });
$('feed').addEventListener('change', async e => { if (e.target.id !== 'pics') return; const f = form; err = '';
  for (const file of e.target.files) { if (f.pics.length >= 2) { err = 'Two photos is the maximum, so I kept the first two.'; break; } try { f.pics.push(await preparePhoto(file)); } catch (x) { err = explain(x); } }
  if (form === f) render(true); });
document.addEventListener('submit', async e => { e.preventDefault(); if (e.target.id === 'f') return submit(); const email = $('email').value.trim(), pass = $('pass').value; if (!email || !pass) return;
  try { await login(email, pass); await load(); show('home'); toast('You’re logged in'); } catch (x) { err = explain(x); render(true); $('email').value = email; } });

(async () => { try { await load(); fit(posts, 5); back(); } catch (e) { $('feed').innerHTML = `<h1>Restaurant recommendations</h1><p class="err" role="alert">${esc(explain(e))}</p><button class="btn" onclick="location.reload()">Try again</button>`; } })();
