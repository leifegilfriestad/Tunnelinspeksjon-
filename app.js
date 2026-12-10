// Tunnelinspeksjon – feltapp. Data lagres lokalt i IndexedDB og eksporteres som zip
// i samme format som PC-generatoren (inspeksjon.json + bilder/).
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tall = v => { const t = parseFloat(String(v ?? '').replace(',', '.').replace(/\s/g, '')); return isNaN(t) ? null : t; };
const nyId = () => Math.random().toString(16).slice(2, 12);
const iDag = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const SONER = ['VV', 'VH', 'HH', 'HV'];
const VANN = ['Fukt', 'Drypp', 'Sildring', 'Rennende vann', 'Vannsprut / lekkasje'];

// ---------------- IndexedDB ----------------
let dbP = null;
function db() {
  return dbP ??= new Promise((ok, feil) => {
    const r = indexedDB.open('tunnelinspeksjon', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('prosjekter', { keyPath: 'id' }); r.result.createObjectStore('bilder'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => feil(r.error);
  });
}
async function tx(store, modus, fn) {
  const d = await db();
  return new Promise((ok, feil) => {
    const t = d.transaction(store, modus), s = t.objectStore(store); let res;
    const r = fn(s); if (r) r.onsuccess = () => res = r.result;
    t.oncomplete = () => ok(res); t.onerror = () => feil(t.error); t.onabort = () => feil(t.error);
  });
}
const hentAlle = () => tx('prosjekter', 'readonly', s => s.getAll());
const lagreP = p => { p.sist_endret = new Date().toISOString(); return tx('prosjekter', 'readwrite', s => s.put(p)); };
const bildeNokkel = (p, fil) => `${p.id}/${fil}`;
const lagreBilde = (p, fil, blob) => tx('bilder', 'readwrite', s => s.put(blob, bildeNokkel(p, fil)));
const hentBilde = (p, fil) => tx('bilder', 'readonly', s => s.get(bildeNokkel(p, fil)));
const slettBilde = (p, fil) => tx('bilder', 'readwrite', s => s.delete(bildeNokkel(p, fil)));

// ---------------- Datamodell (samme som PC) ----------------
function tomtProsjekt() {
  return {
    id: nyId(), prosjektnavn: '', versjon: 1, kilde: 'mobil',
    tunnel: { navn: '', tunnel_id: '', vegnummer: '', vegreferanse: '', kommune: '', fylke: '', lengde_m: null, pel_start: null, pel_slutt: null, stigende_retning: '', tunnelprofil: '', tunnelklasse: '', aapningsar: '', adt: '', antall_lop: '1', undersjoisk: false, plania_id: '' },
    inspeksjon: { type: 'hovedinspeksjon', dato_fra: iDag(), dato_til: '', oppdragsgiver: '', kontaktperson: '', utforende: '', rapportnr: '', forrige_inspeksjon: '', formal: '', omfang: '', metoder: [], tunnel_stengt: false, deltakere: [], forfatter: '', kontrollert_av: '', godkjent_av: '' },
    grunnlag: Object.fromEntries(KV.grunnlag.map(k => [k, false])), grunnlag_kommentar: '',
    hms: Object.fromEntries(KV.hms.map(k => [k, false])), hms_kommentar: '', hms_forbedringer: '',
    geologi: '', sikring: '', strekninger: [], luker: [], funn: [],
    konklusjon: { sammendrag: '', videre_arbeid: '', neste_inspeksjon: '' },
    sist_pel: null, bildeteller: 0, sist_eksportert: null,
  };
}
function nyttFunn(p) {
  return {
    id: nyId(), nr: null, pel_fra: p.sist_pel ?? p.tunnel.pel_start ?? '', pel_til: '', soner: [], koder: [], rustgrad: '',
    volum_m3: '', sprekkeretning: '', sprekkeapning_mm: '', sb_tykkelse_mm: '', vannmengde: '', beskrivelse: '', arsak: '',
    tg: 1, tg_forrige: '', endring: 'ny', oppfolging: 'neste', tiltak: [], tiltak_beskrivelse: '', frist: '', kostnad_nok: '',
    metode: p.sist_metode || KV.metoder[0], prove_tatt: false, prove_id: '', akutt_varslet: false, bilder: [],
    registrert: new Date().toISOString(),
  };
}
const sorterFunn = l => [...l].sort((a, b) => (tall(a.pel_fra) ?? 0) - (tall(b.pel_fra) ?? 0) || SONER.indexOf(a.soner[0]) - SONER.indexOf(b.soner[0]));
const nummerer = p => sorterFunn(p.funn).forEach((f, i) => f.nr = i + 1);
const pelTekst = f => { const a = tall(f.pel_fra), b = tall(f.pel_til); return a === null ? '–' : (b === null || Math.abs(b - a) < .05 ? `${a}` : `${a}–${b}`); };
const koderTekst = f => f.koder.map(k => k === 'B1' && f.rustgrad ? 'B1' + f.rustgrad : k).join(', ');
const harGeolog = p => p.inspeksjon.deltakere.some(d => d.rolle === 'ingeniorgeolog');

// ---------------- UI-hjelpere ----------------
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('vis'); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove('vis'), 2600); }
let dlgLukk = null;
function dialog(html, knapper) {
  return new Promise(ok => {
    $('#dlgInnhold').innerHTML = html + `<div class="rad">${knapper.map((k, i) => `<button class="knapp ${k.kl || ''}" data-i="${i}">${esc(k.t)}</button>`).join('')}</div>`;
    $('#dlg').classList.remove('skjult');
    history.pushState({ v: 'dlg' }, '');
    const ferdig = v => { if (dlgLukk) { dlgLukk = null; $('#dlg').classList.add('skjult'); ok(v); } };
    dlgLukk = () => ferdig(null);
    $$('#dlgInnhold [data-i]').forEach(b => b.onclick = () => {
      const verdi = knapper[+b.dataset.i].v;
      const skjema = Object.fromEntries($$('#dlgInnhold [name]').map(e => [e.name, e.type === 'checkbox' ? e.checked : e.value]));
      ferdig(verdi === undefined ? null : { v: verdi, skjema }); tilbakeStille();
    });
    setTimeout(() => $('#dlgInnhold input,#dlgInnhold select')?.focus(), 50);
  });
}
const bekreft = async (tekst, ja = 'OK', kl = 'pri') => (await dialog(`<p>${esc(tekst)}</p>`, [{ t: 'Avbryt' }, { t: ja, v: true, kl }]))?.v === true;

// ---------------- Navigasjon (Android tilbakeknapp) ----------------
let P = null, F = null, funnEndret = false, nyeBilder = [], ignorerPop = 0;
const tilbakeStille = () => { ignorerPop++; history.back(); };
const visning = v => { ['vListe', 'vInsp'].forEach(x => $('#' + x).classList.toggle('skjult', x !== v)); window.scrollTo(0, 0); };
window.addEventListener('popstate', async () => {
  if (ignorerPop) { ignorerPop--; return; }
  if (dlgLukk) { dlgLukk(); return; }
  if (!$('#vFunn').classList.contains('skjult')) { await lukkFunn(); return; }
  if (!$('#vInsp').classList.contains('skjult')) { P = null; visning('vListe'); tegnListe(); }
});

// ---------------- Liste over inspeksjoner ----------------
async function tegnListe() {
  const alle = (await hentAlle()).sort((a, b) => (b.sist_endret || '').localeCompare(a.sist_endret || ''));
  $('#tomListe').classList.toggle('skjult', alle.length > 0);
  $('#prosjektliste').innerHTML = alle.map(p => {
    const tg3 = p.funn.filter(f => +f.tg === 3).length;
    const ueksp = !p.sist_eksportert || p.sist_eksportert < p.sist_endret;
    return `<li data-id="${esc(p.id)}"><div class="tekst"><b>${esc(p.prosjektnavn || p.tunnel.navn || 'Uten navn')}</b>
      <small>${esc(p.inspeksjon.dato_fra)} · ${p.funn.length} funn${tg3 ? ` · <span style="color:var(--tg3);font-weight:700">${tg3} med TG 3</span>` : ''}${ueksp && p.funn.length ? ' · ikke eksportert' : ''}</small></div><span style="font-size:24px">›</span></li>`;
  }).join('');
  $$('#prosjektliste li').forEach(li => li.onclick = async () => apne((await hentAlle()).find(p => p.id === li.dataset.id)));
}

async function nyInspeksjon() {
  const roller = Object.entries(KV.roller).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');
  const r = await dialog(`<h3>Ny inspeksjon</h3>
    <label>Tunnelnavn</label><input name="navn" autocomplete="off">
    <label>Tunnel-ID</label><input name="tunnel_id">
    <label>Veg (f.eks. Fv. 57)</label><input name="vegnummer">
    <div class="to"><div><label>Pel start</label><input name="pel_start" inputmode="decimal"></div><div><label>Pel slutt</label><input name="pel_slutt" inputmode="decimal"></div></div>
    <label>Stigende profilnummer går …</label><input name="stigende_retning" placeholder="fra Sandnes mot Stavanger">
    <label>Dato</label><input type="date" name="dato" value="${iDag()}">
    <div class="to"><div><label>Ditt navn</label><input name="person"></div><div><label>Rolle</label><select name="rolle">${roller}</select></div></div>`,
    [{ t: 'Avbryt' }, { t: 'Opprett', v: true, kl: 'pri' }]);
  if (!r) return;
  const s = r.skjema, p = tomtProsjekt();
  Object.assign(p.tunnel, { navn: s.navn.trim(), tunnel_id: s.tunnel_id, vegnummer: s.vegnummer, pel_start: tall(s.pel_start), pel_slutt: tall(s.pel_slutt), stigende_retning: s.stigende_retning });
  p.inspeksjon.dato_fra = s.dato;
  if (s.person) p.inspeksjon.deltakere.push({ navn: s.person, firma: '', rolle: s.rolle });
  p.prosjektnavn = `${p.tunnel.navn || 'Tunnel'} ${s.dato.slice(0, 4)}`;
  p.sist_pel = p.tunnel.pel_start;
  await lagreP(p); navigator.storage?.persist?.();
  apne(p);
}

// ---------------- Én inspeksjon ----------------
let fane = 'fFunn', filter = 'alle';
function apne(p) {
  P = p; visning('vInsp'); history.pushState({ v: 'insp' }, '');
  $('#inspTittel').textContent = p.prosjektnavn || p.tunnel.navn;
  velgFane('fFunn');
}
function velgFane(f) {
  fane = f;
  $$('#faner button').forEach(b => b.classList.toggle('paa', b.dataset.f === f));
  ['fFunn', 'fStr', 'fInfo', 'fEksport'].forEach(x => $('#' + x).classList.toggle('skjult', x !== f));
  $('#nyttFunnKnapp').classList.toggle('skjult', f !== 'fFunn');
  ({ fFunn: tegnFunn, fStr: tegnStr, fInfo: tegnInfo, fEksport: tegnEksport })[f]();
}

const bildeUrl = new Map();
async function thumb(fil) {
  const k = bildeNokkel(P, fil);
  if (!bildeUrl.has(k)) { const b = await hentBilde(P, fil); if (!b) return ''; bildeUrl.set(k, URL.createObjectURL(b)); }
  return bildeUrl.get(k);
}

async function tegnFunn() {
  nummerer(P);
  const tg = [0, 1, 2, 3].map(g => P.funn.filter(f => +f.tg === g).length);
  $('#tgStatus').innerHTML = `<span>${P.funn.length} funn</span>` + tg.map((n, g) => n ? `<span><span class="tg t${g}" style="min-width:22px;height:22px;font-size:13px">${g}</span> ${n}</span>` : '').join('');
  const filtre = [['alle', 'Alle'], ['3', 'TG 3'], ['2', 'TG 2'], ['1', 'TG 1'], ['utenfoto', 'Uten foto'], ['ikkekontr', 'Fra forrige, ikke kontrollert']];
  $('#funnFilter').innerHTML = filtre.map(([k, t]) => `<button data-k="${k}" class="${filter === k ? 'paa' : ''}">${t}</button>`).join('');
  $$('#funnFilter button').forEach(b => b.onclick = () => { filter = b.dataset.k; tegnFunn(); });
  const l = sorterFunn(P.funn).filter(f => filter === 'alle' || (filter === 'utenfoto' ? !f.bilder.length : filter === 'ikkekontr' ? f.endring === 'ikke kontrollert' : +f.tg === +filter));
  const rader = await Promise.all(l.map(async f => {
    const t = f.bilder[0] ? await thumb(f.bilder[0].fil) : '';
    return `<li data-id="${esc(f.id)}">${t ? `<img src="${t}" alt="">` : '<span style="width:52px;text-align:center;font-size:22px;opacity:.4">📷</span>'}
      <div class="tekst"><b>${f.nr}. Pel ${esc(pelTekst(f))} · ${esc(SONER.filter(s => f.soner.includes(s)).join(', ') || 'sone?')}</b>
      <small>${esc(koderTekst(f) || 'kode?')} · ${esc((f.beskrivelse || '').slice(0, 60))}</small></div><span class="tg t${+f.tg}">${+f.tg}</span></li>`;
  }));
  $('#funnliste').innerHTML = rader.join('') || `<li><div class="tekst hint">${P.funn.length ? 'Ingen funn i dette filteret.' : 'Ingen funn ennå. Trykk «+ Nytt funn».'}</div></li>`;
  $$('#funnliste li[data-id]').forEach(li => li.onclick = () => apneFunn(P.funn.find(f => f.id === li.dataset.id)));
}

// ---------------- Strekninger ----------------
function tegnStr() {
  const s = [...P.strekninger].sort((a, b) => (tall(a.pel_fra) ?? 0) - (tall(b.pel_fra) ?? 0));
  $('#strliste').innerHTML = s.map(x => `<li data-id="${esc(x.id)}"><div class="tekst"><b>${esc(x.pel_fra)}–${esc(x.pel_til)} · ${esc((KV.strekningstyper[x.type] || '').split(' (')[0])}</b>
    <small>${esc(x.hvelvtype || '')}${x.inspisert !== 'ja' ? ` · <span style="color:var(--tg2);font-weight:700">${x.inspisert === 'nei' ? 'ikke inspisert' : 'delvis inspisert'}</span>` : ''}${x.skadefri ? ' · uten skader' : ''}</small></div><span style="font-size:24px">›</span></li>`).join('')
    || '<li><div class="tekst hint">Ingen strekninger registrert.</div></li>';
  $$('#strliste li[data-id]').forEach(li => li.onclick = () => redigerStr(P.strekninger.find(x => x.id === li.dataset.id)));
}
async function redigerStr(x) {
  const ny = !x;
  if (ny) { const forr = [...P.strekninger].sort((a, b) => (tall(b.pel_til) ?? 0) - (tall(a.pel_til) ?? 0))[0];
    x = { id: nyId(), pel_fra: forr?.pel_til ?? P.tunnel.pel_start ?? '', pel_til: '', type: 'sikret', hvelvtype: '', montasje: '', inspisert: 'ja', arsak_ikke_inspisert: '', avstand_berg_hvelv_m: '', skadefri: false, merknad: '' }; }
  const opt = (liste, v) => liste.map(([k, t]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const r = await dialog(`<h3>${ny ? 'Ny strekning' : 'Strekning'}</h3>
    <div class="to"><div><label>Pel fra</label><input name="pel_fra" inputmode="decimal" value="${esc(x.pel_fra)}"></div><div><label>Pel til</label><input name="pel_til" inputmode="decimal" value="${esc(x.pel_til)}"></div></div>
    <label>Type</label><select name="type">${opt(Object.entries(KV.strekningstyper), x.type)}</select>
    <label>Hvelvtype</label><select name="hvelvtype">${opt([['', '']].concat(KV.hvelvtyper.map(h => [h, h])), x.hvelvtype)}</select>
    <label>Montasje</label><select name="montasje">${opt(Object.entries(KV.hvelvmontasje), x.montasje)}</select>
    <label>Inspisert</label><select name="inspisert">${opt([['ja', 'Ja'], ['delvis', 'Delvis'], ['nei', 'Nei']], x.inspisert)}</select>
    <label>Årsak hvis ikke (fullt) inspisert</label><input name="arsak_ikke_inspisert" value="${esc(x.arsak_ikke_inspisert)}">
    <label>Avstand berg–hvelv (m)</label><input name="avstand_berg_hvelv_m" inputmode="decimal" value="${esc(x.avstand_berg_hvelv_m)}">
    <label style="display:flex;gap:10px;align-items:center;color:var(--ink)"><input type="checkbox" name="skadefri" ${x.skadefri ? 'checked' : ''} style="width:26px;height:26px"> Ingen skader på strekningen</label>
    <label>Merknad</label><input name="merknad" value="${esc(x.merknad)}">`,
    [...(ny ? [] : [{ t: 'Slett', v: 'slett', kl: 'fare' }]), { t: 'Avbryt' }, { t: 'Lagre', v: true, kl: 'pri' }]);
  if (!r) return;
  if (r.v === 'slett') { if (await bekreft('Slette strekningen?', 'Slett', 'fare')) P.strekninger = P.strekninger.filter(s => s.id !== x.id); }
  else { Object.assign(x, r.skjema, { pel_fra: tall(r.skjema.pel_fra), pel_til: tall(r.skjema.pel_til) }); if (ny) P.strekninger.push(x); }
  await lagreP(P); tegnStr();
}

// ---------------- Info ----------------
function tegnInfo() {
  const felt = (sti, lbl, ekstra = '') => `<label>${lbl}</label><input data-sti="${sti}" value="${esc(sti.split('.').reduce((a, k) => a?.[k], P))}" ${ekstra}>`;
  const hake = (obj, k) => `<label style="display:flex;gap:10px;align-items:center;color:var(--ink);font-size:15px"><input type="checkbox" data-obj="${obj}" data-k="${esc(k)}" ${P[obj][k] ? 'checked' : ''} style="width:26px;height:26px;flex:none"> ${esc(k)}</label>`;
  const roller = r => Object.entries(KV.roller).map(([k, v]) => `<option value="${k}" ${k === r ? 'selected' : ''}>${esc(v)}</option>`).join('');
  $('#fInfo').innerHTML = `<div class="kort"><h2>Tunnel</h2>${felt('prosjektnavn', 'Navn på inspeksjonen')}${felt('tunnel.navn', 'Tunnelnavn')}${felt('tunnel.tunnel_id', 'Tunnel-ID')}${felt('tunnel.vegnummer', 'Veg')}
    <div class="to"><div>${felt('tunnel.pel_start', 'Pel start', 'inputmode="decimal"')}</div><div>${felt('tunnel.pel_slutt', 'Pel slutt', 'inputmode="decimal"')}</div></div>
    ${felt('tunnel.stigende_retning', 'Stigende profilnummer går …')}</div>
    <div class="kort"><h2>Inspeksjon</h2><label>Type</label><select data-sti="inspeksjon.type">${Object.entries(KV.inspeksjonstyper).map(([k, v]) => `<option value="${k}" ${P.inspeksjon.type === k ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>
    ${felt('inspeksjon.dato_fra', 'Dato', 'type="date"')}${felt('inspeksjon.utforende', 'Utførende firma')}
    <label style="display:flex;gap:10px;align-items:center;color:var(--ink)"><input type="checkbox" data-sti="inspeksjon.tunnel_stengt" ${P.inspeksjon.tunnel_stengt ? 'checked' : ''} style="width:26px;height:26px"> Tunnelen stengt</label></div>
    <div class="kort"><h2>Deltakere</h2>${P.inspeksjon.deltakere.map((d, i) => `<div class="to" style="margin-bottom:6px"><input data-sti="inspeksjon.deltakere.${i}.navn" value="${esc(d.navn)}" placeholder="Navn"><select data-sti="inspeksjon.deltakere.${i}.rolle">${roller(d.rolle)}</select></div>`).join('')}
    <button class="knapp" id="nyDeltaker" style="width:100%">+ Deltaker</button></div>
    <div class="kort"><h2>HMS</h2>${KV.hms.map(k => hake('hms', k)).join('')}</div>
    <div class="kort"><h2>Notater</h2><label>Geologi</label><textarea data-sti="geologi">${esc(P.geologi)}</textarea><label>HMS-kommentar</label><textarea data-sti="hms_kommentar">${esc(P.hms_kommentar)}</textarea></div>`;
  let t;
  $$('#fInfo [data-sti]').forEach(e => e.addEventListener(e.tagName === 'SELECT' || e.type === 'checkbox' ? 'change' : 'input', () => {
    const k = e.dataset.sti.split('.'), s = k.pop(), o = k.reduce((a, x) => a[x], P);
    o[s] = e.type === 'checkbox' ? e.checked : (/pel_/.test(s) ? tall(e.value) : e.value);
    $('#inspTittel').textContent = P.prosjektnavn || P.tunnel.navn;
    clearTimeout(t); t = setTimeout(() => lagreP(P), 500);
  }));
  $$('#fInfo [data-obj]').forEach(e => e.onchange = () => { P[e.dataset.obj][e.dataset.k] = e.checked; lagreP(P); });
  $('#nyDeltaker').onclick = () => { P.inspeksjon.deltakere.push({ navn: '', firma: '', rolle: 'bergteknisk' }); lagreP(P); tegnInfo(); };
}

// ---------------- Funnskjema ----------------
function byggFunnskjema() {
  $('#koder').innerHTML = Object.entries(KV.skadegrupper).map(([g, n]) => `<div class="gruppe"><div>${g} – ${esc(n)}</div><div class="chips">` +
    Object.entries(KV.skadekoder).filter(([k]) => k[0] === g).map(([k, v]) => `<button class="chip" data-kode="${k}"><b>${k}</b>${esc(v.replace(/ \((berg|sprøytebetong)\)$/, ''))}</button>`).join('') + '</div></div>').join('');
  $('#rust').innerHTML = Object.entries(KV.rustgrader).map(([k, v]) => `<button class="chip" data-rust="${k}"><b>${k}</b>${esc(v)}</button>`).join('');
  $('#tgKnapper').innerHTML = [0, 1, 2, 3].map(g => `<button class="g${g}" data-tg="${g}">TG ${g}</button>`).join('');
  $('#vann').innerHTML = VANN.map(v => `<button class="chip" data-vann="${esc(v)}">${esc(v)}</button>`).join('');
  $('#tiltak').innerHTML = KV.tiltakstyper.map(t => `<button class="chip" data-tiltak="${esc(t)}">${esc(t)}</button>`).join('');
  $('#metode').innerHTML = KV.metoder.map(m => `<option>${esc(m)}</option>`).join('');
  $('#oppfolging').innerHTML = Object.entries(KV.oppfolging).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join('');

  const endret = () => { funnEndret = true; };
  $$('.pel button').forEach(b => b.onclick = () => { $('#pelFra').value = (tall($('#pelFra').value) ?? 0) + +b.dataset.d; endret(); });
  $$('#profil .sone').forEach(s => s.onclick = () => { const z = s.dataset.s; F.soner = F.soner.includes(z) ? F.soner.filter(x => x !== z) : [...F.soner, z]; visFunn(); endret(); });
  $$('[data-kode]').forEach(b => b.onclick = () => {
    const k = b.dataset.kode; F.koder = F.koder.includes(k) ? F.koder.filter(x => x !== k) : [...F.koder, k];
    if (k === 'F1' && F.koder.includes('F1')) F.koder = F.koder.filter(x => x !== 'F2');
    if (k === 'F2' && F.koder.includes('F2')) F.koder = F.koder.filter(x => x !== 'F1');
    visFunn(); endret();
  });
  $$('[data-rust]').forEach(b => b.onclick = () => { F.rustgrad = F.rustgrad === b.dataset.rust ? '' : b.dataset.rust; visFunn(); endret(); });
  $$('[data-vann]').forEach(b => b.onclick = () => { F.vannmengde = F.vannmengde === b.dataset.vann ? '' : b.dataset.vann; visFunn(); endret(); });
  $$('[data-tiltak]').forEach(b => b.onclick = () => { const t = b.dataset.tiltak; F.tiltak = F.tiltak.includes(t) ? F.tiltak.filter(x => x !== t) : [...F.tiltak, t]; visFunn(); endret(); });
  $$('[data-tg]').forEach(b => b.onclick = () => {
    F.tg = +b.dataset.tg;
    if (F.tg === 3) F.oppfolging = 'hurtig';
    else if (F.tg === 2 && ['neste', 'ingen'].includes(F.oppfolging)) F.oppfolging = '1-5ar';
    else if (F.tg === 0) F.oppfolging = 'ingen';
    else if (F.tg === 1 && F.oppfolging === 'ingen') F.oppfolging = 'neste';
    if (F.endring === 'ikke kontrollert') F.endring = F.tg_forrige === '' ? 'ny' : (F.tg > +F.tg_forrige ? 'forverret' : F.tg < +F.tg_forrige ? 'utbedret' : 'uendret');
    visFunn(); endret(); navigator.vibrate?.(30);
  });
  $$('#vFunn input:not([type=file]),#vFunn textarea,#vFunn select').forEach(e => e.addEventListener('input', endret));
  for (const id of ['#kamera', '#galleri']) $(id).onchange = async e => {
    const filer = [...e.target.files]; e.target.value = '';
    for (const fil of filer) await leggTilBilde(fil);
  };
  $('#lagreFunn').onclick = () => lagreFunn(false);
  $('#lagreNytt').onclick = () => lagreFunn(true);
  $('#lukkFunn').onclick = () => history.back();
  $('#slettFunn').onclick = slettFunn;
}

async function leggTilBilde(fil) {
  toast('Lagrer bilde …');
  try {
    const bmp = await createImageBitmap(fil, { imageOrientation: 'from-image' });
    const s = Math.min(1, 1920 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85));
    P.bildeteller = (P.bildeteller || 0) + 1;
    const pel = Math.round(tall($('#pelFra').value) ?? 0), sone = F.soner[0] || 'X';
    const navn = `pel${pel}_${sone}_${String(P.bildeteller).padStart(3, '0')}.jpg`;
    await lagreBilde(P, navn, blob);
    F.bilder.push({ fil: navn, tekst: '' }); nyeBilder.push(navn); funnEndret = true;
    await lagreP(P);
    tegnFoto(); toast('Bilde lagret');
  } catch (e) { toast('Kunne ikke lagre bildet: ' + e.message); }
}
async function tegnFoto() {
  const deler = await Promise.all(F.bilder.map(async (b, i) => `<figure><img src="${await thumb(b.fil)}" alt="Foto ${i + 1}"><button data-bx="${i}" aria-label="Fjern bilde">✕</button></figure>`));
  $('#foto').innerHTML = deler.join('');
  $$('[data-bx]').forEach(b => b.onclick = async () => { if (await bekreft('Fjerne bildet fra funnet?', 'Fjern', 'fare')) { F.bilder.splice(+b.dataset.bx, 1); funnEndret = true; tegnFoto(); } });
}

const FELT = ['beskrivelse', 'volum_m3', 'sprekkeapning_mm', 'sprekkeretning', 'sb_tykkelse_mm', 'arsak', 'metode', 'tg_forrige', 'endring', 'oppfolging', 'tiltak_beskrivelse', 'frist', 'kostnad_nok', 'prove_id'];
function apneFunn(f, push = true) {
  const ny = !f;
  F = JSON.parse(JSON.stringify(f || nyttFunn(P))); F._ny = ny;
  funnEndret = false; nyeBilder = [];
  $('#funnTittel').textContent = ny ? 'Nytt funn' : `Funn ${f.nr}`;
  $('#slettFunn').classList.toggle('skjult', ny);
  $('#pelFra').value = F.pel_fra ?? ''; $('#pelTil').value = F.pel_til ?? '';
  for (const k of FELT) $('#' + k).value = F[k] ?? '';
  $('#prove_tatt').checked = !!F.prove_tatt; $('#akutt').checked = !!F.akutt_varslet;
  $('#mer').open = !ny && !!(F.tiltak.length || F.volum_m3 || F.sprekkeapning_mm || F.arsak);
  $('#retningHint').textContent = `Sett i retning stigende profilnummer${P.tunnel.stigende_retning ? ' (' + P.tunnel.stigende_retning + ')' : ''}. Trykk på én eller flere soner.`;
  visFunn(); tegnFoto();
  $('#vFunn').classList.remove('skjult'); $('#vFunn').scrollTop = 0;
  if (push) history.pushState({ v: 'funn' }, '');
}
function visFunn() {
  $$('#profil .sone').forEach(s => s.classList.toggle('paa', F.soner.includes(s.dataset.s)));
  $$('[data-kode]').forEach(b => b.classList.toggle('paa', F.koder.includes(b.dataset.kode)));
  $('#rustBoks').classList.toggle('skjult', !F.koder.includes('B1'));
  $$('[data-rust]').forEach(b => b.classList.toggle('paa', F.rustgrad === b.dataset.rust));
  $$('[data-vann]').forEach(b => b.classList.toggle('paa', F.vannmengde === b.dataset.vann));
  $$('[data-tiltak]').forEach(b => b.classList.toggle('paa', F.tiltak.includes(b.dataset.tiltak)));
  $$('[data-tg]').forEach(b => b.classList.toggle('paa', +b.dataset.tg === +F.tg));
  const t = KV.tilstandsgrader[F.tg]; $('#tgTekst').textContent = `${t.navn}. ${t.oppfolging}`;
  $('#tg3Varsel').classList.toggle('skjult', +F.tg !== 3);
  $('#oppfolging').value = F.oppfolging; $('#endring').value = F.endring;
}
function lesSkjema() {
  F.pel_fra = tall($('#pelFra').value); F.pel_til = tall($('#pelTil').value) ?? '';
  for (const k of FELT) F[k] = $('#' + k).value;
  F.tg_forrige = F.tg_forrige === '' ? '' : +F.tg_forrige;
  F.prove_tatt = $('#prove_tatt').checked; F.akutt_varslet = $('#akutt').checked;
}
async function lagreFunn(ogNytt) {
  lesSkjema();
  const mangler = [F.pel_fra === null && 'profilnummer', !F.soner.length && 'sone', !F.koder.length && 'skadekode', F.koder.includes('B1') && !F.rustgrad && 'rustgrad'].filter(Boolean);
  if (mangler.length && !await bekreft(`Mangler ${mangler.join(', ')}. Lagre likevel?`, 'Lagre')) return;
  if (+F.tg === 3 && !F.akutt_varslet) toast('Husk å varsle oppdragsgiver om TG 3');
  const ny = F._ny; delete F._ny;
  if (ny) P.funn.push(F); else P.funn[P.funn.findIndex(x => x.id === F.id)] = F;
  P.sist_pel = F.pel_fra ?? P.sist_pel; P.sist_metode = F.metode;
  nummerer(P); await lagreP(P);
  nyeBilder = []; funnEndret = false;
  toast(`Funn ${F.nr} lagret`);
  if (ogNytt) apneFunn(null, false);
  else { lukkFunnUtenSporsmal(); tilbakeStille(); }
}
function lukkFunnUtenSporsmal() { $('#vFunn').classList.add('skjult'); F = null; tegnFunn(); }
async function lukkFunn() {
  if (F && funnEndret) {
    const r = await dialog('<h3>Ulagrede endringer</h3><p>Vil du lagre funnet?</p>', [{ t: 'Forkast', v: 'forkast', kl: 'fare' }, { t: 'Lagre', v: 'lagre', kl: 'pri' }]);
    if (!r) { history.pushState({ v: 'funn' }, ''); return; }
    if (r.v === 'lagre') { history.pushState({ v: 'funn' }, ''); return lagreFunn(false); }
  }
  for (const b of nyeBilder) await slettBilde(P, b);
  if (nyeBilder.length) await lagreP(P);
  nyeBilder = []; lukkFunnUtenSporsmal();
}
async function slettFunn() {
  if (!await bekreft(`Slette funn ${F.nr} med ${F.bilder.length} bilde(r)?`, 'Slett', 'fare')) return;
  for (const b of F.bilder) await slettBilde(P, b.fil);
  P.funn = P.funn.filter(f => f.id !== F.id); nummerer(P); await lagreP(P);
  funnEndret = false; lukkFunnUtenSporsmal(); tilbakeStille(); toast('Funn slettet');
}

// ---------------- Kontroll og eksport ----------------
function kontroller(p) {
  const m = [], add = (n, t) => m.push({ n, t });
  if (!p.tunnel.navn) add('feil', 'Tunnelnavn mangler (Info).');
  if (tall(p.tunnel.pel_start) === null || tall(p.tunnel.pel_slutt) === null) add('advarsel', 'Pel start/slutt mangler (Info).');
  if (!p.tunnel.stigende_retning) add('advarsel', 'Retning for stigende profilnummer mangler – den definerer venstre og høyre.');
  if (!p.strekninger.length) add('advarsel', 'Ingen strekninger registrert (bart berg, sikret berg, hvelv).');
  if (!p.hms[KV.hms[0]]) add('advarsel', 'SJA er ikke krysset av (Info → HMS).');
  const geolog = harGeolog(p);
  for (const f of sorterFunn(p.funn)) {
    const n = `Funn ${f.nr} (pel ${pelTekst(f)})`;
    if (tall(f.pel_fra) === null) add('feil', `${n}: profilnummer mangler.`);
    if (!f.soner.length) add('feil', `${n}: sone mangler.`);
    if (!f.koder.length) add('feil', `${n}: skadekode mangler.`);
    if (f.koder.includes('B1') && !f.rustgrad) add('feil', `${n}: rustgrad mangler.`);
    if (+f.tg >= 2 && !f.bilder.length) add('advarsel', `${n}: TG ${f.tg} uten foto.`);
    if (+f.tg >= 2 && !geolog) add('feil', `${n}: TG ${f.tg} skal vurderes av ingeniørgeolog (legg til deltaker).`);
    if (+f.tg === 3 && !f.akutt_varslet) add('advarsel', `${n}: TG 3 – oppdragsgiver ikke markert som varslet.`);
    if (+f.tg === 3 && !f.tiltak.length) add('advarsel', `${n}: TG 3 uten foreslått tiltak.`);
    if (f.endring === 'ikke kontrollert') add('advarsel', `${n}: funn fra forrige inspeksjon er ikke kontrollert.`);
    if (!f.beskrivelse) add('advarsel', `${n}: beskrivelse mangler.`);
  }
  return m;
}
function tegnEksport() {
  const m = kontroller(P);
  $('#kontroll').innerHTML = m.length ? m.map(x => `<div class="mld ${x.n}">${esc(x.t)}</div>`).join('') : '<div class="mld ok">Ingen mangler funnet.</div>';
  $('#sistEksport').textContent = P.sist_eksportert ? `Sist eksportert ${new Date(P.sist_eksportert).toLocaleString('no')}` : 'Ikke eksportert ennå.';
}
async function eksporter() {
  nummerer(P);
  const enc = new TextEncoder(), filer = [];
  const data = JSON.parse(JSON.stringify(P));
  data.eksportert = new Date().toISOString();
  filer.push({ navn: 'inspeksjon.json', data: enc.encode(JSON.stringify(data, null, 2)) });
  let mangler = 0;
  for (const f of P.funn) for (const b of f.bilder) {
    const blob = await hentBilde(P, b.fil);
    if (blob) filer.push({ navn: `bilder/${b.fil}`, data: new Uint8Array(await blob.arrayBuffer()) }); else mangler++;
  }
  const navn = `${(P.prosjektnavn || P.tunnel.navn || 'inspeksjon').replace(/[^\wæøåÆØÅ .-]/g, '')} mobil ${iDag()}.zip`;
  const zip = Zip.lag(filer), fil = new File([zip], navn, { type: 'application/zip' });
  P.sist_eksportert = new Date(Date.now() + 1000).toISOString(); await tx('prosjekter', 'readwrite', s => s.put(P));
  if (mangler) toast(`${mangler} bilde(r) manglet og er ikke med`);
  if (navigator.canShare?.({ files: [fil] })) {
    try { await navigator.share({ files: [fil], title: navn, text: `Tunnelinspeksjon: ${navn}` }); tegnEksport(); return; }
    catch (e) { if (e.name === 'AbortError') { tegnEksport(); return; } }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(zip), download: navn });
  document.body.append(a); a.click(); a.remove(); toast('Lagret i Nedlastinger'); tegnEksport();
}

async function importer(fil) {
  try {
    let data, bilder = {};
    if (/\.json$/i.test(fil.name)) data = JSON.parse(await fil.text());
    else {
      const z = await Zip.les(fil), jn = Object.keys(z).find(k => /(^|\/)inspeksjon\.json$/.test(k));
      if (!jn) throw new Error('Fant ikke inspeksjon.json i zip-filen');
      data = JSON.parse(new TextDecoder().decode(z[jn]));
      const rot = jn.replace(/inspeksjon\.json$/, '');
      for (const [k, v] of Object.entries(z)) if (k.startsWith(rot + 'bilder/')) bilder[k.slice(rot.length + 7)] = v;
    }
    const p = Object.assign(tomtProsjekt(), data);
    for (const k of ['tunnel', 'inspeksjon', 'konklusjon']) p[k] = Object.assign(tomtProsjekt()[k], data[k] || {});
    p.funn = (p.funn || []).map(f => Object.assign(nyttFunn(p), f));
    const finnes = (await hentAlle()).find(x => x.id === data.id || (data.prosjektnavn && x.prosjektnavn === data.prosjektnavn));
    if (finnes) {
      const r = await dialog(`<h3>Finnes allerede</h3><p>«${esc(finnes.prosjektnavn)}» ligger på telefonen.</p>`, [{ t: 'Avbryt' }, { t: 'Lag kopi', v: 'kopi' }, { t: 'Erstatt', v: 'erstatt', kl: 'fare' }]);
      if (!r) return;
      if (r.v === 'erstatt') p.id = finnes.id; else { p.id = nyId(); p.prosjektnavn += ' (kopi)'; }
    } else if (!data.id) p.id = nyId();
    p.prosjektnavn ||= `${p.tunnel.navn || 'Tunnel'} ${iDag().slice(0, 4)}`;
    for (const [navn, b] of Object.entries(bilder)) await lagreBilde(p, navn, new Blob([b], { type: 'image/jpeg' }));
    await lagreP(p); navigator.storage?.persist?.();
    toast(`Importert: ${p.funn.length} funn, ${Object.keys(bilder).length} bilder`); tegnListe();
  } catch (e) { toast('Import feilet: ' + e.message); }
}

// ---------------- Oppstart ----------------
byggFunnskjema();
$$('#faner button').forEach(b => b.onclick = () => velgFane(b.dataset.f));
$('#nyInspKnapp').onclick = nyInspeksjon;
$('#nyttFunnKnapp').onclick = () => apneFunn(null);
$('#tilbake').onclick = () => history.back();
$('#nyStr').onclick = () => redigerStr(null);
$('#eksportKnapp').onclick = eksporter;
$('#importFil').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importer(f); };
$('#slettInsp').onclick = async () => {
  if (!P.sist_eksportert && P.funn.length && !await bekreft('Inspeksjonen er ikke eksportert. Slette likevel?', 'Fortsett', 'fare')) return;
  if (!await bekreft(`Slette «${P.prosjektnavn}» og alle bilder fra telefonen? Dette kan ikke angres.`, 'Slett', 'fare')) return;
  for (const f of P.funn) for (const b of f.bilder) await slettBilde(P, b.fil);
  await tx('prosjekter', 'readwrite', s => s.delete(P.id)); history.back(); toast('Slettet');
};
$('#omKnapp').onclick = () => dialog(`<h3>Om appen</h3><p>Registrering av funn ved inspeksjon av berg og bergsikring i vegtunneler, med skadekoder og tilstandsgrader etter Statens vegvesens rapport nr. 199.</p>
  <p class="hint">Alt lagres bare på denne telefonen og virker uten dekning. Eksporter jevnlig og send zip-filen til PC-en – sletter du nettleserdata, forsvinner registreringene.</p>`, [{ t: 'Lukk', v: true, kl: 'pri' }]);
history.replaceState({ v: 'liste' }, '');
tegnListe();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').then(reg => {
    reg.addEventListener('updatefound', () => {
      const ny = reg.installing;
      ny?.addEventListener('statechange', () => {
        if (ny.state === 'installed' && navigator.serviceWorker.controller)
          dialog('<h3>Ny versjon</h3><p>En oppdatert versjon av appen er lastet ned.</p>', [{ t: 'Senere' }, { t: 'Oppdater nå', v: true, kl: 'pri' }])
            .then(r => { if (r) { ny.postMessage('aktiver'); } });
      });
    });
  }).catch(() => {});
  let lastet = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!lastet) { lastet = true; location.reload(); } });
}
}
