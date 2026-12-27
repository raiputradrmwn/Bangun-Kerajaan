/* Menyalakan permainan. */
import { kini, nanti } from './inti/kini';
import { $ } from './inti/dasar';
import { B, HL, HO, MW, PACE, PAIR, TW, UP, UPS, UW, gunOf, gunR, hitT, kindOf } from './data/bangunan';
import { MONS, RK, TIER, U, WITH, brood, lives, per } from './data/unit';
import { HX, KIN, KINS, LEND, SKILL, skLv } from './data/hero';
import { DROP, gabung, sisa, GOODS, ITEM, LOOT, TR, haul, odds } from './data/item';
import { BOT, BOTT, NET, S, SIDES, TC, XPK, ally, guest, hostile, mates, owner, popMax, purse, sideN, tune } from './inti/kerajaan';
import { HALL, LAIRS, MAPS, MINES, WORLD, free, siapPeta, world } from './peta/peta';
import { R } from './gambar/render';
import { GEO, TOP, mesh, unitModel } from './gambar/model';
import { ICON, cam, eye, scene } from './gambar/adegan';
import { setMap } from './gambar/panggung';
import * as M from './main/malam';
import * as K from './main/pekerjaan';
import * as G from './main/regu';
import * as PS from './main/pasukan';
import * as TP from './main/tempa';
import { SULIT, TEMPA } from './data/malam';
import { search, tersambung, untuk } from './peta/jalur';
import { nearTree, nextTree, popCap, popUsed, turn } from './main/sumberdaya';
import { AU, SND } from './suara/suara';
import { FORM, INS, MU, SONG, chord, compose, midi, musBus, playN, stepMus, stopMus, wake } from './suara/musik';
import { cue, sfx } from './suara/bunyi';
import { toast } from './antarmuka/pesan';
import { RUN, addUnit, build, fix, flee, jobOf, onJob, works } from './main/unit';
import {
  worn,
  armOf,
  auraOf,
  blk,
  boost,
  canHit,
  chill,
  dmgOf,
  gear,
  homeAt,
  hpOf,
  hurt,
  kit,
  knows,
  kv,
  lag,
  lend,
  maxHp,
  nameOf,
  opensT,
  raze,
  tier,
  worth,
  wound
} from './tempur/hp';
import { cdOf } from './tempur/jurus';
import { attack, bound, crewed, enlist, rangeOf, rank, reachOf, rivals, seek, wards, wild } from './tempur/serangan';
import { bounty, dps, giveXp, heroSt, heroes, lvNow, lvUp, mendOf, picked, priceOf, skv } from './main/hero';
import {
  ambilSemua,
  beri,
  give,
  penerima,
  BLINK,
  capOf,
  clashAt,
  dropLeft,
  fetchItem,
  fxOf,
  grab,
  handOn,
  heir,
  itemT,
  lay,
  offGround,
  putItem,
  rate,
  rebag,
  sameAt,
  shed,
  sift,
  slots,
  stepDrops,
  suits,
  swapAt,
  usable
} from './main/item';
import { cargo, enter, pace, unload } from './main/kapal';
import { follow, followNo, led, numbered, pickHero, troops } from './main/ikut';
import { again, asleep, crowd, guards, hatch, needOf, needT, settled, spot } from './main/monster';
import {
  FOLK,
  RAID,
  crews,
  folksOf,
  raidR,
  raidT,
  raiders,
  recast,
  rollRaid,
  rouse,
  sendRaid,
  settle,
  stepFolk,
  stepRaid,
  waveOf,
  waveT
} from './main/raid';
import { perish, wrecks } from './main/langkahUnit';
import {
  campsAt,
  canPlace,
  covered,
  fleet,
  gapMin,
  halangan,
  maxed,
  moreK,
  most,
  mostK,
  openR,
  penguasa,
  setLv,
  tally,
  tallyK,
  towers,
  tuan,
  upLv,
  whyNot
} from './main/bangunan';
import { campT, guardsOf, muster, stepCamp, stepWard, strays } from './main/kamp';
import { dagang } from './main/siang';
import { relTo, relWhy } from './main/pindah';
import { addBld, bagsOf, busy, buyItem, buyer, cancelRes, equip, quota, research, setKind, stockOf } from './main/toko';
import {
  ambilTambang,
  cancelPlace,
  command,
  crewOf,
  doPlace,
  jadikanGerbang,
  movePlace,
  order,
  ownN,
  pickMine,
  sendBack,
  setWork,
  startPlace,
  train
} from './main/perintah';
import { delBld } from './main/langkahBangunan';
import { bongkar, garis, pasang, tempatGerbang } from './main/tembok';
import { alive, lairPow, might, newBot, siteFor, stepFate, think, won } from './bot/bot';
import { aim, pick, scr, select } from './antarmuka/kamera';
import { drawMini, prevMap, vacant, warm } from './antarmuka/petaMini';
import { act, ui } from './antarmuka/panel';
import { backT, homeT, lootT, simBag } from './antarmuka/tabelData';
import { GUIDE, LORE, ROLE, bldSheet, charSheet, itemSheet, monSheet } from './antarmuka/bagan';
import { camp, clearFoes } from './antarmuka/alatUji';
import { cap, clean, fit, leaveHome, lob, mem, okMap, openLobby, seats, startGame, toHome, view } from './antarmuka/lobi';
import { load, save } from './main/simpan';
import { WEB, hashCode, joinRoom, makeRoom } from './teman/room';
import { cmdOut, EN, asSide, guestTick, hostTick, netTake, okAct, puppet, recB, recS, recU, runCmd } from './teman/siaran';
import { SPOT, simDuel, simOf, simSiege, startDuel } from './main/simulasi';
import { step } from './main/langkah';
import { visuals } from './gambar/gerak';
import { setAngka, setGfx, size } from './gambar/mutu';
import { frame, sim } from './inti/putaran';

$('w-gfx').onchange = e => setGfx(+e.target.value);
$('w-ang').onchange = e => setAngka(e.target.checked);
const start = d => {
  setGfx(+mem.get('gfx') || 0, true);
  setAngka(+mem.get('angka'), true);
  addEventListener('error', e => toast('Ada error di game: ' + e.message, 8));
  size();
  if (d?.v) {
    load(d);
    if (d.code) makeRoom(d.code);
  } else {
    toHome();
    if (WEB && hashCode()) view('room');
  }
  aim(1);
  drawMini();
  new ResizeObserver(size).observe($('app'));
  $('boot').remove();
  requestAnimationFrame(frame);
};
window.rts = {
  SULIT,
  dagang,
  siapPeta,
  kini,
  relTo,
  relWhy,
  malam: M,
  kerja: K,
  regu: G,
  pasukan: PS,
  tempa: TP,
  TEMPA,
  nanti,
  get mlm() {
    return kini.mlm;
  },
  cmdOut,
  worn,
  give,
  ambilSemua,
  beri,
  penerima,
  gabung,
  sisa,
  tuan,
  halangan,
  penguasa,
  ambilTambang,
  delBld,
  bongkar,
  garis,
  pasang,
  tempatGerbang,
  jadikanGerbang,
  tersambung,
  untuk,
  get pagar() {
    return kini.pagar;
  },
  FOLK,
  folksOf,
  recast,
  rouse,
  settle,
  crews,
  stepFolk,
  bound,
  crewed,
  stepWard,
  mostK,
  moreK,
  strays,
  campsAt,
  MW,
  GOODS,
  PAIR,
  kindOf,
  tallyK,
  muster,
  guardsOf,
  stepCamp,
  campT,
  buyItem,
  buyer,
  stockOf,
  quota,
  bagsOf,
  GEO,
  mesh,
  unitModel,
  ICON,
  okAct,
  recU,
  recB,
  recS,
  skLv,
  fxOf,
  clashAt,
  sameAt,
  lvNow,
  simBag,
  tally,
  most,
  opensT,
  BLINK,
  dropLeft,
  offGround,
  stepDrops,
  RUN,
  flee,
  onJob,
  jobOf,
  works,
  setWork,
  pickMine,
  MU,
  INS,
  SONG,
  FORM,
  compose,
  midi,
  chord,
  musBus,
  playN,
  stopMus,
  stepMus,
  waveOf,
  waveT,
  raidT,
  raidR,
  sendBack,
  crewOf,
  gunR,
  HO,
  upLv,
  gunOf,
  setLv,
  AU,
  SND,
  sfx,
  cue,
  wake,
  fleet,
  maxed,
  train,
  RAID,
  LAIRS,
  rollRaid,
  sendRaid,
  raiders,
  stepRaid,
  crowd,
  again,
  backT,
  WITH,
  brood,
  lives,
  homeT,
  guards,
  settled,
  spot,
  asleep,
  set nap(v) {
    kini.nap = v;
  },
  MAPS,
  WORLD,
  world,
  setMap,
  charSheet,
  bldSheet,
  itemSheet,
  TR,
  GUIDE,
  LORE,
  ROLE,
  vacant,
  NET,
  TC,
  lob,
  view,
  startGame,
  openLobby,
  cap,
  fit,
  okMap,
  prevMap,
  warm,
  toHome,
  leaveHome,
  makeRoom,
  joinRoom,
  hostTick,
  guestTick,
  netTake,
  EN,
  asSide,
  runCmd,
  mates,
  ally,
  owner,
  hostile,
  sideN,
  alive,
  won,
  stepFate,
  turn,
  sim,
  puppet,
  clean,
  mem,
  seats,
  addUnit,
  fix,
  build,
  wound,
  get demo() {
    return kini.demo;
  },
  get bots() {
    return kini.bots;
  },
  BOT,
  BOTT,
  XPK,
  SIDES,
  purse,
  think,
  might,
  bounty,
  siteFor,
  newBot,
  lairPow,
  popMax,
  get map() {
    return kini.MAPK;
  },
  get slot() {
    return kini.SLOT;
  },
  get N() {
    return kini.N;
  },
  HALL,
  MINES,
  free,
  search,
  cam,
  R,
  scene,
  land: (x, z) => kini.land(x, z),
  RK,
  TIER,
  MONS,
  get lairs() {
    return kini.lairs;
  },
  hatch,
  wild,
  needOf,
  needT,
  monSheet,
  UP,
  SKILL,
  simDuel,
  startDuel,
  dps,
  per,
  cdOf,
  get arena() {
    return kini.arena;
  },
  blk,
  picked,
  heroSt,
  priceOf,
  perish,
  skv,
  dmgOf,
  maxHp,
  heroes,
  giveXp,
  lvUp,
  popUsed,
  busy,
  save,
  load,
  step,
  S,
  tune,
  get units() {
    return kini.units;
  },
  get blds() {
    return kini.blds;
  },
  get mines() {
    return kini.mines;
  },
  get dums() {
    return kini.dums;
  },
  get shots() {
    return kini.shots;
  },
  U,
  B,
  HL,
  hpOf,
  canHit,
  popCap,
  canPlace,
  cargo,
  pace,
  unload,
  hurt,
  wards,
  wrecks,
  rangeOf,
  boost,
  rebag,
  auraOf,
  armOf,
  ITEM,
  slots,
  gear,
  itemT,
  fetchItem,
  putItem,
  lay,
  covered,
  openR,
  ownN,
  homeAt,
  UW,
  UPS,
  KIN,
  KINS,
  LEND,
  DROP,
  LOOT,
  haul,
  lootT,
  odds,
  shed,
  heir,
  handOn,
  capOf,
  suits,
  swapAt,
  grab,
  kit,
  knows,
  kv,
  lend,
  mendOf,
  tier,
  usable,
  rate,
  sift,
  gapMin,
  whyNot,
  simOf,
  simSiege,
  TW,
  TOP,
  SPOT,
  hitT,
  equip,
  cancelRes,
  setKind,
  lag,
  chill,
  nameOf,
  worth,
  raze,
  towers,
  research,
  reachOf,
  attack,
  startPlace,
  movePlace,
  doPlace,
  cancelPlace,
  get place() {
    return kini.place;
  },
  get sel() {
    return kini.sel;
  },
  addBld,
  HX,
  get drops() {
    return kini.drops;
  },
  camp,
  clearFoes,
  numbered,
  pickHero,
  follow,
  followNo,
  led,
  troops,
  seek,
  rivals,
  rank,
  order,
  pick,
  enlist,
  visuals,
  enter,
  PACE,
  get trees() {
    return kini.trees;
  },
  nearTree,
  nextTree,
  scr,
  act,
  eye,
  select,
  command,
  ui
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => (kini.demo || guest() ? {} : { ...save(), code: NET.role === 'host' ? NET.code : '' }));
if (hot?.ready) hot.ready(start);
else start(hot?.data ?? {});
