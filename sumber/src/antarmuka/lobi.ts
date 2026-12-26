/* Layar awal, lobi, dan Setting. */
import { SULIT } from '../data/malam';
import { kini, nanti } from '../inti/kini';
import { $, calm } from '../inti/dasar';
import { B } from '../data/bangunan';
import { U } from '../data/unit';
import { TUNE0 } from '../data/aturan';
import { BOT, NET, S, TC, TEAMS, guest, mates, tune } from '../inti/kerajaan';
import { HALL, MAPS, idx, petaBaru } from '../peta/peta';
import { cam, eye } from '../gambar/adegan';
import { freeNear } from '../peta/jalur';
import { nearTree } from '../main/sumberdaya';
import { AU, bake } from '../suara/suara';
import { MU, volMus, wake } from '../suara/musik';
import { sfx } from '../suara/bunyi';
import { addUnit, gold, wood } from '../main/unit';
import { FLY } from '../tempur/hp';
import { canPlace, setLv } from '../main/bangunan';
import { addBld, setKind } from '../main/toko';
import { alive, won } from '../bot/bot';
import { K } from './masukan';
import { prevMap } from './petaMini';
import { clock, lasts } from './panel';
import { useData } from './tabelData';

/* ===== LAYAR AWAL DAN LOBI ===== */
/* mem = ingatan di browser ini: nama, susunan lobi terakhir, dan permainan yang bisa dilanjutkan. t = hanya untuk tab ini. Kalau browsernya melarang menyimpan, cukup diingat selama halaman terbuka */
const mem: any = {
  o: {},
  st: t => (t ? sessionStorage : localStorage),
  get(k, t) {
    try {
      const v = this.st(t).getItem('bk-' + k);
      if (v != null) return JSON.parse(v);
    } catch (e) {}
    return this.o[k] ?? null;
  },
  set(k, v, t) {
    this.o[k] = v;
    try {
      if (v == null) this.st(t).removeItem('bk-' + k);
      else this.st(t).setItem('bk-' + k, JSON.stringify(v));
    } catch (e) {}
  }
};
/* nama yang aman ditampilkan: hanya huruf, angka, spasi, titik, dan garis */
const clean = (s, n = 14) =>
  [
    ...String(s ?? '')
      .normalize('NFC')
      .replace(/[^\p{L}\p{N} ._-]/gu, '')
      .replace(/\s+/g, ' ')
      .trim()
  ]
    .slice(0, n)
    .join('')
    .trim();
/* menyimpan permainan tiap 20 detik supaya bisa dilanjutkan dari layar awal */
let kept = 0;
const keepSave = (now?) => {
  const t = performance.now();
  if (kini.demo || guest() || !kini.MAPK || (!now && t - kept < 20000)) return;
  kept = t;
  if (S.time > 5) mem.set('save', S.out ? null : { ...nanti.save(), code: NET.role === 'host' ? NET.code : '' });
};
addEventListener('pagehide', () => keepSave(true));

/* lob = isi lobi. mode: 'solo', 'host' (pembuat room), 'guest' (ikut room teman). rows = satu baris per kerajaan: l = 0 pemain, 1 sampai 3 tingkat bot; id = 'me' di baris sendiri atau pengenal teman; col = nomor warna di TC; team = nomor aliansi, 0 = tanpa aliansi */
const MAXP = 12,
  lob = {
    mode: '',
    view: '',
    rows: [],
    map: 'benua',
    cut: [],
    /* 1 = mode Bertahan Malam */ mlm: 0,
    /* tingkat kesulitannya, lihat SULIT */ sl: 2,
    /* benih susunan peta dari tuan room */ pb: 0
  };
/* map = peta yang dipilih, cut = bot yang tidak muat di peta itu dan kembali kalau petanya diganti ke yang lebih besar. cap = banyaknya tempat.
   Peta baru cukup ditambah di MAPS: gambarnya, banyaknya tempat, dan pilihannya di lobi mengikuti sendiri. Peta dev hanya untuk main sendiri */
const cap = (k = lob.map) => Math.min(MAXP, MAPS[k].spawns.length),
  okMap = k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(MAPS, k) && !MAPS[k].dev,
  lastMap = () => {
    /* pilihan sebelum ada Peta benua disimpan dengan nama 'peta' dan tidak dipakai lagi, supaya semua mencoba peta barunya */ const k =
      mem.get('peta2');
    return okMap(k) ? k : 'benua';
  },
  mapT = k => `${MAPS[k].N} x ${MAPS[k].N} petak, ${MAPS[k].dev ? 'khusus uji coba' : `sampai ${cap(k)} pemain`}`;
/* n baris pertama dipakai, sisanya disimpan di cut. Warnanya dibuat tetap berbeda semua */
const fit = (n = lob.rows.length) => {
  const a = [...lob.rows, ...lob.cut].slice(0, MAXP),
    s = new Set();
  for (const r of a) {
    if (s.has(r.col)) r.col = TC.findIndex((_, c) => !a.some(o => o.col === c));
    s.add(r.col);
  }
  lob.rows = a.slice(0, n);
  lob.cut = a.slice(n);
};
const freeCol = () => {
    const s = new Set(lob.rows.map(r => r.col));
    return Math.max(
      0,
      TC.findIndex((_, i) => !s.has(i))
    );
  },
  mineRow = r => r.id === (lob.mode === 'guest' ? NET.pid : 'me');
const view = v => {
  lob.view = v;
  if (v !== 'lobby' && $('maps').open) $('maps').close();
  for (const k of ['start', 'malam', 'room', 'lobby']) $('h-' + k).hidden = k !== v;
  $('home').scrollTop = 0;
  if (v === 'start') {
    const s = mem.get('save'),
      b = $('h-cont');
    b.hidden = !(s?.v >= 1);
    if (!b.hidden) b.textContent = `Lanjutkan (${clock(s.time || 0)})`;
  }
  if (v === 'room') {
    $('r-note').textContent = '';
    $('r-name').value = clean($('r-name').value || mem.get('name'));
    if (nanti.WEB && !$('r-code').value) {
      const c = mem.get('code');
      $('r-code').value = nanti.hashCode() || (nanti.codeOk(c) ? c : '');
    }
    nanti.netApi();
    nanti.paintRooms();
  }
};
const openLobby = m => {
  lob.mode = m;
  petaBaru(lob.map);
  if (m === 'solo') {
    lob.mlm = 0;
    const o = mem.get('lob'),
      ok =
        Array.isArray(o) &&
        o.length &&
        o.length <= MAXP &&
        o.every((r, i) => Array.isArray(r) && TC[r[1]] && r[2] >= 0 && r[2] <= TEAMS && (!i || BOT[r[0]])) &&
        new Set(o.map(r => r[1])).size === o.length;
    lob.rows = (
      ok
        ? o
        : [
            [0, 0, 0],
            [1, 1, 0],
            [2, 2, 0],
            [3, 3, 0]
          ]
    ).map(([l, col, team], i) => ({ l: i ? l : 0, id: i ? '' : 'me', name: i ? '' : 'Kamu', col, team, w: 0 }));
    lob.map = lastMap();
    lob.cut = [];
    fit(cap());
  }
  view('lobby');
  paintLobby();
};
/* link untuk teman di website sendiri. Kalau halamannya dibuka langsung dari berkas, cukup kodenya */
const linked = () => /^http/.test(location.protocol),
  roomUrl = () => (linked() ? location.origin + location.pathname + '#' + NET.code : NET.code);
const paintLobby: (() => void) & { h?: string } = () => {
  const nil = innerWidth < 561 ? 'Tanpa' : 'Tanpa aliansi',
    m = lob.mode,
    L = lob.rows,
    edit = m !== 'guest',
    n = L.length,
    T0 = L[0]?.team,
    host = NET.hn || 'temanmu',
    full = cap();
  $('l-h').textContent = m === 'solo' ? 'Main sendiri' : m === 'host' ? 'Room ' + NET.name : 'Room ' + host;
  $('l-p').textContent =
    m === 'solo'
      ? 'Pilih peta, lalu atur lawan, warna, dan aliansinya.'
      : m === 'host' && NET.beda
        ? NET.beda
        : m === 'host'
          ? nanti.WEB
            ? `Room sudah terbuka. Kirim ${linked() ? 'link' : 'kode'} ini ke temanmu. Ia tinggal menulis nama dan menekan Gabung, tanpa akun. Tempat yang tersisa bisa diisi bot.`
            : 'Room sudah terbuka. Undang email akun Claude temanmu lewat tombol Share, karena link saja belum cukup. Lalu ia membuka halaman ini, menekan Main dengan teman, dan Gabung. Tempat yang tersisa bisa diisi bot.'
          : n
            ? `Pilih warna dan aliansimu, lalu tunggu ${host} menekan Mulai.`
            : `Menghubungi ${host}...`;
  const pickH = (k, i, v, o, d) =>
    `<select data-k="${k}" data-i="${i}" aria-label="${d}">${o.map(([a, t, x]) => `<option value="${a}"${a === v ? ' selected' : ''}${x ? ' disabled' : ''}>${t}</option>`).join('')}</select>`;
  const h = L.map((r, i) => {
    const me = mineRow(r),
      can = edit || me,
      nm = r.l ? 'Bot ' + BOT[r.l].n : m === 'solo' ? 'Kamu' : r.name + (me ? ' (kamu)' : ''),
      of = ` baris ${i + 1}`;
    return `<tr><th class="n" scope="row">${i + 1}</th><td>${
      r.l && edit
        ? pickH(
            'l',
            i,
            r.l,
            [1, 2, 3].map(l => [l, 'Bot ' + BOT[l].n]),
            'Tingkat bot' + of
          )
        : `<span>${nm}</span>`
    }</td><td class="w" style="--c:${TC[r.col][1]}"><i></i>${
      can
        ? pickH(
            'col',
            i,
            r.col,
            TC.map(([t], c) => [c, t, !edit && L.some(o => o !== r && o.col === c)]),
            'Warna' + of
          )
        : `<span>${TC[r.col][0]}</span>`
    }</td><td>${
      can && !lob.mlm
        ? pickH(
            'team',
            i,
            r.team,
            Array.from({ length: TEAMS + 1 }, (_, t) => [t, t ? 'Aliansi ' + t : nil]),
            'Aliansi' + of
          )
        : `<span>${lob.mlm ? 'Di dalam permainan' : r.team ? 'Aliansi ' + r.team : nil}</span>`
    }</td><td class="x">${edit && i ? `<button data-x="${i}" title="Hapus" aria-label="Hapus ${nm}">×</button>` : ''}</td></tr>`;
  }).join('');
  if (paintLobby.h !== h) {
    const a = document.activeElement as HTMLElement,
      k = $('l-b').contains(a) ? [a.dataset.k, a.dataset.i] : null;
    $('l-b').innerHTML = paintLobby.h = h;
    if (k?.[0]) $('l-b').querySelector(`[data-k="${k[0]}"][data-i="${k[1]}"]`)?.focus();
  }
  $('l-mode').hidden = m === 'solo' || !n;
  for (const b of $('l-mode').children) {
    b.setAttribute('aria-pressed', String(!!+b.dataset.v === !!lob.mlm));
    b.disabled = m !== 'host';
  }
  $('l-sl').hidden = $('l-mode').hidden || !lob.mlm;
  $('l-sl').innerHTML = sulitH(lob.sl, m !== 'host');
  $('l-note').textContent = !n
    ? ''
    : lob.mlm
      ? `${n} dari ${full} tempat terisi. Semua mulai sendiri. Aliansi dibuat di dalam permainan, paling banyak 3 kerajaan.`
      : full < 2
        ? 'Peta ini untuk satu pemain, jadi tanpa lawan.'
        : n < 2
          ? 'Belum ada lawan, jadi hanya ada monster.'
          : T0 && L.every(r => r.team === T0)
            ? 'Semua di aliansi yang sama, jadi lawannya hanya monster.'
            : n >= full
              ? 'Semua tempat sudah terisi.'
              : `${n} dari ${full} tempat terisi.`;
  {
    const k = lob.map,
      c = $('l-mapc');
    $('l-map').hidden = !n;
    $('l-maps').hidden = !edit;
    $('l-mapn').textContent = MAPS[k].n;
    $('l-maps1').textContent = mapT(k);
    $('l-mapd').textContent = MAPS[k].d;
    c.setAttribute('aria-label', 'Gambar ' + MAPS[k].n);
    if (n && (c.dataset.map !== k || c.dataset.pb !== String(MAPS[k].pb || 0))) prevMap(c, k);
    if ($('maps').open) paintMaps();
  }
  $('l-add').hidden = !edit || n >= full;
  $('l-go').hidden = !edit;
  {
    const w = nanti.WEB && m === 'host',
      u = roomUrl();
    $('l-link').hidden = !w;
    if (w && $('l-url').value !== u) $('l-url').value = u;
  }
  $('l-back').textContent = m === 'host' ? 'Tutup room' : m === 'guest' ? 'Keluar room' : 'Kembali';
};
/* dipanggil tiap kali isi lobi berubah oleh pemilik lobinya */
const lobChanged = () => {
  fit();
  paintLobby();
  if (lob.mode === 'solo')
    mem.set(
      'lob',
      [...lob.rows, ...lob.cut].map(r => [r.l, r.col, r.team])
    );
  else if (lob.mode === 'host') nanti.publish();
};
/* warna selalu berbeda: memilih warna yang sudah dipakai berarti bertukar */
$('l-b').onchange = e => {
  const { k, i } = e.target.dataset,
    r = lob.rows[i],
    v = +e.target.value;
  if (!r || !k) return;
  if (lob.mode === 'guest') {
    r[k] = v;
    NET.want = [r.col, r.team, (NET.want?.[2] || 0) + 1];
    NET.dirty = true;
    paintLobby();
    return;
  }
  if (k === 'col') {
    const o = lob.rows.find(o => o !== r && o.col === v);
    if (o) o.col = r.col;
  }
  r[k] = v;
  lobChanged();
};
$('l-b').onclick = e => {
  const b = e.target.closest('[data-x]');
  if (!b) return;
  const r = lob.rows.splice(+b.dataset.x, 1)[0];
  if (r?.id) NET.ban?.add(r.id);
  lobChanged();
};
/* daftar peta yang bisa dipilih. Peta yang tempatnya kurang untuk pemain yang sudah masuk room tidak bisa dipilih */
const paintMaps: (() => void) & { h?: string } = () => {
  const n = lob.rows.filter(r => !r.l).length,
    l = Object.keys(MAPS)
      .filter(k => okMap(k) || (lob.mode === 'solo' && MAPS[k].dev))
      .sort((a, b) => (MAPS[a].dev || 0) - (MAPS[b].dev || 0));
  $('maps-p').textContent =
    (l.length < 2 ? 'Untuk main bersama teman baru ada satu peta. ' : '') +
    'Lingkaran putih adalah titik mulai dengan tambang utamanya, kotak kuning adalah tambang emas lain.';
  const h = l
    .map(k => {
      const m = MAPS[k],
        no = cap(k) < n,
        on = k === lob.map;
      return `<button class="mp${on ? ' on' : ''}" data-m="${k}"${no ? ' disabled' : ''} aria-pressed="${on}"><canvas width="516" height="516"></canvas><span><b>${m.n}</b><small>${mapT(k)}</small><span class="d">${no ? `Tidak cukup untuk ${n} pemain yang sudah ada di room.` : m.d}</span></span>${on ? '<em>Dipakai</em>' : ''}</button>`;
    })
    .join('');
  if (paintMaps.h !== h) {
    $('mp-l').innerHTML = paintMaps.h = h;
    for (const b of $('mp-l').children) prevMap(b.firstChild, b.dataset.m, 1);
  }
};
$('l-mode').onclick = e => {
  const v = e.target.closest('[data-v]')?.dataset.v;
  if (v == null || lob.mode !== 'host') return;
  lob.mlm = +v;
  lobChanged();
};
$('l-sl').onclick = e => {
  const v = e.target.closest('[data-k]')?.dataset.k;
  if (!v || lob.mode !== 'host') return;
  lob.sl = +v;
  mem.set('sulit', lob.sl);
  lobChanged();
  $('l-sl').querySelector(`[data-k="${v}"]`)?.focus();
};
$('l-maps').onclick = () => {
  paintMaps();
  $('maps').showModal();
  $('maps').scrollTop = 0;
  $('mp-l').querySelector('.on')?.focus();
};
$('maps-x').onclick = () => $('maps').close();
$('mp-l').onclick = e => {
  const k = e.target.closest('[data-m]')?.dataset.m;
  if (!k) return;
  $('maps').close();
  if (k === lob.map || lob.mode === 'guest') return;
  lob.map = k;
  if (okMap(k)) mem.set('peta2', k);
  fit(cap());
  lobChanged();
};
$('l-add').onclick = () => {
  if (lob.rows.length >= cap()) return;
  lob.rows.push({ l: 2, id: '', name: '', col: freeCol(), team: 0, w: 0 });
  lobChanged();
};
$('l-back').onclick = () => {
  if (lob.mode === 'solo') view('start');
  else {
    nanti.leaveRoom();
    view('room');
  }
};
$('l-go').onclick = () => busyBtn($('l-go'), () => startGame(lob.rows));

$('h-solo').onclick = () => openLobby('solo');
$('h-team').onclick = () => view('room');
$('h-cont').onclick = () =>
  busyBtn($('h-cont'), () => {
    const s = mem.get('save');
    if (!s) return;
    leaveHome();
    nanti.load(s);
    if (s.code) nanti.makeRoom(s.code);
  });
/* menyiapkan peta besar butuh beberapa saat, jadi tombolnya diberi tulisan dulu sebelum f dijalankan */
const busyBtn = (b, f) => {
  if (b.disabled) return;
  const t = b.textContent;
  b.disabled = true;
  b.textContent = 'Menyiapkan peta...';
  setTimeout(() => {
    try {
      f();
    } finally {
      b.disabled = false;
      b.textContent = t;
    }
  }, 50);
};
/* titik mulai tiap baris: yang satu aliansi berdampingan, dan jarak antar aliansi dibuat sejauh dan serata mungkin */
/* tiga tombol tingkat kesulitan, dipakai di layar Bertahan Malam dan di room */
const sulitH = (v, mati?) =>
  Object.entries<any>(SULIT)
    .map(([k, d]) => `<button data-k="${k}" aria-pressed="${+k === v}"${mati ? ' disabled' : ''}><b>${d.n}</b><span>${d.d}</span></button>`)
    .join('');
const seats = (rows, n = cap(), rnd = Math.random) => {
  const G = [],
    o = [];
  rows.forEach((r, i) => {
    const g = r.team && G.find(g => rows[g[0]].team === r.team);
    g ? g.push(i) : G.push([i]);
  });
  for (let i = G.length; i-- > 1;) {
    const j = Math.floor(rnd() * (i + 1));
    [G[i], G[j]] = [G[j], G[i]];
  }
  const off = Math.floor(rnd() * n),
    gap = (n - rows.length) / G.length;
  let p = 0;
  for (const g of G) {
    for (const i of g) o[i] = (Math.floor(p++ + 1e-6) + off) % n;
    p += gap;
  }
  return o;
};
const rowBot = (r, slot) => [slot, r.l, null, null, null, null, 0, 0, null, r.team, r.col, r.name, r.id];
const startGame = rows => {
  if (lob.mlm) rows = rows.map(r => ({ ...r, team: 0 }));
  const host = NET.role === 'host',
    at = seats(rows),
    me = rows[0];
  /* bersama teman selalu memakai angka bawaan, karena layar teman menghitung dari angka yang sama */ if (host) {
    Object.assign(tune, TUNE0);
    useData();
  }
  leaveHome();
  nanti.load(null, {
    map: lob.map,
    slot: at[0],
    bots: rows.slice(1).map((r, i) => rowBot({ ...r, name: r.l ? `Bot ${BOT[r.l].n} ${i + 2}` : r.name }, at[i + 1])),
    me: [me.team, me.col, me.name],
    mode: lob.mlm ? 'malam' : '',
    sl: lob.sl,
    hero: mem.get('heroM') || 'knight'
  });
  if (host) nanti.goLive();
};
/* menggeser gambar ke samping sebanyak k piksel. Batas lebarnya sama dengan aturan layar awal di gaya.css */
const lebar = matchMedia('(min-width: 700px) and (min-aspect-ratio: 5/4)'),
  geser = k => {
    const v = (cam as any).view;
    if (v && v.offsetX !== k) cam.setViewOffset(kini.W, kini.H, k, v.offsetY, kini.W, kini.H);
  };
/* layar awal dibuka atau ditutup. Tombol utama di semua bagan, Cara main, dan Setting ikut berganti tulisan, karena di layar awal belum ada permainan yang dilanjutkan */
const atHome = on => {
  kini.demo = on;
  if (!on) geser(0);
  document.body.classList.toggle('home', on);
  $('home').hidden = !on;
  for (const k of ['mon', 'char', 'bld', 'items', 'how', 'set']) $(k).querySelector('.row .go').textContent = on ? 'Tutup' : 'Lanjut main';
};
const leaveHome = () => atHome(false);
const toHome = () => {
  keepSave(true);
  nanti.leaveRoom();
  for (const d of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) d.close();
  atHome(true);
  K.clear();
  $('toast').classList.remove('on');
  view('start');
  showcase();
};
/* pemandangan di belakang layar awal: kota kecil di peta uji coba tanpa monster. Pekerjanya sungguh bekerja */
const showcase = () => {
  nanti.load(null, { map: 'uji', empty: 1 });
  const [hx, hz] = HALL,
    put = (t, x, z, k?) => {
      let b = null,
        m = 12;
      const s = B[t].s;
      for (let j = 1; j < kini.N - s; j++)
        for (let i = 1; i < kini.N - s; i++) {
          const d = Math.hypot(i - x, j - z);
          if (d < m && canPlace(t, i, j)) {
            m = d;
            b = [i, j];
          }
        }
      if (!b) return null;
      const o = addBld(t, ...b, 1);
      if (k) setKind(o, k);
      return o;
    },
    unit = (t, x, z, lv?) => {
      const f = U[t].air
        ? [Math.floor(x), Math.floor(z)]
        : freeNear(x, z, new Set(kini.units.map(u => idx(Math.floor(u.x), Math.floor(u.z)))));
      if (!f) return null;
      const u = addUnit(t, f[0] + 0.5, f[1] + 0.5);
      u.face = 0.45;
      if (U[t].air) u.alt = FLY;
      if (lv) u.lv = lv;
      return u;
    };
  setLv(addBld('hall', hx, hz, 1), 3);
  put('rax', hx + 8, hz - 3);
  put('altar', hx + 8, hz + 5);
  put('smith', hx + 1, hz - 6);
  put('house', hx - 5, hz - 4);
  put('house', hx - 5, hz - 1);
  put('house', hx - 7, hz - 4);
  put('tower', hx + 13, hz + 2, 'bow');
  put('tower', hx - 4, hz + 9, 'cannon');
  put('mill', hx - 3, hz + 6);
  for (let i = 0; i < 4; i++) {
    const u = unit('worker', hx - 3, hz + 3 + i);
    if (u) gold(u, kini.mines[0]);
  }
  for (let i = 0; i < 4; i++) {
    const u = unit('worker', hx - 2 + i, hz + 8);
    if (u) wood(u, nearTree(u.x, u.z));
  }
  [
    ['knight', 2, 8, 3],
    ['hunter', 4, 8, 3],
    ['sage', 6, 8, 3],
    ['healer', 0, 8, 3]
  ].forEach(([t, x, z, l]) => unit(t, hx + x, hz + z, l));
  for (let i = 0; i < 5; i++) {
    unit('soldier', hx - 1 + i * 1.6, hz + 10);
    unit('archer', hx - 1 + i * 1.6, hz + 11.4);
  }
  unit('mortar', hx + 8.5, hz + 10);
  unit('ballista', hx + 10.5, hz + 10);
  unit('airship', hx + 7, hz + 1);
  unit('warship', hx - 6, hz + 4);
  kini.sel = [];
};
/* kamera layar awal: mengayun pelan mengitari kota */
const demoCam = () => {
  const a = 0.5 + (calm ? 0 : Math.sin(performance.now() * 0.00007) * 0.38),
    r = 25 * Math.max(1, 1.05 / cam.aspect),
    x = HALL[0] + 3.5,
    z = HALL[1] + 4;
  geser(lebar.matches ? Math.round(kini.W * -0.14) : 0);
  cam.position.set(x + Math.sin(a) * r, r * 0.56, z + Math.cos(a) * r);
  cam.lookAt(x, cam.aspect < 1 ? 1.5 : 3.4, z);
  cam.updateMatrixWorld();
  Object.assign(eye, { x, z, tx: x, tz: z, d: 30, td: 30 });
};

/* menang atau kalah. Kalahnya ditentukan stepFate. S.fate = yang sudah diberitahukan: 1 = menang, 2 = kalah */
const fateSheet = () => {
  if (kini.demo || kini.mlm) return;
  const k = S.out ? 2 : won() ? 1 : 0;
  if (!k || S.fate >= k) return;
  S.fate = k;
  sfx(k === 2 ? 'lose' : 'win');
  const n = alive().length,
    pal = alive().some(f => +f && mates(0, +f));
  for (const d of document.querySelectorAll<HTMLDialogElement>('dialog[open]')) d.close();
  $('e-h').textContent = k === 2 ? 'Kerajaanmu runtuh' : pal ? 'Aliansimu menang' : 'Kamu menang';
  $('e-p').textContent =
    k === 2
      ? `Bangunan, pekerja, dan pasukanmu habis. Kamu bertahan ${lasts(S.end || S.time)}, dan masih ada ${n} kerajaan yang berdiri.${NET.role === 'host' ? ' Biarkan halaman ini terbuka supaya temanmu bisa lanjut main.' : ''}`
      : `Semua lawan sudah kalah. Kamu bertahan ${lasts(S.time)}.`;
  $('e-stay').hidden = false;
  $('e-stay').textContent = k === 2 ? 'Tonton dulu' : 'Lanjut main';
  K.clear();
  $('end').showModal();
};
nanti.fateSheet = fateSheet;

$('e-out').onclick = $('w-out').onclick = () => toHome();
$('e-stay').onclick = () => $('end').close();
$('w-close').onclick = () => $('how').close();
/* tombol suara di bilah atas dan layar awal, dan volumenya di Setting. Pilihannya diingat di browser ini */
const paintSnd = () => {
  const on = AU.on && AU.vol > 0,
    p = Math.round(AU.vol * 100);
  for (const id of ['b-snd', 'h-snd']) {
    const b = $(id);
    b.innerHTML = `<svg class="i"><use href="#s-${on ? 'snd' : 'mute'}"/></svg>`;
    b.title = on ? 'Matikan suara' : 'Nyalakan suara';
    b.setAttribute('aria-label', b.title);
  }
  $('w-vol').value = on ? p : 0;
  $('o-vol').textContent = on ? p + '%' : 'Mati';
  const q = Math.round(MU.vol * 100);
  $('w-mus').value = q;
  $('o-mus').textContent = q ? q + '%' : 'Mati';
};
const setSnd = (on, v = AU.vol, m = MU.vol) => {
  AU.on = on;
  AU.vol = v || 0.6;
  MU.vol = m;
  volMus();
  mem.set('snd', [on ? 1 : 0, AU.vol, MU.vol]);
  if (on) wake();
  else AU.ctx?.suspend().catch(() => {});
  paintSnd();
};
{
  const s = mem.get('snd');
  if (Array.isArray(s) && s[1] > 0 && s[1] <= 1) {
    AU.on = !!s[0];
    AU.vol = s[1];
    if (s[2] >= 0 && s[2] <= 1) MU.vol = s[2];
  }
  paintSnd();
  $('w-mus').oninput = e => setSnd(AU.on, AU.vol, +e.target.value / 100);
  $('b-snd').onclick = $('h-snd').onclick = () => setSnd(!AU.on);
  $('w-vol').oninput = e => {
    const v = +e.target.value / 100;
    setSnd(v > 0, v || AU.vol);
  };
  $('w-vol').onchange = () => sfx('good');
  for (const k of ['pointerdown', 'pointerup', 'keydown']) addEventListener(k, wake, true);
  addEventListener('click', e => {
    if (e.target.closest?.('button,summary')) sfx('tap');
  });
  setTimeout(bake, 300);
}
$('b-how').onclick = $('h-how').onclick = () => {
  K.clear();
  $('how').showModal();
  $('how').scrollTop = 0;
};
/* menu Setting: pintu ke semua bagan dan Cara main, volume, dan keluar. Bagannya dibuka setelah menu ini tertutup, dan data-set = tombol di bagan untuk kembali ke sini */
const setSheet = () => {
  $('w-out').textContent = NET.role === 'host' ? 'Tutup room dan keluar' : 'Keluar ke layar awal';
  K.clear();
  $('set').showModal();
  $('set').scrollTop = 0;
};
nanti.setSheet = setSheet;

$('b-home').onclick = () => nanti.hallGo();
$('b-set').onclick = $('h-set').onclick = setSheet;
$('set-x').onclick = () => $('set').close();
$('set-l').addEventListener(
  'click',
  e => {
    if (e.target.closest('button')) $('set').close();
  },
  true
);
for (const b of document.querySelectorAll<HTMLElement>('[data-set]'))
  b.onclick = () => {
    b.closest('dialog').close();
    setSheet();
  };

export {
  sulitH,
  MAXP,
  cap,
  clean,
  demoCam,
  fateSheet,
  fit,
  freeCol,
  keepSave,
  lastMap,
  leaveHome,
  lob,
  lobChanged,
  mem,
  okMap,
  openLobby,
  paintLobby,
  rowBot,
  seats,
  setSheet,
  startGame,
  toHome,
  view
};
