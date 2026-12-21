/* =====================  CONFIGURE AQUI  ===================== */
const CONFIG = {
  WHATSAPP: '5511967542151',  // país + DDD + número, só dígitos
  ARQUIVO: 'planilha-vertice.xlsx',  // planilha Excel enviada ao repositório, na mesma pasta do index.html
  PLANILHA: '',               // OU o link CSV do Google Planilhas (se preencher, o ARQUIVO é ignorado)
  ATUALIZAR_MIN: 5            // relê a planilha a cada X minutos (0 = desligado)
};
/* ============================================================ */
const FONTE = CONFIG.PLANILHA || CONFIG.ARQUIVO;

/* Imóveis de exemplo: aparecem só enquanto não há planilha ligada */
const IMG = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1000&q=85`;
const DEMO = [
  {id:'1',title:'Casa Jardim',kind:'Casa',deal:'venda',city:'São Paulo',district:'Alto de Pinheiros',price:1850000,area:248,beds:3,suites:2,baths:4,parking:3,condo:0,iptu:0,tag:'Escolha da curadoria',featured:true,isNew:false,photos:[IMG('1600607687920-4e2a09cf159d')],features:['Jardim','Área gourmet'],description:'Uma casa contemporânea, com ambientes integrados, luz natural e uma área externa pensada para receber.'},
  {id:'2',title:'Apartamento Horizonte',kind:'Apartamento',deal:'aluguel',city:'São Paulo',district:'Vila Madalena',price:6800,area:112,beds:2,suites:1,baths:2,parking:2,condo:1400,iptu:0,tag:'Design e localização',featured:false,isNew:true,photos:[IMG('1600210492486-724fe5c67fb0')],features:['Varanda','Portaria 24h'],description:'Apartamento com planta inteligente, varanda e acabamentos contemporâneos, próximo a serviços e mobilidade.'},
  {id:'3',title:'Refúgio das Árvores',kind:'Casa',deal:'venda',city:'São Paulo',district:'Morumbi',price:2390000,area:310,beds:4,suites:3,baths:5,parking:4,condo:0,iptu:0,tag:'Amplitude e privacidade',featured:true,isNew:false,photos:[IMG('1600607687939-ce8a6c25118c')],features:['Piscina','Jardim'],description:'Residência espaçosa cercada por verde, com integração entre sala, jardim e área de convivência.'}
];

/* ===== utilidades ===== */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plain = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const num = (s) => parseFloat(String(s ?? '').replace(/[^\d,]/g, '').replace(',', '.')) || 0;
const money = (n) => n.toLocaleString('pt-BR', {style:'currency', currency:'BRL', maximumFractionDigits:0});
const priceLabel = (p) => p.price ? money(p.price) + (p.deal === 'aluguel' ? '/mês' : '') : 'Consulte';
const dealLabel = (p) => p.deal === 'venda' ? 'À venda' : 'Para alugar';
const place = (p) => [p.district, p.city].filter(Boolean).join(' · ');
const specs = (p) => [p.area && `${p.area} m²`, p.beds && `${p.beds} quartos`, p.parking && `${p.parking} vagas`].filter(Boolean).join(' · ');
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const setHash = (h) => { try { history.replaceState(null, '', h); } catch {} };
const baseUrl = () => location.href.split('#')[0];

function wa(message) {
  const number = CONFIG.WHATSAPP.replace(/\D/g, '');
  if (number === '5511999999999') { alert('Configure o número real do WhatsApp no início do arquivo script.js.'); return; }
  window.open(`https://wa.me/${number}?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
}

/* ===== planilha: leitura e conversão ===== */
function parseCSV(t) {
  const rows = [['']]; let q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i], row = rows[rows.length - 1];
    if (q) { if (c !== '"') row[row.length - 1] += c; else if (t[i + 1] === '"') { row[row.length - 1] += c; i++; } else q = false; }
    else if (c === '"') q = true;
    else if (c === ',') row.push('');
    else if (c === '\n') rows.push(['']);
    else if (c !== '\r') row[row.length - 1] += c;
  }
  return rows;
}
const ALIAS = {codigo:'id', nome:'title', titulo:'title', categoria:'kind', tipo:'kind', negocio:'deal', cidade:'city', bairro:'district', preco:'price', area:'area', aream:'area', aream2:'area', quartos:'beds', suites:'suites', banheiros:'baths', vagas:'parking', condominio:'condo', iptu:'iptu', etiqueta:'tag', destaque:'featured', novo:'isNew', disponivel:'available', descricao:'description', diferenciais:'features'};
const yes = (s) => /^(s|true|verdadeiro|1)/i.test(String(s || '').trim());
const photoUrl = (u) => {
  const m = u.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]+)/);
  return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w1400` : u;
};
function fromRows(allRows) {
  const rows = [...allRows];
  const head = rows.shift().map((h) => { const k = plain(h).replace(/[^a-z0-9]/g, ''); return k.startsWith('foto') ? 'foto' : ALIAS[k] || k; });
  return rows.map((r) => {
    const o = {}, photos = [];
    head.forEach((k, i) => {
      const v = String(r[i] ?? '').trim();
      if (k === 'foto') v.split(/[\s|]+/).filter(Boolean).forEach((u) => photos.push(photoUrl(u)));
      else o[k] = v;
    });
    return {
      id: o.id, title: o.title, kind: o.kind || 'Imóvel', deal: /alug/i.test(o.deal) ? 'aluguel' : 'venda',
      city: o.city || '', district: o.district || '', price: num(o.price), area: num(o.area), beds: num(o.beds),
      suites: num(o.suites), baths: num(o.baths), parking: num(o.parking), condo: num(o.condo), iptu: num(o.iptu),
      tag: o.tag || '', featured: yes(o.featured), isNew: yes(o.isNew), available: !o.available || yes(o.available),
      photos, description: o.description || '', features: (o.features || '').split(';').map((s) => s.trim()).filter(Boolean)
    };
  }).filter((p) => p.id && p.title && p.available);
}

/* ===== estado ===== */
let properties = FONTE ? [] : [...DEMO];
let favorites = new Set(store.get('vertice-fav', []));
let favOnly = false, active = null, gal = 0, loaded = !FONTE, syncedAt = 0;

/* ===== sincronização com a planilha ===== */
const showStatus = (t) => { const e = $('#statusMsg'); e.textContent = t; e.hidden = false; };
function applyList(list, time) {
  properties = list; loaded = true; syncedAt = time;
  $('#statusMsg').hidden = true;
  fillSelect($('#searchKind'), properties.map((p) => p.kind));
  fillSelect($('#advDistrict'), properties.map((p) => p.district));
  render(); openFromHash();
}
const SHEETJS = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
const loadScript = (src) => new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.append(s); });
async function fetchRows() {
  if (CONFIG.PLANILHA) {                                  // Google Planilhas (CSV)
    const r = await fetch(CONFIG.PLANILHA, {cache: 'no-store'});
    if (!r.ok) throw new Error(r.status);
    return parseCSV(await r.text());
  }
  if (!window.XLSX) await loadScript(SHEETJS);            // Excel (.xlsx) do repositório
  const r = await fetch(`${CONFIG.ARQUIVO}?v=${Date.now()}`, {cache: 'no-store'});
  if (!r.ok) throw new Error(r.status);
  const wb = XLSX.read(await r.arrayBuffer(), {type: 'array'});
  return XLSX.utils.sheet_to_json(wb.Sheets['Imóveis'] || wb.Sheets[wb.SheetNames[0]], {header: 1, defval: ''});
}
async function sync() {
  if (!FONTE) return;
  const cache = store.get('vertice-cache', null);
  if (cache && !loaded) applyList(fromRows(cache.rows || parseCSV(cache.csv || '')), cache.t);   // mostra o que já estava salvo, rápido
  else if (!loaded) showStatus('Carregando imóveis…');
  try {
    const rows = await fetchRows();
    store.set('vertice-cache', {t: Date.now(), rows});
    applyList(fromRows(rows), Date.now());
  } catch { if (!loaded) showStatus('Não foi possível carregar os imóveis agora. Atualize a página em instantes.'); }
}

/* ===== busca, filtros e lista ===== */
function fillSelect(sel, values) {
  const cur = sel.value; sel.length = 1;
  [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR')).forEach((v) => sel.add(new Option(v, v)));
  sel.value = [...sel.options].some((o) => o.value === cur) ? cur : sel.options[0].value;
}
function filtered() {
  const q = plain($('#searchText').value).split(/\s+/).filter(Boolean);
  const deal = $('#searchType').value, kind = $('#searchKind').value, dist = $('#advDistrict').value;
  const beds = +$('#advBeds').value || 0, park = +$('#advParking').value || 0;
  const min = num($('#advMin').value), max = num($('#advMax').value), area = num($('#advArea').value);
  const list = properties.filter((p) => {
    const txt = plain([p.title, p.district, p.city, p.kind, p.description, p.features.join(' ')].join(' '));
    return q.every((t) => txt.includes(t)) && (deal === 'todos' || p.deal === deal) && (kind === 'todos' || p.kind === kind)
      && (dist === 'todos' || p.district === dist) && p.beds >= beds && p.parking >= park && p.area >= area
      && (!min || p.price >= min) && (!max || p.price <= max) && (!favOnly || favorites.has(p.id));
  });
  const order = {
    'price-asc': (a, b) => a.price - b.price, 'price-desc': (a, b) => b.price - a.price,
    'area-desc': (a, b) => b.area - a.area, featured: (a, b) => b.featured - a.featured
  };
  return list.sort(order[$('#sortSelect').value] || order.featured);
}
function card(p) {
  const fav = favorites.has(p.id), badge = p.tag || (p.isNew ? 'Novo' : ''), ph = p.photos;
  const slides = ph.length ? `<div class="card-slides">${ph.map((u, i) => `<img src="${esc(u)}" alt="${esc(p.title)} – foto ${i + 1}" decoding="async"${i ? ' loading="lazy"' : ''}>`).join('')}</div>` : '';
  const nav = ph.length > 1 ? `<button class="cs-btn cs-prev" data-slide="-1" type="button" aria-label="Foto anterior">‹</button><button class="cs-btn cs-next" data-slide="1" type="button" aria-label="Próxima foto">›</button><span class="cs-count">1 / ${ph.length}</span>` : '';
  return `<article class="property-card"><div class="property-image" data-open="${esc(p.id)}">${slides}${nav}${badge ? `<span class="property-badge">${esc(badge)}</span>` : ''}<button class="favorite ${fav ? 'active' : ''}" data-favorite="${esc(p.id)}" type="button" aria-label="${fav ? 'Remover dos' : 'Adicionar aos'} favoritos">${fav ? '♥' : '♡'}</button></div><div class="property-meta"><span>${esc(p.kind)}</span><span>${dealLabel(p)}</span></div><h3>${esc(p.title)}</h3><p class="property-location">${esc(place(p))}</p><div class="property-bottom"><div><div class="property-price">${priceLabel(p)}</div><div class="property-details">${specs(p)}</div></div><button class="view-property" data-open="${esc(p.id)}">Ver detalhes ↗</button></div></article>`;
}
function render() {
  const list = filtered();
  $('#propertyGrid').innerHTML = list.map(card).join('');
  $('#resultCount').textContent = `${String(list.length).padStart(2, '0')} ${list.length === 1 ? 'imóvel encontrado' : 'imóveis encontrados'}`;
  $('#emptyState').hidden = list.length > 0 || !loaded;
  updateFavBar();
}
function clearFilters() {
  ['#searchText', '#advMin', '#advMax', '#advArea'].forEach((s) => $(s).value = '');
  ['#searchType', '#searchKind', '#advDistrict'].forEach((s) => $(s).value = 'todos');
  ['#advBeds', '#advParking'].forEach((s) => $(s).value = '');
  favOnly = false; render();
}
function updateFavBar() {
  const n = properties.filter((p) => favorites.has(p.id)).length;
  $('#favFilter').textContent = `${favOnly ? '♥' : '♡'} Favoritos (${n})`;
  $('#favSend').hidden = !n;
}
function toast(t) {
  const e = $('#toast'); e.textContent = t; e.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 1800);
}
function toggleFav(id) {
  favorites.has(id) ? favorites.delete(id) : favorites.add(id);
  store.set('vertice-fav', [...favorites]);
  const on = favorites.has(id);
  $$('[data-favorite]').filter((b) => b.dataset.favorite === id).forEach((b) => {   // atualiza só o coração, sem recarregar a lista
    b.classList.toggle('active', on); b.textContent = on ? '♥' : '♡';
    b.setAttribute('aria-label', (on ? 'Remover dos' : 'Adicionar aos') + ' favoritos');
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  });
  updateFavBar(); if (favOnly) render(); if (active) setFavButton();
  toast(on ? 'Adicionado aos favoritos ♥' : 'Removido dos favoritos');
}
function sendFavorites() {
  const list = properties.filter((p) => favorites.has(p.id));
  wa('Olá! Tenho interesse nestes imóveis:\n\n' + list.map((p, i) => `${i + 1}) ${p.title} – ${priceLabel(p)}\n${baseUrl()}#imovel-${p.id}`).join('\n\n') + '\n\nPodemos conversar?');
}

/* ===== detalhes do imóvel (janela) ===== */
const setFavButton = () => { $('#modalFav').textContent = favorites.has(active.id) ? '♥ Nos favoritos' : '♡ Favoritar'; };
function similarTo(p) {
  return properties.filter((x) => x.id !== p.id)
    .map((x) => ({x, s: (x.district === p.district) * 3 + (x.kind === p.kind) * 2 + (x.deal === p.deal) * 2 + (!!p.price && Math.abs(x.price - p.price) / p.price < .3)}))
    .filter((o) => o.s > 0).sort((a, b) => b.s - a.s).slice(0, 3).map((o) => o.x);
}
function showPhoto(i) {
  const ph = active.photos; if (!ph.length) return;
  gal = (i + ph.length) % ph.length;
  const img = $('#modalImage'); img.style.opacity = 0;
  setTimeout(() => { img.src = ph[gal]; img.style.opacity = 1; }, 120);
  $('#gCount').textContent = `${gal + 1} / ${ph.length}`;
  $$('#gThumbs img').forEach((t, j) => t.classList.toggle('on', j === gal));
}
function openProperty(id) {
  const p = properties.find((x) => x.id === String(id)); if (!p) return;
  active = p; gal = 0;
  const ph = p.photos, img = $('#modalImage');
  img.hidden = !ph.length; img.src = ph[0] || ''; img.alt = p.title; img.style.opacity = 1;
  ['#gPrev', '#gNext', '#gCount', '#gThumbs'].forEach((s) => $(s).hidden = ph.length < 2);
  $('#gCount').textContent = `1 / ${ph.length}`;
  $('#gThumbs').innerHTML = ph.map((u, i) => `<img src="${esc(u)}" alt="Foto ${i + 1}" data-photo="${i}" loading="lazy" class="${i ? '' : 'on'}">`).join('');
  $('#modalTag').textContent = `${p.kind} · ${dealLabel(p)}`;
  $('#modalTitle').textContent = p.title;
  $('#modalLocation').textContent = place(p);
  $('#modalPrice').textContent = priceLabel(p);
  $('#modalSpecs').innerHTML = [p.area && `${p.area} m²`, p.beds && `${p.beds} quartos`, p.suites && `${p.suites} suítes`, p.baths && `${p.baths} banheiros`, p.parking && `${p.parking} vagas`].filter(Boolean).map((t) => `<span>${t}</span>`).join('');
  $('#modalDescription').textContent = p.description;
  $('#modalExtras').innerHTML = [`Código: ${p.id}`, ...p.features, p.condo && `Condomínio: ${money(p.condo)}/mês`, p.iptu && `IPTU: ${money(p.iptu)}/ano`].filter(Boolean).map((t) => `<li>${esc(t)}</li>`).join('');
  const sim = similarTo(p);
  $('#similar').hidden = !sim.length;
  $('#similarList').innerHTML = sim.map((x) => `<button class="similar-item" data-open="${esc(x.id)}">${esc(x.title)}<small>${esc(place(x))} · ${priceLabel(x)}</small></button>`).join('');
  $('#shareBtn').textContent = 'Compartilhar ↗';
  setFavButton();
  $('#propertyModal').classList.add('open'); $('#propertyModal').setAttribute('aria-hidden', 'false');
  $('.modal-card').scrollTop = 0; document.body.style.overflow = 'hidden';
  setHash('#imovel-' + p.id);
}
function closeModal() {
  $('#propertyModal').classList.remove('open'); $('#propertyModal').setAttribute('aria-hidden', 'true');
  document.body.style.overflow = ''; active = null;
  if (/^#imovel-/.test(location.hash)) setHash(location.pathname + location.search);
}
function openFromHash() {
  const m = location.hash.match(/^#imovel-(.+)$/);
  if (m && properties.some((p) => p.id === decodeURIComponent(m[1]))) openProperty(decodeURIComponent(m[1]));
}
async function shareProperty() {
  const url = `${baseUrl()}#imovel-${active.id}`;
  try {
    if (navigator.share) await navigator.share({title: active.title, url});
    else { await navigator.clipboard.writeText(url); $('#shareBtn').textContent = 'Link copiado ✓'; }
  } catch (e) { if (e.name !== 'AbortError') $('#shareBtn').textContent = 'Copie o link do navegador'; }
}
function scheduleVisit() {
  const d = $('#visitDate').value;
  if (!d) { $('#visitDate').focus(); return; }
  const [y, m, day] = d.split('-');
  wa(`Olá! Gostaria de agendar uma visita ao imóvel ${active.title} (cód. ${active.id}), em ${active.district}, no dia ${day}/${m}/${y}, no período da ${$('#visitTime').value}.`);
}

/* ===== eventos ===== */
$('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); render(); $('#imoveis').scrollIntoView({behavior: 'smooth'}); });
['#searchText', '#searchType', '#searchKind', '#advDistrict', '#advBeds', '#advParking', '#advMin', '#advMax', '#advArea', '#sortSelect']
  .forEach((s) => $(s).addEventListener('input', render));
['#clearFilters', '#advClear'].forEach((s) => $(s).addEventListener('click', clearFilters));
$('#favFilter').addEventListener('click', () => { favOnly = !favOnly; render(); });
$('#favSend').addEventListener('click', sendFavorites);
$('#propertyGrid').addEventListener('click', (e) => {
  const fav = e.target.closest('[data-favorite]');
  if (fav) { toggleFav(fav.dataset.favorite); return; }
  const sl = e.target.closest('[data-slide]');
  if (sl) { const box = sl.parentElement.querySelector('.card-slides'); box.scrollBy({left: +sl.dataset.slide * box.clientWidth, behavior: 'smooth'}); return; }
  const open = e.target.closest('[data-open]'); if (open) openProperty(open.dataset.open);
});
$('#propertyGrid').addEventListener('scroll', (e) => {   // contador das fotos dentro do card
  const s = e.target; if (!s.classList || !s.classList.contains('card-slides')) return;
  const c = s.parentElement.querySelector('.cs-count');
  if (c) c.textContent = `${Math.round(s.scrollLeft / s.clientWidth) + 1} / ${s.children.length}`;
}, true);
$('#similarList').addEventListener('click', (e) => { const o = e.target.closest('[data-open]'); if (o) openProperty(o.dataset.open); });
$('#gThumbs').addEventListener('click', (e) => { const t = e.target.closest('[data-photo]'); if (t) showPhoto(+t.dataset.photo); });
$('#gPrev').addEventListener('click', () => showPhoto(gal - 1));
$('#gNext').addEventListener('click', () => showPhoto(gal + 1));
let x0 = 0;
$('.modal-media').addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, {passive: true});
$('.modal-media').addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 40) showPhoto(gal + (d < 0 ? 1 : -1)); });
document.querySelectorAll('[data-close]').forEach((el) => el.addEventListener('click', closeModal));
document.addEventListener('keydown', (e) => {
  if (!active) return;
  if (e.key === 'Escape') closeModal();
  if (e.key === 'ArrowRight') showPhoto(gal + 1);
  if (e.key === 'ArrowLeft') showPhoto(gal - 1);
});
window.addEventListener('hashchange', () => { if (/^#imovel-/.test(location.hash)) openFromHash(); else if (active) closeModal(); });
$('#modalContact').addEventListener('click', () => { if (active) wa(`Olá! Tenho interesse no imóvel ${active.title} (cód. ${active.id}), em ${active.district}. Gostaria de receber mais informações.`); });
$('#modalFav').addEventListener('click', () => active && toggleFav(active.id));
$('#shareBtn').addEventListener('click', shareProperty);
$('#visitBtn').addEventListener('click', scheduleVisit);
$('#contactForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#clientName').value.trim(), need = $('#clientNeed').value, message = $('#clientMessage').value.trim();
  store.set('vertice-nome', name);
  wa(`Olá! Meu nome é ${name}. ${need}. ${message}`);
});
$('.menu-toggle').addEventListener('click', () => { const nav = $('.nav'), open = nav.classList.toggle('open'); $('.menu-toggle').setAttribute('aria-expanded', String(open)); });
$('.nav').querySelectorAll('a').forEach((a) => a.addEventListener('click', () => $('.nav').classList.remove('open')));
$('#whatsappFloat').addEventListener('click', (e) => { e.preventDefault(); wa('Olá! Gostaria de falar com um especialista da Vértice Imóveis.'); });

/* ===== início ===== */
$('#year').textContent = new Date().getFullYear();
$('#visitDate').min = new Date().toISOString().slice(0, 10);
$('#clientName').value = store.get('vertice-nome', '');
fillSelect($('#searchKind'), properties.map((p) => p.kind));
fillSelect($('#advDistrict'), properties.map((p) => p.district));
render(); openFromHash();
if (FONTE) {
  sync();
  if (CONFIG.ATUALIZAR_MIN > 0) {
    setInterval(sync, CONFIG.ATUALIZAR_MIN * 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - syncedAt > CONFIG.ATUALIZAR_MIN * 60000) sync(); });
  }
}