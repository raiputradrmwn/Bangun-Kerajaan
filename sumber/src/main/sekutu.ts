/* Aliansi di Bertahan Malam. Semua kerajaan mulai sendiri-sendiri, lalu boleh saling mengajak atau menyerah selama permainan.
   kini.mlm.aj = ajakan yang belum dijawab: [[dari, ke, detik kedaluwarsa, 1 kalau menyerah, detik bot menjawab], ...]. kini.mlm.tk = {"dari>ke": detik boleh mengajak lagi}
   Nomor aliansinya memakai SIDES[f].team, sama dengan mode perang */
import { kini, nanti } from '../inti/kini';
import { S, SIDES, isBot, mates, purse } from '../inti/kerajaan';
import { hallLv, hpOf, maxHp } from '../tempur/hp';
import { idle } from './unit';
import { tellTo } from './sumberdaya';
import { balai, pihak, semua, tentara } from './malam';

/* maks = anggota paling banyak, tunggu = lamanya ajakan berlaku, jeda = jarak antar ajakan ke kerajaan yang sama, upeti = bagian emas dan batu bara yang diberikan yang menyerah */
const SEKUTU = { maks: 3, tunggu: 45, jeda: 60, upeti: 0.5 };
const nama = f => purse(f).name || (f ? 'Kerajaan lain' : 'Kamu'),
  /* anggota aliansi f yang masih berdiri, termasuk f sendiri */
  anggota = f => semua().filter(g => mates(f, g)),
  /* semua pemain yang masih bermain diberi tahu, kecuali yang ada di daftar x */
  kabar = (t, x = [], s = 6) => {
    for (const q of pihak()) if (!x.includes(q)) tellTo(q, t, s);
  },
  ajakan = (f, g) => kini.mlm.aj?.find(a => a[0] === f && a[1] === g);
/* alasan f tidak bisa mengajak g, kosong = bisa */
const tolakAjak = (f, g): string => {
  const A = SIDES[f],
    G = SIDES[g];
  if (!A || !G || f === g || A.out || G.out) return 'Kerajaan itu sudah tidak ada.';
  if (mates(f, g)) return `${nama(g)} sudah sekutumu.`;
  if (A.team && G.team) return `${nama(g)} sudah punya aliansi lain. Keluar dulu dari aliansimu kalau mau bergabung.`;
  const n = anggota(f).length + anggota(g).length;
  if (n > SEKUTU.maks) return `Aliansi paling banyak ${SEKUTU.maks} kerajaan.`;
  if (ajakan(f, g)) return `Ajakanmu ke ${nama(g)} belum dijawab.`;
  const t = kini.mlm.tk?.[f + '>' + g] - S.time;
  return t > 0 ? `${nama(g)} baru saja menjawab. Coba lagi ${Math.ceil(t)} detik lagi.` : '';
};
const jeda = (f, g) => {
  (kini.mlm.tk ??= {})[f + '>' + g] = S.time + SEKUTU.jeda;
};
/* yang baru bersekutu berhenti saling menyerang, dan rombongan bot yang sedang menuju kota sekutunya pulang */
const damai = () => {
  for (const u of kini.units) {
    const e = u.task?.t === 'atk' && u.task.e;
    if (e && u.foe !== 1 && e.foe !== 1 && e.k !== 'dum' && !u.duel && mates(u.foe, e.foe)) idle(u);
  }
  for (const b of kini.bots)
    if (b.m?.q && b.m.kind === 'raid' && mates(b.foe, b.m.f)) {
      for (const u of b.m.q) {
        u.lead = null;
        if (!u.dead) idle(u);
      }
      b.m = { s: 'home' };
    }
};
const gabung = (f, g) => {
  const pakai = new Set(Object.values(SIDES).map((P: any) => P.team));
  let t = SIDES[f].team || SIDES[g].team;
  for (let i = 1; !t; i++) if (!pakai.has(i)) t = i;
  SIDES[f].team = SIDES[g].team = t;
  kini.mlm.aj = kini.mlm.aj.filter(a => !mates(a[0], a[1]));
  damai();
};
/* f mengajak g. serah = f menyerah: kalau diterima, sebagian emas dan batu baranya menjadi milik g */
const minta = (f, g, serah = 0) => {
  const m = kini.mlm,
    no = tolakAjak(f, g);
  if (no) {
    tellTo(f, no, 4);
    return false;
  }
  m.aj ??= [];
  /* dua-duanya mau: langsung jadi */
  if (ajakan(g, f)) return jawab(f, g, true);
  m.aj.push([f, g, S.time + SEKUTU.tunggu, serah ? 1 : 0, isBot(g) ? S.time + 3 + Math.random() * 3 : 0]);
  tellTo(f, serah ? `Kamu menawarkan menyerah ke ${nama(g)}.` : `Ajakan bersekutu dikirim ke ${nama(g)}.`, 4);
  return true;
};
/* g menjawab ajakan dari f */
const jawab = (g, f, ya, sebab = '') => {
  const m = kini.mlm,
    a = ajakan(f, g);
  if (!a) return false;
  m.aj = m.aj.filter(x => x !== a);
  jeda(f, g);
  if (ya && tolakAjak(f, g).startsWith('Aliansi paling')) {
    tellTo(g, `Aliansi paling banyak ${SEKUTU.maks} kerajaan.`, 5);
    ya = false;
  }
  if (!ya || SIDES[f].out || SIDES[g].out || (SIDES[f].team && SIDES[g].team)) {
    tellTo(f, `${nama(g)} menolak${sebab ? ': ' + sebab : '.'}`, 6);
    return false;
  }
  let upeti = 0;
  if (a[3]) {
    const P = SIDES[f],
      Q = SIDES[g],
      c = Math.floor((P.coal || 0) * SEKUTU.upeti);
    upeti = Math.floor(P.gold * SEKUTU.upeti);
    P.gold -= upeti;
    Q.gold += upeti;
    P.coal = (P.coal || 0) - c;
    Q.coal = (Q.coal || 0) + c;
  }
  gabung(f, g);
  tellTo(f, `Kamu dan ${nama(g)} sekarang bersekutu.${a[3] ? ` Kamu memberi ${upeti} emas.` : ''}`, 7);
  tellTo(g, `Kamu dan ${nama(f)} sekarang bersekutu.${a[3] ? ` Kamu mendapat ${upeti} emas.` : ''}`, 7);
  kabar(`${nama(f)} ${a[3] ? 'menyerah ke' : 'bersekutu dengan'} ${nama(g)}.`, [f, g], 5);
  return true;
};
/* f keluar dari aliansinya. Kalau tinggal satu anggota, aliansinya bubar */
const keluar = f => {
  const l = anggota(f).filter(g => g !== f);
  if (!SIDES[f]?.team) return false;
  SIDES[f].team = 0;
  for (const g of l) {
    jeda(f, g);
    jeda(g, f);
    tellTo(g, `${nama(f)} keluar dari aliansimu.`, 7);
  }
  if (l.length === 1) SIDES[l[0]].team = 0;
  tellTo(f, 'Kamu keluar dari aliansi. Bekas sekutumu sekarang bisa menyerangmu.', 6);
  return true;
};

/* ===== BOT ===== kuat = kekuatan tempur satu kerajaan */
const kuat = f => nanti.might(kini.units.filter(u => (u.foe || 0) === f && !u.duel && !u.camp && tentara(u))) * (1 + 0.15 * hallLv(f)),
  /* f baru saja menyerang g */
  diserang = (f, g) =>
    [...kini.blds, ...kini.units].some(
      e => (e.foe || 0) === g && !e.duel && e.last && (e.last.foe || 0) === f && S.time - (e.lastT ?? -999) < 90
    );
const pikir = a => {
  const [f, g, , serah] = a;
  if (serah) return jawab(g, f, true);
  if (diserang(f, g)) return jawab(g, f, false, 'kamu baru saja menyerangnya.');
  if (kuat(f) < kuat(g) * 0.7) return jawab(g, f, false, 'pasukanmu masih terlalu lemah.');
  return jawab(g, f, true);
};
const jauh = (f, g) => {
  const a = balai(f)[0],
    b = balai(g)[0];
  return a && b ? Math.hypot(a.x - b.x, a.z - b.z) : 1e9;
};
/* tiap fajar mulai malam kedua kadang ada bot yang mengajak tetangganya, atau dua bot bersekutu sendiri */
const fajarSekutu = () => {
  const m = kini.mlm;
  if (m.n < 2) return;
  const bot = semua().filter(f => isBot(f) && anggota(f).length < SEKUTU.maks),
    dekat = (f, l) => l.filter(g => g !== f && !tolakAjak(f, g)).sort((a, b) => jauh(f, a) - jauh(f, b))[0],
    acak = l => l[Math.floor(Math.random() * l.length)];
  if (Math.random() < 0.6) {
    const p = acak(pihak()),
      f =
        p != null
          ? dekat(
              p,
              bot.filter(f => !tolakAjak(f, p))
            )
          : null;
    if (f != null) minta(f, p);
  }
  if (Math.random() < 0.5) {
    const f = acak(bot.filter(f => !m.aj?.some(a => a[0] === f))),
      g = f != null ? dekat(f, bot) : null;
    if (g != null) minta(f, g);
  }
};
/* satu detik sekali */
const stepSekutu = () => {
  const m = kini.mlm;
  for (const a of [...(m.aj || [])]) {
    if (!m.aj.includes(a)) continue;
    if (SIDES[a[0]]?.out !== false || SIDES[a[1]]?.out !== false) m.aj = m.aj.filter(x => x !== a);
    /* bot yang mengambil alih kerajaan teman juga menjawab */ else if (isBot(a[1]) && S.time >= a[4]) pikir(a);
    else if (S.time >= a[2]) jawab(a[1], a[0], false, 'ajakannya tidak dijawab.');
  }
  /* bot yang Balainya hampir roboh karena diserang pemain menawarkan menyerah */
  for (const b of kini.bots) {
    if (b.out || b.human || b.team) continue;
    const h = balai(b.foe).sort((p, q) => q.lv - p.lv)[0],
      f = h?.last && S.time - h.lastT < 6 ? h.last.foe || 0 : 1;
    if (f !== 1 && !isBot(f) && hpOf(h) < maxHp(h) * 0.5 && !tolakAjak(b.foe, f)) minta(b.foe, f, 1);
  }
};
/* perintah aliansi dari tombol: aj = mengajak, ajs = menyerah, ajt = terima, ajx = tolak, ajk = keluar */
const perintahSekutu = (f, k, g) =>
  k === 'aj'
    ? minta(f, g)
    : k === 'ajs'
      ? minta(f, g, 1)
      : k === 'ajt'
        ? jawab(f, g, true)
        : k === 'ajx'
          ? jawab(f, g, false)
          : k === 'ajk' && keluar(f);
nanti.stepSekutu = stepSekutu;
nanti.fajarSekutu = fajarSekutu;

export { SEKUTU, anggota, jawab, keluar, minta, perintahSekutu, stepSekutu, tolakAjak };
