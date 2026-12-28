/* Penghubung antar modul, supaya tidak ada modul yang saling mengimpor berputar.
 kini = keadaan yang berubah-ubah dan dipakai banyak modul. Nilai awalnya diisi oleh modul pemiliknya.
 nanti = fungsi dari modul yang dimuat belakangan. Diisi begitu modulnya dimuat, jadi hanya boleh dipanggil saat permainan sudah berjalan. */
export const kini = {
  /* inti/kerajaan */
  mlm: undefined as any,
  jenisMalam: undefined as any,
  oborL: [] as any,
  terang: undefined as any,
  blds: undefined as any,
  demo: undefined as any,
  drops: undefined as any,
  dums: undefined as any,
  mines: undefined as any,
  place: undefined as any,
  petaG: null as any,
  popL: false as any,
  sel: undefined as any,
  shots: undefined as any,
  trees: undefined as any,
  uid: undefined as any,
  units: undefined as any,
  voice: undefined as any,
  /* peta/peta */
  /* peta yang sedang terlihat, isi WORLD */ peta: undefined as any,
  MAPK: undefined as any,
  N: undefined as any,
  SLOT: undefined as any,
  dirt: undefined as any,
  dry: undefined as any,
  land: undefined as any,
  occ: undefined as any,
  /* gambar/adegan */
  H: undefined as any,
  W: undefined as any,
  /* gambar/partikel */
  ghost: undefined as any,
  zones: undefined as any,
  /* peta/jalur */
  reach1: undefined as any,
  /* pagar = ada tembok atau gerbang yang berdiri di peta */
  pagar: false as any,
  /* main/sumberdaya */
  hush: undefined as any,
  /* main/monster */
  lairs: undefined as any,
  lq: undefined as any,
  nap: undefined as any,
  /* main/raid */
  prey: undefined as any,
  raidN: undefined as any,
  /* bot/bot */
  bots: undefined as any,
  fq: undefined as any,
  /* antarmuka/kamera */
  hover: undefined as any,
  hx: undefined as any,
  mx: undefined as any,
  my: undefined as any,
  /* antarmuka/tabelData */
  /* jenis tanda yang sedang ditaruh, dan petunjuk yang sedang tampil */ tdk: '' as string,
  ptj: '' as string,
  simB: undefined as any,
  simT: undefined as any,
  /* main/simulasi */
  arena: undefined as any,
  /* gambar/label */
  DP: undefined as any,
  /* inti/putaran */
  lt: undefined as any,
  hemat: false as any,
  msStep: undefined as any
};
export const nanti = {
  /* data/unit */
  dec: undefined as any,
  /* data/hero */
  skLv: undefined as any,
  /* inti/kerajaan */
  tune: undefined as any,
  /* suara/musik */
  bakeMus: undefined as any,
  /* antarmuka/pesan */
  toast: undefined as any,
  /* tempur/hp */
  hallLv: undefined as any,
  /* tempur/jurus */
  furyOf: undefined as any,
  harden: undefined as any,
  litter: undefined as any,
  nimble: undefined as any,
  sear: undefined as any,
  wrath: undefined as any,
  /* tempur/serangan */
  attack: undefined as any,
  away: undefined as any,
  crewed: undefined as any,
  enlist: undefined as any,
  eyes: undefined as any,
  guard: undefined as any,
  inR: undefined as any,
  nest: undefined as any,
  paint: undefined as any,
  seek: undefined as any,
  shoot: undefined as any,
  wild: undefined as any,
  /* main/hero */
  cleave: undefined as any,
  foes: undefined as any,
  giveXp: undefined as any,
  heroes: undefined as any,
  leap: undefined as any,
  skv: undefined as any,
  strike: undefined as any,
  zap: undefined as any,
  /* main/item */
  shed: undefined as any,
  slots: undefined as any,
  spill: undefined as any,
  /* main/kapal */
  pace: undefined as any,
  /* main/ikut */
  led: undefined as any,
  /* main/monster */
  cryT: undefined as any,
  /* main/raid */
  RAID: undefined as any,
  pickOf: undefined as any,
  raiders: undefined as any,
  roamRaid: undefined as any,
  vanish: undefined as any,
  /* main/langkahUnit */
  perish: undefined as any,
  /* main/bangunan */
  gapTo: undefined as any,
  hallR: undefined as any,
  setOcc: undefined as any,
  /* main/kamp */
  guardsOf: undefined as any,
  stepWard: undefined as any,
  strays: undefined as any,
  /* main/toko */
  repair: undefined as any,
  /* main/langkahBangunan */
  delBld: undefined as any,
  spawn: undefined as any,
  /* main/perintah */
  cancelPlace: undefined as any,
  buntu: undefined as any,
  command: undefined as any,
  crewOf: undefined as any,
  /* bot/bot */
  alive: undefined as any,
  has: undefined as any,
  taken: undefined as any,
  /* antarmuka/kamera */
  goTo: undefined as any,
  ground: undefined as any,
  scr: undefined as any,
  select: undefined as any,
  /* antarmuka/masukan */
  K: undefined as any,
  geserTepi: undefined as any,
  /* antarmuka/petaMini */
  SEEN: undefined as any,
  miniBase: undefined as any,
  /* antarmuka/panel */
  KEYS: undefined as any,
  putarTaruh: undefined as any,
  /* antarmuka/panelMalam */
  lipatPanel: undefined as any,
  tutupTab: undefined as any,
  taruhTanda: undefined as any,
  taruhPasukan: null as any,
  reguIkut: null as any,
  pintas: undefined as any,
  act: undefined as any,
  hallGo: undefined as any,
  lasts: undefined as any,
  nextIdle: undefined as any,
  pauseGame: undefined as any,
  ui: undefined as any,
  /* antarmuka/tabelData */
  lootT: undefined as any,
  modal: undefined as any,
  num: undefined as any,
  /* antarmuka/bagan */
  bldSheet: undefined as any,
  charSheet: undefined as any,
  itemSheet: undefined as any,
  monSheet: undefined as any,
  seqT: undefined as any,
  /* antarmuka/lobi */
  fateSheet: undefined as any,
  setSheet: undefined as any,
  /* main/simpan */
  load: undefined as any,
  save: undefined as any,
  /* teman/room */
  WEB: undefined as any,
  codeOk: undefined as any,
  goLive: undefined as any,
  hashCode: undefined as any,
  leaveRoom: undefined as any,
  makeRoom: undefined as any,
  netApi: undefined as any,
  paintRooms: undefined as any,
  publish: undefined as any,
  /* teman/siaran */
  EN: undefined as any,
  cmdOut: undefined as any,
  evt: undefined as any,
  netSay: undefined as any,
  netTake: undefined as any,
  refOf: undefined as any,
  /* main/pekerjaan, main/malam, main/regu */
  catatGugur: undefined as any,
  LR: undefined as any,
  actM: undefined as any,
  beriTugas: undefined as any,
  bukaLahan: undefined as any,
  hasilMalam: undefined as any,
  itemT: undefined as any,
  pilihKru: undefined as any,
  rencana: undefined as any,
  jurus: undefined as any,
  keep: undefined as any,
  malamBaru: undefined as any,
  might: undefined as any,
  mulaiMalam: undefined as any,
  heroBot: undefined as any,
  stepKerja: undefined as any,
  stepRegu: undefined as any,
  /* main/sekutu */
  fajarSekutu: undefined as any,
  stepSekutu: undefined as any,
  tandai: undefined as any,
  ulangMalam: undefined as any,
  upah: undefined as any,
  /* main/simulasi */
  FOE: undefined as any,
  simOf: undefined as any,
  startDuel: undefined as any,
  /* main/langkah */
  scenery: undefined as any,
  /* gambar/label */
  hpCol: undefined as any,
  /* inti/putaran */
  majuMisi: undefined as any,
  pasangRuntuh: undefined as any,
  tanda: undefined as any,
  sim: undefined as any
};
