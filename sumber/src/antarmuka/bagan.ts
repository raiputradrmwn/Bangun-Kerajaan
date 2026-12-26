/* Bagan monster, karakter, bangunan, dan item. */
import { kini, nanti } from '../inti/kini';
import { $, fmt } from '../inti/dasar';
import { BONGKAR } from '../main/tembok';
import { B, HL, HO, MW, PACE, PGH, TKB, TKT, TW, UP, UW, gunT, hitT, homePop } from '../data/bangunan';
import { MONS, RK, TIER, U, callBy, dec, lives, per } from '../data/unit';
import { HERO_LV, HERO_MAX, HX, KIN, KINS, LEND, SKILL, SK_LV } from '../data/hero';
import { PLUS_MAX, PLUS_P, CLS, GOODS, ITEM, TR } from '../data/item';
import { tune } from '../inti/kerajaan';
import { LAIRS, MAPS } from '../peta/peta';
import { ICON, eye } from '../gambar/adegan';
import { nearest } from '../main/sumberdaya';
import { toast } from './pesan';
import { RUN, plusT } from '../main/unit';
import { listing, opensT } from '../tempur/hp';
import { skillT } from '../tempur/jurus';
import { priT } from '../tempur/serangan';
import { skv } from '../main/hero';
import { bagRule, capOf, dropTx, forT, fxOf, hitsT, itemT } from '../main/item';
import { needT } from '../main/monster';
import { RAID, raidT } from '../main/raid';
import { GIFT, campsAt, hallR } from '../main/bangunan';
import { kindD } from '../main/toko';
import { bisaGeser, relC } from '../main/pindah';
import { backG } from '../main/perintah';
import { goTo, select } from './kamera';
import { K } from './masukan';
import { rkH } from './panel';
import { ic } from './kartu';
import { backT, homeT, homes, lendTx, lootT, num, spanT } from './tabelData';

/* bagan monster: satu baris per kelas, satu kartu per monster. Kartunya membawa kamera ke sarang terdekat yang masih berisi */
/* LORE = penjelasan umum tiap monster tanpa angka, dipakai di peta permainan. Di peta pengembangan kartunya memakai angka lengkap */
const LORE = {
  slime: 'Gumpalan lendir yang melompat-lompat dan hidup bergerombol. Cocok untuk melatih hero yang baru dipanggil.',
  minigolem: 'Pecahan batu hidup yang menemani Golem Batu di sarangnya. Pukulannya lemah, tetapi badannya lebih keras daripada Slime.',
  goblin: 'Perampok kecil yang selalu berkelompok. Satu ekor mudah dikalahkan, tetapi teman-temannya ikut membantu.',
  gobarcher: 'Goblin pemanah yang menembak dari belakang kelompoknya. Panahnya juga sampai ke udara.',
  wolf: 'Berburu dalam kawanan dan larinya cepat, jadi sulit ditinggal kabur.',
  bigslime: 'Slime raksasa yang ditemani banyak Slime kecil. Lambat, tetapi tubrukannya mengenai beberapa pasukan sekaligus.',
  orc: 'Petarung kekar yang kuat dan tahan pukul. Datanglah dengan pasukan, jangan sendirian.',
  orcarcher: 'Orc pemanah dengan jangkauan jauh, juga ke udara. Usahakan ia kalah lebih dulu.',
  golem:
    'Raksasa batu yang lambat dan sangat tahan pukul, ditemani Golem Kecil di sarangnya. Hantamannya mengenai semua yang berdiri di sekitarnya. Makin terluka, pukulannya meretakkan tanah, jadi segera jauhi retakannya.',
  gobking:
    'Raja para goblin yang tidak pernah lepas dari pengawalnya. Ayunannya mengenai beberapa pasukan sekaligus. Saat kalah, tangisannya memanggil goblin lain untuk membalas.',
  general:
    'Panglima orc yang bertarung bersama pengawalnya. Pukulannya sangat keras ke satu sasaran, dan saat terluka atau kehilangan pengawal, amarahnya menguatkan semua orc di dekatnya.',
  wyvern:
    'Penguasa udara yang menyemburkan api. Makin terluka makin berbahaya: bola apinya meledak luas, jadi jangan berkumpul di satu titik. Paling ampuh dilawan pasukan jarak jauh, sedangkan pukulan petarung jarak dekat berkurang saat mengenainya.',
  behemoth:
    'Binatang raksasa yang meratakan apa saja di depannya, dan paling berbahaya untuk bangunan. Makin terluka makin sulit dijatuhkan: ia menyeruduk siapa pun yang terdekat, lalu kulitnya mengeras, dan akhirnya memanggil Babi Kecil.',
  piglet: 'Babi hutan kecil yang datang membela Behemoth. Larinya cepat dan langsung mengeroyok lawan terdekat.',
  dragon:
    'Naga penjaga yang membakar darat dan udara dari jauh. Makin terluka makin ganas: semburannya meledak luas, dan Hawa Panasnya membakar semua yang ada di sekitarnya, termasuk monster lain. Di saat terakhir kulitnya mengeras dan ia memanggil dua Wyvern Kecil. Hadapi dengan pasukan besar, hero yang sudah kuat, dan penyembuh.',
  wyvling: 'Wyvern muda yang datang membela Naga Api. Terbangnya lambat dan hanya menyerang satu lawan, tetapi kebal terhadap Hawa Panas.',
  titan: 'Makhluk purba terkuat di pulau ini, pemanggil petir. Hanya pasukan penuh dengan hero terbaik yang punya peluang.'
};
const monSheet = () => {
  const dev = MAPS[kini.MAPK].dev && !kini.demo;
  $('m-list').innerHTML = TIER.map(([n, d], i) => {
    const l = MONS.filter(t => RK[U[t].rk].t === i);
    return `<section><div><h3>${[...new Set(l.map(t => U[t].rk))].map(rkH).join('')}<br>${n}</h3><p>${d}</p></div><div class="mc">${l
      .map(t => {
        const o = U[t],
          c = homes(t);
        return `<button data-m="${t}"><img src="${ICON[t]}" alt=""><span><b>${rkH(o.rk)} ${o.n}</b>${dev ? `<small>${fmt(o.hp)} HP</small><small>Serangan ${num(o.dmg)}${o.area ? ' area' : ''}</small>` : `<small>${o.air ? 'Udara' : 'Darat'}, jarak ${o.rg > 3 ? 'jauh' : 'dekat'}</small><small>${o.see ? 'Agresif' : 'Hanya membalas'}</small>`}</span>${dev ? `<small class="w">Monster ${o.air ? 'udara' : 'darat'}${o.rg > 3 ? `, jarak serang ${dec(o.rg)} petak` : ''}${o.see ? ', agresif' : ', hanya membalas'}. ${fmt(o.xp)} XP per ekor.</small><small class="w">${callBy(t) ? '' : `${c} sarang. `}${o.pack ? `Isinya ${homeT(t)}. Butuh ${needT(t)}. ${backT(t)}` : homeT(t)}.</small>` : `<small class="w">${LORE[t]}</small>`}${dev && skillT(o) ? `<small class="w">${skillT(o)}</small>` : ''}<small class="w">${lootT(o, dev)}</small></button>`;
      })
      .join('')}</div></section>`;
  }).join('');
  K.clear();
  $('mon').showModal();
};
nanti.monSheet = monSheet;

$('b-mon').onclick = monSheet;
$('m-close').onclick = () => $('mon').close();
$('m-data').onclick = () => {
  $('mon').close();
  $('b-data').click();
  $('t-M').scrollIntoView({ block: 'center' });
};
$('m-list').onclick = e => {
  const b = e.target.closest('[data-m]');
  if (!b) return;
  const t = b.dataset.m,
    u = nearest(
      { x: eye.tx, z: eye.tz },
      kini.units.filter(u => u.type === t && u.den != null)
    ),
    l = kini.lairs.filter((l, i) => lives(t, LAIRS[i][0]) && l.t > 0).map(l => l.t);
  $('mon').close();
  if (u) {
    select([u]);
    goTo(u.x, u.z);
  } else if (callBy(t)) toast(`${U[t].n} belum ada di peta. ${homeT(t)}.`);
  else
    toast(
      l.length
        ? `Semua ${U[t].n} sudah dikalahkan. Muncul lagi paling cepat ${spanT(Math.min(...l), true)} lagi.`
        : `${U[t].n} sudah dikalahkan dan tidak muncul lagi.`,
      5
    );
};
/* bagan karakter: penjelasan untuk pemain, hanya dibaca. Angkanya diambil dari U dan SKILL, jadi selalu sama dengan yang dipakai game. ROLE = penjelasan singkatnya, chLv = level hero yang ditampilkan */
const ROLE = {
  worker: () =>
    'Menambang emas, menebang pohon, membangun, serta memperbaiki bangunan, mesin, dan kapal. Makin tinggi level Balai Utama, makin cepat memotong kayu dan makin banyak muatannya. Tidak bisa menyerang.',
  folk: () =>
    'Semua pekerja berubah menjadi ini begitu raid monster datang. Hanya menyerang monster raid, bukan pasukan kerajaan lain, dan tidak bisa diperintah. Setelah raidnya berakhir mereka memperbaiki bangunan yang rusak, lalu kembali ke pekerjaan sebelumnya. Tiga angka yang berurutan berlaku di Balai level 1, 2, dan 3.',
  soldier: o =>
    'Petarung jarak dekat yang tahan pukul. Taruh di depan untuk melindungi pasukan lain.' +
    (o.am ? ' Bisa memukul monster udara, tetapi tidak bisa mengenai kapal.' : ''),
  archer: () => 'Menembak cepat dari jauh, juga ke udara. HP-nya sedikit, jadi lindungi dengan Prajurit.',
  mage: () => 'Serangannya besar dan bisa ke udara, tetapi HP-nya sedikit dan ia harus cukup dekat dengan musuh.',
  priest: () => 'Memulihkan pasukan di sekitarnya dengan skill Tabib. Serangannya lemah, jadi jangan dibiarkan sendirian.',
  mortar: o =>
    `Pelurunya meledak, cocok melawan gerombolan dan bangunan.${o.bm > 1 ? ` Kerusakannya ke bangunan ${num(o.bm)} kali lipat.` : ''} Musuh yang lebih dekat dari ${num(o.mn)} petak tidak bisa diserang.`,
  ballista: o =>
    `Panah besarnya mengenai semua musuh di sekitar sasaran, di darat maupun udara.${o.bm > 1 ? ` Kerusakannya ke bangunan ${num(o.bm)} kali lipat.` : ''}`,
  airship: o =>
    `Mengangkut sampai ${o.hold} unit, hero, atau mesin melewati hutan dan laut. Makin penuh makin lambat.${o.shy ? ` Kalau diserang selagi diam, ia menjauh ${dec(o.shy)} petak dari penyerangnya.` : ''} Kalau jatuh, muatannya selamat dengan HP ${o.live}%.`,
  warship: o =>
    `Kapal tempur yang bisa menyerang darat, udara, dan bangunan.${o.heroM > 1 ? ` Kerusakannya ke hero ${num(o.heroM)} kali lipat.` : ''}`,
  bomber: o =>
    `Menjatuhkan bom tepat di bawahnya. Kerusakannya ke bangunan ${num(o.bm)} kali lipat.${o.crash ? ' Kalau kalah, ia jatuh dan meledak, mengenai semua musuh di darat dan bangunan di sekitarnya.' : ''}`,
  knight: o =>
    'Berdiri di depan. HP-nya tebal, dan tebasannya mengenai beberapa musuh sekaligus.' +
    (o.am ? ' Bisa memukul monster udara, tetapi tidak bisa mengenai kapal.' : ''),
  hunter: () => 'Penembak jauh untuk menjatuhkan satu sasaran kuat, termasuk yang terbang.',
  sage: () => 'Menyambar gerombolan musuh dengan petir.',
  healer: () => 'Menjaga pasukan tetap hidup dengan pemulihan dan perisai.',
  warlord: () => 'Lebih lambat dari Kesatria, tetapi HP-nya paling tebal dan palunya mengenai area yang lebih luas.',
  ninja: () => 'Cepat dan menyerang bertubi-tubi. Cocok memburu satu musuh kuat, tetapi mudah gugur kalau dikepung.',
  pyro: () => 'Meledakkan gerombolan musuh dari jarak lebih jauh daripada Ahli Sihir.',
  monk: () => 'Bertarung di depan sambil memulihkan pasukan di sekitarnya.'
};
let chLv = 1;
const charSheet = () => {
  const top = $('char').open ? $('char').scrollTop : 0,
    by = f => Object.keys(ROLE).filter(t => (kini.mlm || !U[t].mlm) && f(U[t])),
    icos = o =>
      `<span class="c">${o.g == null ? '' : `<em>${ic('gold')}${fmt(o.g)}</em>`}${o.w ? `<em>${ic('wood')}${o.w}</em>` : ''}${o.pop ? `<em>${ic('pop')}${o.pop}</em>` : ''}${o.crew ? `<em>${ic('crew')}${o.crew}</em>` : ''}</span>`;
  const card = t => {
    const o = U[t],
      h = o.hero,
      l = h ? chLv : 1,
      /* tiap level Balai */ hv = k =>
        Object.keys(HL)
          .map(q => num(per(o, k, +q)))
          .join(' / '),
      L = [['HP', t === 'folk' ? hv('hp') : fmt(o.hp + (o.hpL || 0) * (l - 1))]];
    if ('dmg' in o)
      L.push(
        [
          'Serangan',
          `${t === 'folk' ? hv('dmg') : num(o.dmg + (o.dmgL || 0) * (l - 1))} tiap ${num(o.cd)} detik${o.area ? `, area ${num(o.area)} petak` : ''}`
        ],
        ['Jarak serangan', num(o.rg) + ' petak'],
        ['Sasaran', o.aa ? 'darat dan udara' : o.am ? `darat, dan monster udara dengan ${num(o.am * 100)}% serangan` : 'darat saja']
      );
    if (o.pri) L.push(['Mendahulukan', priT(t)]);
    if (o.crash) L.push(['Saat jatuh', `satu serangan ${num(o.dmg * o.crash)}, ke bangunan ${num(o.dmg * o.crash * (o.bm || 1))}`]);
    if (o.arm) L.push(['Menahan', hv('arm') + ' dari tiap serangan monster raid']);
    if (o.ref) L.push(['Memantulkan', hv('ref') + ' ke monster raid tiap diserang']);
    L.push(['Kecepatan', t === 'worker' ? num(tune.speed / PACE) : num(o.mv) + (o.mvF ? `, penuh muatan ${num(o.mvF)}` : '')]);
    if (h) L.push(['Slot item', capOf(t, l)]);
    else if (!o.from) L.push(['Berasal dari', U.worker.n]);
    else L.push(['Dilatih di', `${B[o.from].n}${o.lv > 1 ? `, butuh Balai level ${o.lv}` : ''}`], ['Lama latih', num(o.time) + ' detik']);
    if (o.max) L.push(['Paling banyak', `${o.max}, bisa dibuat lagi kalau hancur`]);
    if (o.crew) L.push(['Paling banyak', `${TKB.map(l => HL[l].men).join(' / ')} di Balai ${TKT}, terpisah dari populasi`]);
    else if (o.pop === 0) L.push(['Populasi', 'tidak memakan populasi']);
    if (t === 'worker') L.push(['Kalau diserang', `lari ${RUN.lo} sampai ${RUN.hi} petak tiap serangan`]);
    if (o.shy) L.push(['Kalau diserang', `menjauh ${dec(o.shy)} petak tiap serangan, kecuali sedang terbang ke tujuan`]);
    const K = KIN[t],
      S = h
        ? SKILL[t].map(([n, d], i) => `<p><b>${n}.</b> ${d(skv(t, l, i), o, l)}</p>`).join('')
        : K
          ? `<p><b>${SKILL[K][KINS[t]][0]}</b>, dari ${U[K].n}. ${lendTx(t)}</p>`
          : '';
    return `<article><header><img src="${ICON[t]}" alt=""><div><h4>${o.n}</h4>${h ? `<small>Hero ${h}</small>` : ''}${icos(o)}</div></header><p>${ROLE[t](o)}</p><dl>${L.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${S}</article>`;
  };
  const h0 = U[by(o => o.hero)[0]],
    G = [
      [
        'Pekerja dan pasukan',
        by(o => !o.hero && !o.mach),
        `<p>Mulai Balai level ${LEND.lv}, tiap pasukan membawa satu item dan satu skill hero. Skillnya penuh kalau hero pasangannya sudah dipilih, dan dipangkas kalau yang ada hanya hero lain level ${LEND.hero} ke atas.</p>`
      ],
      [
        'Mesin dan kapal',
        by(o => o.mach),
        '<p>Kuat, tetapi memakan banyak populasi, kecuali Kapal Udara. Tidak bisa membawa item. Kalau rusak, suruh pekerja memperbaikinya.</p>'
      ],
      [
        'Hero',
        by(o => o.hero),
        `<p>${kini.mlm ? 'Hero pertama datang di awal permainan, yang lain dibebaskan dari tawanan monster. Naik level dari mengalahkan monster, dan yang gugur kembali saat fajar.' : `Dipanggil di Altar Hero, paling banyak ${HERO_MAX} dan tidak bisa diganti. Hero pertama gratis, yang kedua ${fmt(h0.g)} emas. Naik level dari mengalahkan monster, unit, dan hero pihak lain, dan bisa dibangkitkan kalau gugur.`} Skill menguat sampai level ${SK_LV}. Level ${SK_LV + 1} sampai ${HERO_LV} hanya menambah HP dan serangan, dan level ${HERO_LV} membuka slot item ke-${HX[HERO_LV].slot}.</p><div class="lv" role="group" aria-label="Level hero"><span>Level</span>${Array.from({ length: HERO_LV }, (_, i) => `<button data-l="${i + 1}" aria-pressed="${i + 1 === chLv}">${i + 1}</button>`).join('')}</div>`
      ]
    ];
  $('c-list').innerHTML = G.map(
    ([n, l, d]: any[]) => `<section><div><h3>${n}</h3>${d}</div><div class="cc">${l.map(card).join('')}</div></section>`
  ).join('');
  K.clear();
  if ($('char').open) $('char').scrollTop = top;
  else {
    $('char').showModal();
    $('char').scrollTop = 0;
  }
};
nanti.charSheet = charSheet;

$('b-char').onclick = charSheet;
$('c-close').onclick = () => $('char').close();
$('d-char').onclick = () => {
  $('data').close();
  charSheet();
};
$('c-list').onclick = e => {
  const b = e.target.closest('[data-l]');
  if (b) {
    chLv = +b.dataset.l;
    charSheet();
    $('c-list').querySelector(`[data-l="${chLv}"]`).focus({ preventScroll: true });
  }
};
/* bagan bangunan: sama seperti bagan karakter, angkanya diambil dari B, HL, TW, UP, UW, dan tune. GUIDE = [baris angka tambahan, penjelasan tambahan] tiap bangunan */
const seqT = (o, k) => {
    const l = Object.values(o).map(d => dec(d[k]));
    return l.slice(0, -1).join(', ') + ', lalu ' + l[l.length - 1];
  },
  priceT = o => `${fmt(o.g)} emas${o.w ? `, ${fmt(o.w)} kayu` : ''}, ${num(o.time)} detik`,
  pct100 = n => Math.round(n * 100) + '%',
  gapT = n => (n ? `minimal ${num(n)} petak` : 'boleh menempel'),
  stepsT = o =>
    Object.entries<any>(o)
      .map(([n, d]) => `Tingkat ${n}${d.lv > 1 ? ` (Balai level ${d.lv})` : ''}: ${priceT(d)}.`)
      .join(' ');
nanti.seqT = seqT;

const GUIDE = {
  hall: o => [
    [
      ['Pekerja paling banyak', o.men],
      ['Populasi', o.cap],
      ['Letak', `${tune.hallGap} sampai ${hallR()} petak dari tambang`]
    ],
    TKB.slice(1)
      .map(l => [
        `Level ${l}`,
        `${fmt(HL[l].hp)} HP, sampai ${HL[l].men} pekerja, ${HL[l].cap} populasi${plusT(l)}${gunT(HL[l])}, ${opensT(l) || 'pekerja dan pasukan lebih banyak'}${l === GIFT.lv ? `, serta mendapat satu ${U[GIFT.t].n} gratis (sekali saja)` : ''}. Biaya ${priceT(HL[l])}.`
      ])
      .concat([
        [
          'Raid monster',
          `${RAID.waves.length} wave berurutan dengan jeda ${RAID.every / 60} menit. ${[1, 2, 3].map(l => `Balai level ${l}: ${raidT(l)}.`).join(' ')} Wave yang belum datang tidak dilewati, dan wave Balai berikutnya menunggu sampai level itu tercapai.`
        ],
        ['Kembalikan pekerja', `Satu pekerja pergi, jumlah pekerja berkurang 1, dan ${backG().g} emas kembali (${tune.backP}% harganya).`]
      ])
  ],
  house: () => [
    [
      ['Populasi', '+' + homePop(1)],
      ['Antar Rumah', gapT(tune.gapH)]
    ],
    [
      ...Object.entries(HO).map(([l, o]) => [
        `Level ${l}`,
        `${fmt(o.hp)} HP, ${homePop(+l)} populasi, serangan ${dec(o.dmg)} tiap ${dec(o.cd)} detik ke satu musuh di darat atau udara dalam ${dec(o.rg)} petak. Butuh Balai level ${o.lv}. Biaya ${priceT(o)}.`
      ])
    ]
  ],
  mill: o => [
    [['Paling banyak', o.max]],
    [
      ['Upgrade Mesin', `Serangan mesin dan menara naik ${seqT(UW, 'ma')}. HP-nya naik ${seqT(UW, 'mh')}.`],
      ['Upgrade Bangunan', `HP semua bangunan naik ${seqT(UW, 'bh')}. Serangan unit atau hero dipantulkan ${seqT(UW, 'br')}%.`],
      ['Biaya tiap jalur', stepsT(UW)]
    ]
  ],
  rax: () => [
    [],
    [1, 2, 3].map(l => [
      `Balai level ${l}`,
      listing(
        Object.values(U)
          .filter(u => u.from === 'rax' && u.lv === l)
          .map(u => u.n)
      ) + '.'
    ])
  ],
  smith: o => [
    [['Paling banyak', o.max]],
    [
      ['Upgrade Serangan', `Serangan pasukan naik ${seqT(UP, 'atk')}%.`],
      ['Upgrade Pertahanan', `Kerusakan yang diterima pasukan berkurang ${seqT(UP, 'def')}%.`],
      ['Biaya tiap jalur', stepsT(UP)]
    ]
  ],
  altar: () => {
    const h = Object.values(U).filter(u => u.hero && !u.mlm);
    return [
      [],
      [
        ['Pilihan hero', `${listing(h.map(u => u.n))}. Paling banyak ${HERO_MAX} dan tidak bisa diganti.`],
        ['Biaya', `Hero pertama gratis dan langsung datang. Hero kedua ${priceT(h[0])}. Masing-masing memakan ${h[0].pop} populasi.`],
        ['Hero gugur', 'Dibangkitkan lagi di sini dengan level yang sama.']
      ]
    ];
  },
  tower: () => [
    [
      ['Paling banyak', tune.maxT + ' menara'],
      ['Antar Menara Jaga', gapT(tune.gapT)],
      ['Ke Balai Utama', gapT(tune.gapTB)],
      ['Ke bangunan lain', gapT(tune.gapB)]
    ],
    []
  ],
  wall: o => [
    [
      ['Paling banyak', o.max + ' petak'],
      ['Ke bangunan lain', gapT(0)]
    ],
    [
      [
        'Memasang',
        'Tarik garis dari titik awal ke titik akhir. Pohon dan bangunan di garisnya dilewati, dan pekerja yang dipilih membagi pekerjaannya.'
      ],
      [
        'Menahan',
        'Semua yang berjalan di darat, termasuk pasukanmu sendiri. Tembok yang belum selesai masih bisa dilewati. Yang terbang dan yang menembak dari jauh tidak tertahan.'
      ],
      ['Upgrade Bangunan', `Menambah ${pct100(PGH)} dari tambahan HP bangunan lain.`],
      ['Bongkar', `${pct100(BONGKAR)} harganya kembali.`]
    ]
  ],
  gate: o => [
    [
      ['Paling banyak', o.max],
      ['Ke bangunan lain', gapT(0)]
    ],
    [
      ['Memasang', 'Di tanah kosong atau di atas temboknya sendiri. Tembok yang digantikan dibayar kembali penuh.'],
      ['Yang bisa lewat', 'Pasukanmu dan sekutu. Untuk musuh gerbangnya tertutup sampai dirobohkan.']
    ]
  ],
  multi: () => [[['Paling banyak', `${seqT(HL, 'mult')} di Balai ${TKT}`]], []],
  shop: o => [
    [],
    [
      [
        'Stok tiap item',
        `Paling banyak ${seqT(HL, 'stock')} di Balai ${TKT}. Terisi lagi kalau itemnya jatuh, hilang, atau tidak dipakai lagi.`
      ],
      [
        'Penerima',
        'Item yang dibeli langsung dibawa hero yang cocok dan punya tempat, lalu pasukan yang cocok, yang paling dekat dari Toko.'
      ],
      ['Barang', listing(GOODS.map(t => ITEM[t].n)) + '. Efeknya ada di bagan item.']
    ]
  ],
  camp: o => [
    [['Jarak pemulihan', dec(tune.restR) + ' petak']],
    [
      [
        'Penjaga',
        `Berkeliling ${o.walk.join(' sampai ')} petak dari kampnya dan menyerang monster raid, pemain, dan bot musuh yang masuk area pemulihan. Ikut dipulihkan kampnya. Tidak bisa diperintah, tanpa skill, dan tanpa item. Kekuatannya sama dengan pasukan Barak dan ikut upgrade Pandai Besi.`
      ],
      [
        'Penjaga gugur',
        `Kembali sendiri tanpa biaya selama kampnya masih berdiri. Yang lebih dulu gugur kembali lebih dulu, satu per satu, masing-masing ${o.pt} detik.`
      ]
    ]
  ]
};
const bldSheet = () => {
  const card = (k, o, d, L, P, sub = '') =>
      `<article><header><img src="${ICON[k]}" alt=""><div><h4>${o.n}</h4>${sub}<span class="c"><em>${ic('gold')}${fmt(o.g)}</em>${o.w ? `<em>${ic('wood')}${fmt(o.w)}</em>` : ''}</span></div></header><p>${d}</p><dl>${L.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>${P.map(([a, b]) => `<p><b>${a}.</b> ${b}</p>`).join('')}</article>`,
    one = t => {
      const o = B[t],
        [L, P] = GUIDE[t](o);
      return card(
        t,
        o,
        o.d + '.',
        [
          ['HP', fmt(o.hp)],
          ['Ukuran', `${o.s} x ${o.s} petak`],
          ['Lama dibangun', num(o.time) + ' detik'],
          ...L,
          ...(bisaGeser(t) ? [['Dipindahkan', priceT(relC(t))]] : [])
        ],
        P
      );
    },
    up = k => {
      const o = TW[k];
      return card(
        k,
        o,
        hitT(k),
        [
          ['Serangan', `${num(o.dmg)} tiap ${num(o.cd)} detik`],
          ['Jarak serangan', num(o.rg) + ' petak'],
          ['Lama upgrade', num(o.time) + ' detik'],
          ...(o.lv > 1 ? [['Syarat', `Balai level ${o.lv}`]] : [])
        ],
        [],
        '<small>Upgrade Menara Jaga</small>'
      );
    },
    upM = k => {
      const o = MW[k],
        [L, P] = GUIDE[k](o);
      return card(
        k,
        o,
        kindD(k) + '.',
        [
          ['Paling banyak', k === 'camp' ? `${listing(TKB.map(l => '' + campsAt(l)))} di Balai ${TKT}` : o.max],
          ['Lama upgrade', num(o.time) + ' detik'],
          ...L
        ],
        P,
        `<small>Upgrade ${B.multi.n}</small>`
      );
    },
    G = [
      [
        'Kota',
        ['hall', 'house', 'mill'],
        `Balai membuka area membangun ${dec(tune.areaB)} petak dari tepinya. Tiap bangunan lain yang selesai memperluasnya ${dec(tune.areaX)} petak dari tepinya sendiri. Semua bangunan lain harus berada di area itu, sedangkan Balai baru harus di dekat tambang emas.`
      ],
      [
        'Pasukan dan hero',
        kini.mlm ? ['rax', 'smith'] : ['rax', 'smith', 'altar'],
        `Jarak ke Balai ${gapT(tune.gapHall)}, dan antar bangunan lain ${gapT(tune.gapB)}. Menara Jaga punya aturan sendiri.`
      ],
      [
        'Serbaguna',
        ['multi'],
        'Setelah jadi, tiap bangunan memilih satu upgrade dan tidak bisa diganti. HP-nya tetap HP Bangunan Serbaguna dan ikut upgrade Bangunan di Gudang Kayu.'
      ],
      [
        'Pertahanan',
        ['tower', 'wall', 'gate'],
        'Tembok dan Gerbang boleh menempel ke bangunan apa pun. Menara Jaga awalnya tidak bisa menyerang. Setelah jadi, pilih satu upgrade untuk tiap menara. Pilihannya tidak bisa diganti, dan HP-nya tetap HP Menara Jaga.'
      ]
    ];
  $('g-list').innerHTML = G.map(
    ([n, l, d]: any[]) =>
      `<section><div><h3>${n}</h3><p>${d}</p></div><div class="cc">${l.map(one).join('')}${l[0] === 'tower' ? Object.keys(TW).map(up).join('') : l[0] === 'multi' ? Object.keys(MW).map(upM).join('') : ''}</div></section>`
  ).join('');
  K.clear();
  $('bld').showModal();
  $('bld').scrollTop = 0;
};
nanti.bldSheet = bldSheet;

$('b-bld').onclick = bldSheet;
$('g-close').onclick = () => $('bld').close();
$('d-bld').onclick = () => {
  $('data').close();
  bldSheet();
};
/* bagan item: satu baris per tier, urutannya mengikuti TR */
const itemSheet = () => {
  const at = Object.keys(HX).filter((l: any) => HX[l].slot > (HX[l - 1]?.slot || 0));
  $('i-p').textContent =
    `Hero membawa ${listing(at.map(l => `${HX[l].slot} item di level ${l}`))}. Pasukan membawa 1 item mulai Balai level ${LEND.lv}. Satu hero hanya bisa membawa ${bagRule}. Dua item yang sama digabung menjadi +1, sampai +${PLUS_MAX}, dan tiap tingkat menaikkan angkanya ${PLUS_P * 100}%. Pekerja, mesin, dan kapal tidak bisa membawa item.${tune.dropT > 0 ? ` Item di tanah ${dropTx()}.` : ''}`;
  $('i-list').innerHTML = Object.entries(TR)
    .map(
      ([r, o]) =>
        `<section><div><h3><span class="rk" style="--k:${o.k}">${o.n}</span></h3><p>${o.d}</p></div><div class="cc">${Object.keys(ITEM)
          .filter(t => ITEM[t].tr === r && (kini.mlm || !ITEM[t].mlm))
          .map(t => {
            const i = ITEM[t];
            return `<article><header><img src="${ICON[t]}" alt=""><div><h4>${i.n}</h4><small>${CLS[i.cls]}</small></div></header><p>${itemT(t)}</p><dl><dt>Paling cocok</dt><dd>${forT(t, i.fit)}</dd><dt>Berefek untuk</dt><dd>${hitsT(t)}</dd>${i.shop ? `<dt>Dijual di</dt><dd>${MW.shop.n}, ${i.g} emas</dd>` : ''}${(l => (l.length ? `<dt>Tidak bisa bersama</dt><dd>${l.map(k => ITEM[k].n).join(', ')}</dd>` : ''))(i.cls === 'uniq' ? Object.keys(ITEM).filter(k => k !== t && fxOf(k) === fxOf(t)) : [])}</dl></article>`;
          })
          .join('')}</div></section>`
    )
    .join('');
  K.clear();
  $('items').showModal();
  $('items').scrollTop = 0;
};
nanti.itemSheet = itemSheet;

$('b-item').onclick = itemSheet;
$('i-close').onclick = () => $('items').close();
$('d-items').onclick = () => {
  $('data').close();
  itemSheet();
};

export { GUIDE, LORE, ROLE, bldSheet, charSheet, itemSheet, monSheet, seqT };
