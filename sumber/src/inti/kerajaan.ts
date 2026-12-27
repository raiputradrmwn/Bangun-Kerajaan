/* Keadaan permainan: tiap kerajaan, sekutu, dan daftar unit serta bangunan. */
import { kini, nanti } from './kini';
import { HERO_LV, HERO_MAX } from '../data/hero';
import { TUNE0 } from '../data/aturan';
import { BERKAH, MLM } from '../data/malam';

const tune = { ...TUNE0 },
  S: any = {
    gold: 0,
    wood: 0,
    coal: 0,
    makan: 0,
    pause: false,
    time: 0,
    tech: { atk: 0, def: 0, mach: 0, bld: 0 },
    roster: {},
    team: 0,
    col: 0,
    name: 'Kamu',
    out: false
  };
nanti.tune = tune;

/* pihak = angka foe di unit dan bangunan: kosong atau 0 = pemain di layar ini, 1 = monster dan musuh latihan, 2 ke atas = bot atau teman di titik mulai ke (foe - 2). SIDES = emas, kayu, upgrade, hero, warna (col), dan aliansi (team, 0 = sendiri) tiap pihak, purse = milik pihak f.
   owner = a dan b milik pihak yang sama. mates = pihak f dan g sama atau satu aliansi, jadi tidak bisa saling menyerang. ally = a dan b sepihak atau sekutu. hostile = e lawan pemain */
const SIDES = { 0: S },
  NONE = { gold: 0, wood: 0, coal: 0, makan: 0, tech: { atk: 0, def: 0, mach: 0, bld: 0 }, roster: {} },
  purse: (f?: any) => any = f => SIDES[f || 0] || NONE,
  owner = (a, b) => (a.foe || 0) === (b.foe || 0),
  mates = (f, g) => {
    f = f || 0;
    g = g || 0;
    if (f === g) return true;
    const t = SIDES[f]?.team;
    return !!t && t === SIDES[g]?.team;
  },
  ally = (a, b) => mates(a.foe, b.foe),
  hostile = e => !!e?.foe && !mates(0, e.foe);
/* BOT = tingkat bot. pop = bagian dari populasi maksimum bot (tune.botPop, terpisah dari pemain), hall = level Balai tertinggi, tower = jumlah Menara Jaga, hero = jumlah hero, rk = rank monster yang diburu, work = jumlah pekerja di kota pertama, ex = Balai tambahan di tambang baru, tb = detik mulai memagari kotanya dengan tembok dan gerbang (0 = tidak pernah). Emas dan kayunya mengikuti aturan yang sama dengan pemain.
   BOTT = hunt: detik mulai berburu, gap: jeda setelah tiap perburuan atau serangan, war: detik mulai bisa menyerang wilayah lain dan tambang yang dijaga, lv: level hero tertinggi. XPK = XP untuk hero yang mengalahkan unit lawan: unit % dari harganya, hero % dari total XP-nya */
const BOT = {
    1: { n: 'Mudah', pop: 1 / 3, hall: 1, tower: 3, hero: 1, rk: ['F', 'E'], work: 8, ex: 1, tb: 0, k: '#8fd16a' },
    2: { n: 'Normal', pop: 2 / 3, hall: 2, tower: 5, hero: 2, rk: ['F', 'E', 'D', 'C'], work: 12, ex: 1, tb: 600, k: '#ffc93a' },
    3: { n: 'Sulit', pop: 1, hall: 5, tower: 7, hero: 2, rk: ['F', 'E', 'D', 'C', 'B'], work: 14, ex: 2, tb: 420, k: '#c79bff' }
  },
  BOTT = { hunt: 300, gap: 120, war: 1500, lv: 3 },
  XPK = { unit: 10, hero: 20 };
/* isBot = pihak f dijalankan komputer. popMax, heroMax, topLv = populasi, jumlah hero, dan level hero tertinggi pihak f. sideN = nama pihak f, tag = tambahan di belakang nama unit atau bangunan pihak lain.
   voice = teman yang sedang dihitung gilirannya: pesan yang muncul dikirim ke layarnya, dan miliknya disebut tanpa nama. 0 = pemain di layar ini */
kini.voice = 0;
kini.demo = false; /* demo = pemandangan di belakang layar awal, bukan permainan. NET = sambungan main dengan teman: role 'host' = menghitung permainan untuk semua, 'guest' = hanya menampilkan dan mengirim perintah, '' = main sendiri. proxy = pihak teman yang perintahnya sedang dijalankan host */
/* VNET = nomor aturan main bersama. Naikkan kalau data yang dikirim atau aturannya berubah: halaman yang nomornya berbeda tidak bisa satu room, supaya jenis bangunan dan itemnya tidak tertukar */
const VNET = 10;
const NET: any = {
    role: '',
    proxy: 0,
    live: false,
    on: false,
    api: null,
    ready: false,
    room: null,
    code: '',
    name: '',
    pid: '',
    host: '',
    q: [],
    seq: 0,
    buf: [],
    ev: [],
    say: [],
    out: new Map(),
    ack: {},
    acc: 0,
    k: 0
  },
  guest = () => NET.role === 'guest';
const isBot = f => f > 1 && !!BOT[purse(f).l],
  popMax = f => (isBot(f) ? Math.floor(tune.botPop * BOT[purse(f).l].pop + 1e-6) : tune.maxPop),
  /* kini.mlm = keadaan mode Bertahan Malam, null di mode perang kerajaan. berkah = kekuatan total berkah pagi k milik pihak f, 0 kalau belum punya */
  berkah = (k, f?) => (kini.mlm ? (purse(f).berkah?.[k] || 0) * BERKAH[k].v : 0),
  heroMax = (f = 0) => (isBot(f) ? BOT[purse(f).l].hero : kini.mlm ? MLM.hero : HERO_MAX),
  topLv = (f = 0) => (isBot(f) ? BOTT.lv : kini.mlm ? MLM.level : HERO_LV),
  sideN = f => purse(f).name || '',
  tag = e => ((e.foe || 0) === kini.voice ? '' : e.foe === 1 ? ' musuh' : ` (${sideN(e.foe)})`);
/* pilihan warna kerajaan. Yang pertama sama dengan warna asli modelnya */
const TC = [
    ['Merah', '#e4532f'],
    ['Biru', '#2f6bff'],
    ['Toska', '#19d3b5'],
    ['Ungu', '#8e44e0'],
    ['Kuning', '#f2e02c'],
    ['Jingga', '#ff8c1a'],
    ['Hijau', '#2fc22f'],
    ['Merah muda', '#f06ab8'],
    ['Abu-abu', '#a9aeb3'],
    ['Biru muda', '#7cc4f5'],
    ['Hijau tua', '#0f7a4f'],
    ['Cokelat', '#7a4a26']
  ],
  TEAMS = 6,
  hueOf = e => (e.foe === 1 ? '#3a56e8' : TC[purse(e.foe).col || 0][1]);
kini.mlm = null;
kini.units = [];
kini.blds = [];
kini.mines = [];
kini.trees = [];
kini.dums = [];
kini.shots = [];
kini.drops = [];
kini.sel = [];
kini.place = null;
kini.uid = 1;

export {
  VNET,
  BOT,
  BOTT,
  NET,
  S,
  SIDES,
  TC,
  TEAMS,
  XPK,
  ally,
  berkah,
  guest,
  heroMax,
  hostile,
  hueOf,
  isBot,
  mates,
  owner,
  popMax,
  purse,
  sideN,
  tag,
  topLv,
  tune
};
