/* Panel saat bermain. */
import { kini, nanti } from '../inti/kini';
import { $, fmt, gaya, touchy, tulis } from '../inti/dasar';
import { B, HL, LINE, LVL, MW, PACE, SHOP, TW, UPS, UW, gunOf, gunT, hitT, homePop, kindOf, nextLv } from '../data/bangunan';
import { RK, TIER, U, dec, per } from '../data/unit';
import { HX, KIN, KINS, LEND, SKILL, SK_LV, XPR, skLv } from '../data/hero';
import { CLS, GOODS, ITEM, PLUS_MAX, TR, naik } from '../data/item';
import { TUNE } from '../data/aturan';
import { NET, S, TC, guest, heroMax, mates, purse, sideN, tune } from '../inti/kerajaan';
import { paintPos } from '../gambar/posJaga';
import { ICON, wajah, RAPAT } from '../gambar/adegan';
import { mid } from '../peta/jalur';
import { crewCap, crewUsed, left, popCap, popUsed } from '../main/sumberdaya';
import { toast } from './pesan';
import { broken, idle, plusT, works } from '../main/unit';
import {
  armOf,
  army,
  auraOf,
  boost,
  dmgOf,
  gear,
  hallLv,
  hpOf,
  kit,
  knows,
  kv,
  listing,
  maxHp,
  nameOf,
  opensT,
  pct,
  restT,
  tier,
  titleB,
  worth
} from '../tempur/hp';
import { axL, ballNm, cdOf, furyOf, heatL, hideNm } from '../tempur/jurus';
import { bound, crewed, rangeOf, wild } from '../tempur/serangan';
import { altarT, heroSt, heroes, mendOf, picked, priceOf, skT, skv, xpT } from '../main/hero';
import {
  ambilSemua,
  bagAct,
  bisa,
  beri,
  capOf,
  dekatItem,
  dropLeft,
  fetchItem,
  gainOf,
  heir,
  itemT,
  kindT,
  lockS,
  openAt,
  penerima,
  putItem,
  slots
} from '../main/item';
import { cargo, pace, unload } from '../main/kapal';
import { shipNo, follow, followNo, myShip, numbered, pickHero, troops } from '../main/ikut';
import { cries, cryL, guards } from '../main/monster';
import { RAID, folksOf, raidR, raiders, waveOf, waveT, wavesAt } from '../main/raid';
import { bisaPutar, cancelUp, fleet, giftT, maxed, moreK, most, mostK, tally, tallyK, tuan, upLv } from '../main/bangunan';
import { campT } from '../main/kamp';
import { busy, buyItem, buyer, cancelRes, equip, gainT, healT, kindD, quota, research, stockOf } from '../main/toko';
import { bisaGeser, relC, relWhy } from '../main/pindah';
import {
  ambilTambang,
  backG,
  cancelBld,
  cancelPlace,
  crewOf,
  doPlace,
  hurts,
  jadikanGerbang,
  mend,
  sendBack,
  setWork,
  startPlace,
  train
} from '../main/perintah';
import { bongkar, bongkarDeret, deret } from '../main/tembok';
import { cnt } from '../bot/bot';
import { goTo, select } from './kamera';
import { KEYS, card, cost, ic } from './kartu';
import {
  actM,
  kartuH,
  jamH,
  jurusH,
  kosongH,
  kruH,
  menaraH,
  paintAjak,
  paintBerkah,
  paintMisi,
  posH,
  reguH,
  sekutuH,
  smithH,
  tambangM,
  tutupTab
} from './panelMalam';

/* ===== PANEL ===== */
/* --kaki = tinggi panel bawah di tengah layar. Pesan yang turun karena ada kartu berkah atau ajakan muncul di atasnya */
{
  const kaki = () => {
    const a = $('app').getBoundingClientRect(),
      m = a.left + a.width / 2,
      l = [$('core'), $('cmd')].map(e => e.getBoundingClientRect()).filter(r => r.height && r.left < m + 200 && r.right > m - 200),
      z = +(getComputedStyle($('toast')) as any).zoom || 1;
    $('app').style.setProperty('--kaki', (l.length ? a.bottom - Math.min(...l.map(r => r.top)) : 0) / z + 'px');
  };
  const o = new ResizeObserver(kaki);
  for (const k of ['app', 'core', 'cmd']) o.observe($(k));
}
/* tipA = kartu yang sedang ditunjuk kursor atau dipilih dengan Tab. Isinya dibaca dari kartunya sendiri */
let tipA = '';
const showTip: (() => void) & { h?: string } = () => {
  const t = $('tip'),
    b = tipA && [...$('cmd').querySelectorAll('[data-d]')].find(b => b.dataset.a === tipA);
  t.hidden = !b;
  if (!b) {
    tipA = '';
    return;
  }
  const q = s => b.querySelector(s),
    k = q('kbd').textContent,
    fx = q('b').nextElementSibling.innerHTML.replace(/<br>/g, ', '),
    h = `<h3>${q('b').dataset.n || q('b').innerHTML}${k ? `<kbd>${k}</kbd>` : ''}</h3>${q('.c').outerHTML}${fx ? `<p>${fx[0].toUpperCase() + fx.slice(1)}</p>` : ''}<p>${b.dataset.d}</p>`;
  if (showTip.h !== h) t.innerHTML = showTip.h = h;
  /* di layar besar panelnya diperbesar dengan zoom, jadi jaraknya dibagi lagi */ t.style.bottom =
    ($('app').getBoundingClientRect().bottom - $('cmd').getBoundingClientRect().top) / (+(getComputedStyle(t) as any).zoom || 1) + 8 + 'px';
};
{
  const c = $('cmd'),
    on = a => {
      if (a !== tipA) {
        tipA = a;
        showTip();
      }
    };
  c.addEventListener('pointerover', e => {
    if (e.pointerType !== 'touch') on(e.target.closest('[data-d]')?.dataset.a || '');
  });
  c.addEventListener('pointerleave', () => on(''));
  c.addEventListener('focusin', e => {
    if (e.target.matches('[data-d]:focus-visible')) on(e.target.dataset.a);
  });
  c.addEventListener('focusout', () => on(''));
}
/* unit terpilih sebagai gambar kecil dengan bar HP, hero di depan. Sampai 20 unit satu per satu, lebih dari itu satu gambar per jenis dengan jumlahnya */
const usH = us => {
  const T = Object.keys(U),
    o = u => (U[u.type].hero ? 0 : 99) + T.indexOf(u.type),
    l = [...us].sort((a, b) => o(a) - o(b)),
    b = (a, t, n, m?) =>
      `<button data-a="${a}" title="${n}" aria-label="${n}"><img src="${wajah(t)}" alt="">${m ? `<em>${m}</em>` : ''}<i><u></u></i></button>`;
  return `<div class="us" role="group" aria-label="Yang dipilih">${
    us.length > 20
      ? [...new Set(l.map(u => u.type))]
          .map(t => {
            const n = us.filter(u => u.type === t).length;
            return b('cls:' + t, t, `Pilih ${n} ${U[t].n} saja`, n);
          })
          .join('')
      : l.map(u => b('one:' + u.id, u.type, `Pilih ${nameOf(u)} ini saja`)).join('')
  }</div>`;
};
const usBars = us => {
  for (const b of $('info').querySelectorAll('.us button')) {
    const [k, v] = b.dataset.a.split(':');
    let a = 0,
      m = 0;
    for (const u of us)
      if (k === 'one' ? u.id === v : u.type === v) {
        a += hpOf(u);
        m += maxHp(u);
      }
    const u = b.querySelector('u'),
      r = m ? a / m : 0;
    gaya(u, 'width', 100 * r + '%');
    gaya(u, 'background', nanti.hpCol(r));
  }
};
/* tombol hero bernomor di pinggir layar. Bar HP diperbarui terpisah supaya tombolnya tidak dibuat ulang saat sedang ditekan */
const heroBar: (() => void) & { h?: string } = () => {
  const l = numbered().map((o, i) => ({ ...o, i })),
    sp = myShip(),
    el = $('heroes');
  if (sp) l.push({ t: sp.type, u: sp, i: shipNo() - 1 });
  const h = l
    .map(({ t, u, i }) => {
      const n = u ? kini.units.filter(o => o.lead === u).length : 0,
        s = u ? '' : heroSt(t) === 'queue' ? 'bangkit' : 'gugur';
      return `<button data-h="${i}" class="${u && kini.sel.includes(u) ? 'on' : ''} ${u ? '' : 'off'}" title="${u ? nameOf(u) : U[t].n + ', ' + s}. Tombol ${i + 1}" aria-label="${U[t].hero ? `Hero ${i + 1}, ` : ''}${U[t].n}"><img src="${wajah(t)}" alt=""><kbd>${i + 1}</kbd>${n || s ? `<small>${s || n + ' ikut'}</small>` : ''}</button>`;
    })
    .join('');
  if (heroBar.h !== h) put(el, (heroBar.h = h));
  l.forEach(({ u }, i) => {
    const v = u ? hpOf(u) / maxHp(u) : 0,
      b = el.children[i];
    gaya(b, '--v', (100 * v).toFixed(1));
    gaya(b, '--c', nanti.hpCol(v));
  });
  jurusH(l, el);
};
$('heroes').addEventListener('click', e => {
  const b = e.target.closest('[data-h]');
  if (b) pickHero(+b.dataset.h);
});
/* tombol Menambang dan Memotong pohon kalau ada pekerja yang dipilih */
const workH = us => {
  const l = us.filter(u => u.type === 'worker' && !u.duel);
  return l.length
    ? [
        ['gold', 'Menambang', 'Menambang emas di tambang terdekat dekat Balai'],
        ['wood', 'Memotong pohon', 'Memotong pohon terdekat']
      ]
        .map(
          ([t, n, d]) => `<button class="ld" data-a="${t}" aria-pressed="${l.every(u => works(u, t))}" title="${d}">${ic(t)}${n}</button>`
        )
        .join('')
    : '';
};
/* tombol Serang otomatis: menyala = pasukan menyerang musuh terdekat sendiri. Dimatikan = diam di tempat, dan hanya membalas kalau diserang */
const ownFight = us => us.filter(u => 'dmg' in U[u.type] && u.type !== 'worker' && !u.duel),
  autoH = us => {
    const l = ownFight(us);
    return l.length
      ? `<button data-a="tn" aria-pressed="${l.every(u => !u.tn)}" title="Menyala: menyerang musuh terdekat sendiri, juga saat berjalan. Mati: diam di tempat dan hanya membalas kalau diserang">Serang otomatis</button>`
      : '';
  };
/* tombol perintah ikuti untuk unit yang dipilih selain pekerja, dan "Semua ikut" di panel hero */
const followH = us =>
  us[0].duel
    ? ''
    : numbered()
        .map(({ t, u }, i) => {
          const l = us.filter(o => o !== u && o.type !== 'worker');
          if (!u || u.ship || !l.length) return '';
          return `<button class="ld" data-a="f:${i}" aria-pressed="${l.every(o => o.lead === u)}" title="Ikuti ${nameOf(u)} (Shift+${i + 1})"><img src="${ICON[t]}" alt="">Ikuti ${i + 1}</button>`;
        })
        .join('') +
      (us.length === 1 && U[us[0].type].hero && troops(us[0]).length
        ? '<button data-a="all" title="Semua pasukan, mesin, Kapal Perang, Kapal Pengebom, dan hero lain mengikuti hero ini. Pekerja dan Kapal Udara tidak ikut">Semua ikut</button>'
        : '');
const doing = u => {
  const k = u.task;
  return u.lead && (!k || k.t === 'fol')
    ? u.lead.dead
      ? `Menunggu ${U[u.lead.type].n} bangkit`
      : u.lead.ship
        ? `Menunggu ${U[u.lead.type].n} turun dari kapal`
        : 'Mengikuti ' + U[u.lead.type].n
    : !k
      ? u.carry.n
        ? `Menganggur, bawa ${u.carry.n} ${u.carry.k === 'gold' ? 'emas' : 'kayu'}`
        : u.type === 'worker'
          ? 'Menganggur'
          : U[u.type].hold
            ? 'Menunggu perintah'
            : 'Berjaga'
      : k.t === 'run'
        ? 'Menghindar dari serangan'
        : k.t === 'move'
          ? u.camp
            ? 'Berkeliling di sekitar kamp'
            : U[u.type].air
              ? 'Terbang'
              : 'Berjalan'
          : k.t === 'take'
            ? 'Mengambil ' + ITEM[k.o.type].n
            : k.t === 'board'
              ? 'Menuju Kapal Udara'
              : k.t === 'atk'
                ? 'Menyerang ' + nameOf(k.e).toLowerCase()
                : k.t === 'build'
                  ? 'Membangun ' + titleB(k.b)
                  : k.t === 'fix'
                    ? 'Memperbaiki ' + (k.b.k === 'unit' ? U[k.b.type].n : titleB(k.b))
                    : k.st === 'ret'
                      ? `Mengantar ${u.carry.n} ${u.carry.k === 'gold' ? 'emas' : 'kayu'}`
                      : k.t === 'gold'
                        ? k.st === 'wait'
                          ? 'Antre masuk tambang'
                          : 'Menambang emas'
                        : 'Menebang pohon';
};
/* kotak item di panel: terisi, kosong, atau masih terkunci */
const bagH = u => {
  const n = slots(u),
    m = Math.max(u.bag.length, n, ...(U[u.type].hero ? Object.values(HX).map(h => h.slot) : [capOf(u.type)]));
  return `<div class="bag" role="group" aria-label="Item, ${u.bag.length} dari ${n} slot terisi">${Array.from({ length: m }, (_, i) => {
    const t = u.bag[i],
      l = openAt(u, i),
      b = (c, d, h) =>
        `<button class="${c}"${t ? ` style="border-color:${TR[ITEM[t].tr].k}"` : ''} data-a="bag:${i}" title="${d}" aria-label="${d}">${h}</button>`;
    return t
      ? b(
          'has',
          `${ITEM[t].n}, ${CLS[ITEM[t].cls].toLowerCase()} tier ${TR[ITEM[t].tr].n}. ${itemT(t, u.type)} ${touchy ? 'Ketuk' : 'Klik'} untuk memberikan atau meletakkannya.`,
          `<img src="${ICON[t]}" alt="">${naik(t) ? `<i class="pl">+${naik(t)}</i>` : ''}`
        )
      : i < n
        ? b('', 'Slot item kosong', 'Item')
        : l
          ? b('lock', `Slot item ini terbuka di level ${l}`, `Level<br>${l}`)
          : b('lock', lockS, `Balai<br>${LEND.lv}`);
  }).join('')}</div>`;
};
/* item di tas yang sedang dilihat: keterangannya, siapa di dekatnya yang bisa menerimanya, dan tombol untuk meletakkannya. Baru hilang dari tas kalau tombolnya ditekan */
let lihat = null;
const lihatH = (u, i) => {
  const t = u.bag[i];
  return `<img src="${ICON[t]}" alt=""><div><h2>${ITEM[t].n} ${trH(t)}</h2><p>${kindT(t)}. ${itemT(t, u.type)}${naik(t) < PLUS_MAX ? ` Dapat satu lagi yang sama untuk menjadikannya +${naik(t) + 1}.` : ' Sudah tingkat tertinggi.'}</p><div class="row">${penerima(
    u,
    i
  )
    .map(q => `<button class="ld" data-a="beri:${i}x${q.id.slice(1)}"><img src="${ICON[q.type]}" alt="">Berikan ke ${U[q.type].n}</button>`)
    .join('')}<button data-a="letak:${i}">Letakkan</button><button data-a="tas">Kembali</button></div></div>`;
};
/* item di tanah yang bisa diambil unit-unit us. dekatKita = item di tanah yang dekat pasukan atau bangunan sendiri */
const semuaH = us => {
    if (!kini.drops.length) return '';
    const l = us.filter(u => !u.duel && !u.ship && u.type !== 'worker'),
      ada = kini.drops.filter(o => {
        if (o.tar) return false;
        const d = l.filter(u => Math.hypot(o.x - u.x, o.z - u.z) <= 25);
        return d.some(u => bisa(u, o.type)) || (d[0] && !!heir(d[0], o.type, o.x, o.z));
      });
    return ada.length
      ? `<button class="ld id" data-a="semua"><img src="${ICON[ada[0].type]}" alt="">Ambil ${ada.length} item</button>`
      : '';
  },
  dekatKita = () =>
    kini.drops.filter(
      o =>
        !o.tar &&
        (kini.units.some(u => !u.foe && !u.duel && !u.hid && Math.hypot(o.x - u.x, o.z - u.z) <= 25) ||
          kini.blds.some(b => !b.foe && !b.duel && Math.hypot(o.x - b.x, o.z - b.z) <= 25))
    ),
  /* pengambil terbaik untuk item o: yang paling diuntungkan, lalu yang terdekat */
  penjemput = o =>
    kini.units
      .filter(u => !u.foe && !u.duel && !u.camp && !u.ship && !u.hid && !u.dead && bisa(u, o.type))
      .sort((a, b) => Math.hypot(a.x - o.x, a.z - o.z) - Math.hypot(b.x - o.x, b.z - o.z))
      .slice(0, 6)
      .sort((a, b) => gainOf(b, o.type) - gainOf(a, o.type))[0];
/* kotak item milik satu unit yang dipilih. Tempatnya sendiri (bagb), kecuali di HP tegak: sebaris dengan tombolnya */
const packH = (e, us) => (us.length === 1 && !e.foe && !bound(e) && capOf(e.type, e.lv) && (!e.duel || e.bag.length) ? bagH(e) : '');
/* syarat skill hero untuk pasukan jenis t yang belum terbuka */
const lockT = t => {
  const n = U[KIN[t]].n,
    o = `hero lain level ${LEND.hero} ke atas`;
  return hallLv() < LEND.lv
    ? `Terbuka di Balai level ${LEND.lv}: penuh kalau ${n} sudah terpilih, dipangkas kalau hanya ada ${o}.`
    : picked().length >= heroMax()
      ? `Naikkan hero ke level ${LEND.hero} untuk memakainya dengan kekuatan yang dipangkas.`
      : `${kini.mlm ? `Bebaskan ${n} dari tawanan` : `Panggil ${n} di Altar Hero`} untuk memakainya penuh, atau dipangkas kalau ada ${o}.`;
};
/* daftar skill unit u di panel. Angka pemulihan sudah termasuk Tongkat Suci */
const skH = u => {
  const d = U[u.type],
    K = kit(u),
    m = mendOf(u),
    q = gear(u, 'dur'),
    h = K && { ...K.h, ...(m ? { skC: m.c, skN: m.n } : {}), ...(q ? { pwT: K.h.pwT + q, prT: K.h.prT + q } : {}) },
    l = !K
      ? [
          [
            SKILL[KIN[u.type]][KINS[u.type]][0],
            'dari ' + U[KIN[u.type]].n,
            (KIN[u.type] === 'healer' ? 'Belum bisa memulihkan. ' : '') + lockT(u.type)
          ]
        ]
      : SKILL[K.n || K.t].flatMap(([n, f, g], i) =>
          !knows(K, i)
            ? []
            : [
                [
                  n,
                  !d.hero
                    ? ((K as any).cut ? 'dipangkas, tanpa ' : 'dari ') + U[K.t].n
                    : u.lv < SK_LV
                      ? `Level ${u.lv + 1}: ${g(skv(K.t, u.lv + 1, i) * boost(u, u.lv + 1), K.h, u.lv + 1)}`
                      : '',
                  f(m && !i ? m.v : kv(K, i), h, K.l)
                ]
              ]
        );
  return l.map(([n, e, t]) => `<p><b>${n}</b>${e ? `<em>${e}</em>` : ''}<span>${t}</span></p>`).join('');
};
/* efek item toko t dalam beberapa kata, untuk kartunya */
const fxS = t => {
  const o = ITEM[t];
  return [o.pow && `+${dec(o.pow)} serangan`, o.arm && `tahan ${dec(o.arm)}`, o.asp && `jeda -${dec(o.asp)}`, o.hp && `+${fmt(o.hp)} HP`]
    .filter(Boolean)
    .join('<br>');
};
/* panel penjaga Kamp Pelatihan dan Rakyat Bersatu: hanya keterangan, karena tidak bisa diperintah */
const wardH = e =>
  `<img src="${ICON[e.type]}" alt=""><div><h2>${nameOf(e)}</h2>${HPB}<p class="st">Serangan ${nanti.num(dmgOf(e))} tiap ${dec(cdOf(e))} detik, jarak ${dec(rangeOf(e))}${pct('def') && army(e.type) ? `, pertahanan ${pct('def')}%` : ''}${armOf(e) ? `, menahan ${nanti.num(armOf(e))}` : ''}</p><p>${doing(e)}${restT(e)}. ${e.type === 'folk' ? `Hanya menyerang monster raid, dan tidak bisa diperintah. Menahan ${nanti.num(per(U.folk, 'arm', e.lv))} dan memantulkan ${nanti.num(per(U.folk, 'ref', e.lv))} dari tiap serangan monster raid. Setelah raid, ia memperbaiki bangunan yang rusak, lalu kembali bekerja.` : `Menjaga ${MW.camp.n} dan tidak bisa diperintah. Kekuatannya ikut upgrade Pandai Besi.`}</p></div>`;
/* panel musuh: hanya keterangan, tanpa tombol */
/* panel monster: rank, artinya, dan XP-nya */
const rkH = k => `<span class="rk" style="--k:${RK[k].k}">${k}</span>`,
  /* label tier item t */ trH = t => `<span class="rk" style="--k:${TR[ITEM[t].tr].k}">${TR[ITEM[t].tr].n}</span>`,
  /* Rakyat Bersatu hanya menyerang monster raid, jadi tidak disebut */ antiAir = () =>
    Object.values(U)
      .filter(u => u.aa && !u.rk && u !== U.folk && (kini.mlm || !u.mlm))
      .map(u => u.n),
  /* siapa yang tidak bisa mengenai monster udara, dan siapa yang serangannya berkurang */ skyT = () => {
    const D = Object.values(U).filter(u => 'dmg' in u && !u.rk && !u.aa && (kini.mlm || !u.mlm)),
      a = D.filter(u => !u.am).map(u => u.n),
      b = D.filter(u => u.am),
      p = b.every(u => u.am === b[0].am);
    return (
      (a.length ? ` ${listing(a)} tidak bisa mengenainya.` : '') +
      (b.length
        ? ` Serangan ${listing(b.map(u => u.n + (p ? '' : ` ${nanti.num(u.am * 100)}%`)))} ke monster udara${p ? ` ${nanti.num(b[0].am * 100)}%` : ''}.`
        : '')
    );
  };
const hitM = (t, w = 1, cd = U[t].cd) => {
  const d = U[t];
  return `Serangan ${nanti.num(d.dmg * w)} tiap ${dec(cd)} detik, jarak ${dec(d.rg)} petak${d.area ? `, area ${dec(d.area)}` : ''}`;
};
/* keterangan pasukan t di kartunya */
const statT = t => {
  const d = U[t];
  return (
    `${fmt(d.hp)} HP. ` +
    (t === 'worker'
      ? 'Menambang, memotong pohon, membangun, dan memperbaiki.'
      : d.hold
        ? `Mengangkut sampai ${d.hold} pasukan, tidak bisa menyerang.`
        : hitM(t) +
          (d.mn ? `, minimal ${dec(d.mn)}` : '') +
          (d.bm ? `, ke bangunan ${nanti.num(d.dmg * d.bm)}` : '') +
          '.' +
          (d.aa
            ? ''
            : d.am
              ? ` Ke monster udara ${nanti.num(d.am * 100)}%, tidak bisa mengenai kapal.`
              : ' Tidak bisa mengenai yang terbang.'))
  );
};
const monH = e => {
  const d = U[e.type];
  return `<img src="${ICON[e.type]}" alt=""><div><h2>${d.n} ${rkH(d.rk)}</h2>${HPB}<p class="st">${hitM(e.type, e.wk || 1, cdOf(e))}${d.bm ? `, ke bangunan ${nanti.num(d.dmg * d.bm)}` : ''}${!e.fury && (furyOf(e, 'aPow') || furyOf(e, 'aArm')) ? `. Kemarahan Jendral: serangan +${dec(furyOf(e, 'aPow'))}, menahan ${dec(furyOf(e, 'aArm'))}` : ''}</p><p><span class="rkT">${TIER[RK[d.rk].t][1]} </span>${e.wk ? 'Langsung menyerang begitu dipanggil.' : d.see ? 'Agresif.' : 'Hanya membalas kalau diserang.'} Memberi ${fmt(Math.round(d.xp * (e.wk || 1)))} XP untuk hero dalam ${XPR} petak.${e.wk ? ` Dipanggil Tangisan Raja Goblin, kekuatannya ${nanti.num(e.wk * 100)}%.` : ''}${d.air ? skyT() : ''} ${nanti.lootT(d)}${d.crH && e.raid == null ? ` Pukulan Retakan mulai HP ${fmt(d.crH)}, lagi tiap turun ${fmt(d.crS)}: pukulan ${nanti.num(d.dmg * d.crM)}, lalu retakan ${nanti.num(d.dmg)} tiap ${dec(d.crC)} detik.` : ''}${cries(e) ? ` Tangisan Raja Goblin: saat kalah, memanggil ${cryL(d)} berkekuatan ${nanti.num(d.cryP)}%.` : ''}${d.raH && e.raid == null ? ` Kemarahan Jendral ${e.fury ? 'aktif' : `saat pengawalnya kalah atau HP ${fmt(d.raH)}`}: orc dalam ${dec(d.raR)} petak +${dec(d.aPow)} serangan, menahan ${dec(d.aArm)}. Hantaman Kampak Orc di HP ${axL(d)}: hantaman kedua ${nanti.num(d.axD)}.` : ''}${d.baS && e.raid == null ? ` ${ballNm(d)} tiap HP berkurang ${fmt(d.baS)}: ${nanti.num(d.baD)} dalam radius ${dec(d.baR)} petak.` : ''}${d.hwH && e.raid == null ? ` Hawa Panas ${e.hwt > 0 ? 'aktif' : `di HP ${heatL(d)}`}: ${nanti.num(d.hwD)} tiap detik dalam ${dec(d.hwR)} petak, ${nanti.num(d.hwT)} detik.` : ''}${d.hwI ? ' Kebal terhadap Hawa Panas.' : ''}${d.swH && e.raid == null ? ` Gesitan ${e.agile ? 'aktif' : `mulai HP ${fmt(d.swH)}`}: jeda serangan ${dec(d.swC)} detik.` : ''}${d.rmS && e.raid == null ? ` Serudukan tiap HP berkurang ${fmt(d.rmS)}: ${nanti.num(d.rmD)} ke target terdekat.` : ''}${d.hdH && e.raid == null ? ` ${hideNm(d)} ${e.hard ? 'aktif' : `mulai HP ${fmt(d.hdH)}`}: menahan ${dec(d.hdA)} dari tiap serangan.` : ''}${d.clH && d.clN > 0 && e.raid == null && !e.cld && hpOf(e) > d.clH ? ` Memanggil ${d.clN} ${U[d.clT].n} di HP ${fmt(d.clH)}.` : ''}</p></div>`;
};
const foeH = e => {
  if (wild(e)) return monH(e);
  const d = e.k === 'unit' ? U[e.type] : gunOf(e),
    a = d && 'dmg' in d ? [e.k === 'unit' ? dmgOf(e) : d.dmg, e.k === 'unit' ? cdOf(e) : d.cd, e.k === 'unit' ? rangeOf(e) : d.rg] : null;
  return `<img src="${ICON[LVL[e.type] && e.lv > 1 ? e.type + e.lv : e.kind || e.type]}" alt=""><div><h2>${nameOf(e)}</h2>${HPB}<p class="st">${a ? `Serangan ${nanti.num(a[0])} tiap ${dec(a[1])} detik, jarak ${dec(a[2])} petak${d.tg > 1 ? `, sampai ${d.tg} musuh sekaligus` : ''}` : 'Tidak bisa menyerang'}</p><p>${mates(0, e.foe) ? `Sekutu, tidak bisa diserang.${e.k === 'bld' || broken(e) ? ` Pilih pekerja, lalu ${touchy ? 'ketuk' : 'klik kanan'} untuk membantu ${e.k === 'bld' && !e.done && !e.rel ? 'membangunnya' : 'memperbaikinya'}.` : ''}` : `Pilih pasukan, lalu ${touchy ? 'ketuk' : 'klik kanan'} musuh ini untuk menyerang.`}${!mates(0, e.foe) && e.k === 'unit' && d.air ? ' Hanya ' + listing(antiAir()) + ' yang bisa mengenainya.' : ''}</p></div>`;
};
let sig = '',
  csig = '',
  bsig = '';
const HPB = '<div class="hp"><u id="hb"></u><b id="hn"></b></div>';
const put = (el, h) => {
  const a = (document.activeElement as HTMLElement)?.dataset?.a,
    has = el.contains(document.activeElement),
    j = el.querySelector('.jb')?.scrollLeft,
    v = el.querySelector('.hl')?.scrollTop;
  el.innerHTML = h;
  if (j && el.querySelector('.jb')) el.querySelector('.jb').scrollLeft = j;
  if (v && el.querySelector('.hl')) el.querySelector('.hl').scrollTop = v;
  if (has && a) el.querySelector(`[data-a="${a}"]`)?.focus();
};
/* kartu naik level Balai b, untuk panel perintahnya (a = up) dan untuk tombol kuning di kartu Balai (a = uph:id) */
const hallUp = (b, a, i) => {
  const l = b.lv + 1,
    o = nextLv(b),
    op = [opensT(l), giftT(l)].filter(Boolean).join(', serta ');
  return card(
    a,
    'hall' + l,
    {
      ...o,
      n: 'Naik level ' + l,
      d: `${fmt(o.hp)} HP, sampai ${o.men} pekerja, ${o.cap} populasi${plusT(l)}${gunT(o)}${op ? ', ' + op : ''}`
    },
    o.time + ' detik',
    i
  );
};
/* daftar Balai Utama milik pemain, termasuk yang masih dibangun. Kartunya menggeser kamera, dan daftarnya tetap terbuka. data-hp = garis HP atau kemajuan bangunan, diperbarui di ui tanpa menggambar ulang kartunya */
const hallsH = () => {
  const l = kini.blds.filter(b => b.type === 'hall' && !b.foe && !b.duel);
  return l.length
    ? `<div class="hl" role="group" aria-label="Balai Utama yang kamu miliki">${l
        .map((b, i) => {
          const n = l.length > 1 ? 'Balai ' + (i + 1) : B.hall.n,
            up = b.done && b.up == null && nextLv(b);
          return `<div class="hc"><button data-a="go:${b.id}" title="Arahkan kamera ke ${n}"><img src="${ICON[b.lv > 1 ? 'hall' + b.lv : 'hall']}" alt=""><b>${n}</b><span>${!b.done ? 'sedang dibangun' : b.up != null ? `sedang naik ke level ${b.lv + 1}` : up ? `naik ke level ${b.lv + 1}` : 'level ' + b.lv}</span></button>${up ? hallUp(b, 'uph:' + b.id, -1) : ''}${!b.done || b.up != null || b.dmg > 0 ? `<i><u data-hp="${b.id}"></u></i>` : ''}</div>`;
        })
        .join('')}</div>`
    : '';
};
/* kegiatan pekerja: [task, namanya, gambar tempatnya]. Membangun dan memperbaiki memakai gambar bangunan atau mesinnya sendiri. go = semua yang lain. jobKey kosong = menganggur */
const JOBS = [
  ['raid', 'Melawan raid'],
  ['gold', 'Menambang', 'mine'],
  ['wood', 'Memotong pohon', 'oak'],
  ['build', 'Membangun'],
  ['fix', 'Memperbaiki'],
  ['run', 'Menghindar'],
  ['ship', 'Di kapal', 'airship'],
  ['go', 'Berjalan']
];
const jobKey = u =>
    u.type === 'folk' ? 'raid' : u.ship ? 'ship' : u.task ? (JOBS.some(j => j[0] === u.task.t) ? u.task.t : 'go') : u.lead ? 'go' : '',
  crewBy = k => kini.units.filter(u => crewed(u) && !u.foe && !u.duel && jobKey(u) === k),
  picOf = b => ICON[b.kind] || (b.lv > 1 && ICON[b.type + b.lv]) || ICON[b.type];
const jobsH = () => {
  const n = crewBy('').length,
    r = folksOf().length ? 0 : hurts().length,
    f = (a, s, n, t, c, d) =>
      `<button data-a="${a}" class="${c}" title="${d}"><img src="${s}" alt=""><b>${n}</b><span>${t}</span></button>`,
    see = `${touchy ? 'Ketuk' : 'Klik'} untuk melihatnya`;
  let h =
    (n ? f('idle', ICON.worker, n, 'Menganggur', 'id', `${n} pekerja menganggur. ${see} (I)`) : '') +
    JOBS.map(([k, n, p]) => {
      const l = crewBy(k),
        b = l[0]?.task?.b;
      return l.length
        ? f(
            'job:' + k,
            b ? picOf(b) : ICON[p] || ICON[k === 'raid' ? 'folk' : 'worker'],
            l.length,
            n,
            '',
            `${l.length} pekerja sedang ${n.toLowerCase()}. ${see}`
          )
        : '';
    }).join('') +
    (r
      ? `<button data-a="fixall" title="Semua pekerja memperbaiki semua bangunan yang rusak, lalu kembali ke kegiatan sebelumnya"><svg aria-hidden="true"><use href="#s-ham"/></svg><b>Perbaiki bangunan</b><span id="fm"></span></button>`
      : '');
  const it = dekatKita();
  if (it.length) h += f('item', ICON[it[0].type], it.length, 'Item di tanah', 'id', `${it.length} item belum diambil. ${see}`);
  return h ? `<div class="jb" role="group" aria-label="Kegiatan pekerja">${h}</div>` : '';
};
/* keterangan tambang m: milik siapa, siapa penjaganya, dan tombol untuk mengambilnya dengan satu ketukan */
const tambangT = m => {
  const t = tuan(m),
    g = guards(m);
  if (m.gold <= 0) return 'Emasnya sudah habis.';
  if (t !== null)
    return t === 0
      ? 'Milikmu. Pekerja masuk satu per satu, jadi paling banyak 5 pekerja.'
      : `Milik ${sideN(t) || 'kerajaan lain'}. ${mates(t, 0) ? 'Kerajaan ini sekutumu.' : 'Hancurkan Balai Utamanya kalau mau merebutnya.'}`;
  if (g) return `Dijaga ${g}. Kalahkan dulu penjaganya, lalu tambangnya bisa diambil.`;
  return `Bebas. Bangun Balai Utama di dekatnya supaya tambang dan tanah di sekitarnya jadi wilayahmu.</p><div class="row"><button class="ld id" data-a="ambil">Bangun Balai di sini ${cost(B.hall)}</button></div><p hidden>`;
};
/* selama memilih tempat, panelnya berisi petunjuk dan satu tombol untuk selesai. Di layar sentuh kartu-kartunya disembunyikan dulu, supaya tanahnya terlihat luas */
const taruhH = () => {
  const jari = kini.place.jari;
  if (kini.place.t === 'lahan')
    return `<img src="${ICON.oak}" alt=""><div><h2>Buka lahan</h2><p>${jari ? 'Geser lingkarannya ke' : 'Klik'} hutan yang mau dikosongkan. Semua pohon di dalam lingkaran ditebang</p><div class="row${jari ? ' jari' : ''}">${jari ? '<button class="ld id" data-a="taruh">Tebang</button>' : ''}<button class="ld${jari ? '' : ' id'}" data-a="lahan">Batal</button></div></div>`;
  const { t, me, a } = kini.place,
    w = t === 'wall',
    kt = jari ? 'Ketuk' : 'Klik',
    /* tembok yang titik akhirnya masih di titik awal dan sudah terisi: menekan tombolnya memulai dari tempat lain */
    ulang = w && a && a[0] === kini.place.i && a[1] === kini.place.j && !kini.place.ok;
  return `<img src="${ICON[t]}" alt=""><div><h2>${me ? 'Pindahkan' : 'Taruh'} ${B[t].n}</h2><p>${
    w
      ? a
        ? `${jari ? 'Geser ke' : 'Klik'} titik akhirnya${jari ? ', lalu tekan Bangun' : ''}. Garis berikutnya menyambung dari situ${jari ? '' : '. Klik titik yang sama untuk mulai di tempat lain'}`
        : `${kt} titik awalnya. ${tally('wall')} dari ${most('wall')} terpakai`
      : t === 'gate'
        ? `${jari ? 'Geser ke' : 'Klik'} temboknya, atau tanah kosong 2 x 2 petak`
        : `${jari ? 'Geser dengan jari ke tempat di' : 'Klik tanah di'} dalam garis kuning${jari ? `, lalu tekan ${me ? 'Pindahkan' : 'Bangun'}` : ''}`
  }</p><div class="row${jari ? ' jari' : ''}">${jari ? `<button class="ld id" data-a="taruh">${w && !a ? 'Mulai di sini' : ulang ? 'Mulai di tempat lain' : me ? 'Pindahkan' : 'Bangun'}</button>` : ''}${bisaPutar(t) && !B[t].air ? `<button class="ld" data-a="putar" title="Putar bangunannya seperempat putaran (R)">Putar${touchy ? '' : ' <kbd>R</kbd>'}</button>` : ''}<button class="ld${jari ? '' : ' id'}" data-a="${me ? 'rel' : 'b:' + t}">${w ? 'Selesai' : 'Batal'}</button></div></div>`;
};
const ui: ((force?: any) => void) & { h?: string } = (force?) => {
  if (NET.proxy || kini.demo) return;
  const rp = RAPAT() ? v => (v < 1e4 ? fmt(v) : dec(Math.floor(v / 100) / 10) + 'rb') : fmt;
  tulis($('v-gold'), rp(S.gold));
  tulis($('v-wood'), rp(S.wood));
  if ($('r-coal').hidden === !!kini.mlm) $('r-coal').hidden = !kini.mlm;
  if ($('r-food').hidden === !!kini.mlm) $('r-food').hidden = !kini.mlm;
  if (kini.mlm) {
    tulis($('v-coal'), rp(S.coal));
    tulis($('v-food'), rp(Math.floor(S.makan || 0)));
  }
  tulis($('v-crew'), crewUsed() + '/' + crewCap());
  const pu = popUsed(),
    pc = popCap();
  tulis($('v-pop'), pu + '/' + pc);
  /* pasukan yang sudah ada tidak dibubarkan kalau Rumahnya roboh, jadi angkanya bisa lewat batas: beri tahu sebabnya */
  if ($('r-pop').classList.toggle('lewat', pu > pc) !== kini.popL) {
    kini.popL = pu > pc;
    $('r-pop').title = kini.popL
      ? 'Populasi lewat batas karena Rumah roboh. Pasukan baru bisa dilatih lagi setelah Rumah dibangun ulang.'
      : 'Populasi pasukan dan hero: terpakai / kapasitas. Pekerja tidak ikut dihitung.';
  }
  heroBar();
  const n = crewBy('').length,
    wd = !RAPAT();
  drawSides();
  paintAjak();
  paintBerkah();
  /* memilih sesuatu menutup panel yang terbuka, kecuali kartu bangunan untuk pekerja */
  if (kini.mlm && kini.sel.length && !kini.sel.some(u => u.type === 'worker' && !u.foe)) tutupTab();
  paintMisi();
  paintPos();
  const e = kini.sel[0],
    us = kini.sel.filter(o => o.k === 'unit');
  let h = '',
    cm = '';
  if (!e) {
    h = kini.mlm ? kosongH() : jobsH();
    cm = kini.mlm ? kartuH() : hallsH();
  } else if (e.foe && !e.duel) h = foeH(e);
  else if (bound(e)) h = wardH(e);
  else if (us.length) {
    const w = us.filter(u => u.type === 'worker').length;
    h = `<img src="${wajah((us.find(u => U[u.type].hero) || us[0]).type)}" alt=""><div><h2>${us.length > 1 ? us.length + ' unit' : nameOf(e)}</h2>${
      wd && us.length > 1
        ? usH(us)
        : `<p>${
            us.length > 1
              ? Object.keys(U)
                  .map(t => [us.filter(u => u.type === t).length, U[t].n.toLowerCase()])
                  .filter(a => a[0])
                  .map(a => a.join(' '))
                  .join(', ')
              : doing(e) + xpT(e) + restT(e) + (broken(e) ? '. <span id="fc"></span>' : '')
          }</p>`
    }${us.length > 1 ? '' : HPB + (U[e.type].hold ? `<p>Muatan ${cargo(e)}/${U[e.type].hold} pasukan, kecepatan ${(pace(e) / PACE).toLocaleString('id-ID', { maximumFractionDigits: 2 })}</p>` : `<p class="st">${e.type === 'worker' ? `Memperbaiki ${tune.repHp} HP per detik` : `Serangan ${nanti.num(dmgOf(e))} tiap ${cdOf(e).toLocaleString('id-ID')} detik, jarak ${dec(rangeOf(e))}${U[e.type].mn ? `, minimal ${dec(U[e.type].mn)}` : ''}${U[e.type].bm ? `, ke bangunan ${nanti.num(dmgOf(e) * U[e.type].bm)}` : ''}${U[e.type].heroM ? `, ke hero ${nanti.num(dmgOf(e) * U[e.type].heroM)}` : ''}${U[e.type].am ? `, ke monster udara ${nanti.num(dmgOf(e) * U[e.type].am)}` : ''}${U[e.type].crash ? `, saat jatuh ${nanti.num(dmgOf(e) * U[e.type].crash)}` : ''}${pct('def') && army(e.type) ? `, pertahanan ${pct('def')}%` : ''}${gear(e, 'run') ? `, kecepatan ${dec(pace(e) / PACE)}` : ''}${armOf(e) ? `, armor ${nanti.num(armOf(e))}` : ''}${gear(e, 'eva') ? `, menghindar ${nanti.num(gear(e, 'eva'))}%` : ''}${gear(e, 'amp') ? `, skill +${nanti.num(gear(e, 'amp') * skLv(e.lv))}%` : ''}${auraOf(e, 'aPow') || auraOf(e, 'aArm') ? `, dalam ${ITEM.crown.n}` : ''}`}</p>`)}<div class="row">${us.some(u => U[u.type].hold && cargo(u)) ? `<button data-a="out" title="Turunkan muatan (U)">Turunkan semua</button>` : ''}<button data-a="stop">Berhenti</button>${kini.mlm ? kruH(us) : workH(us)}${w === us.length && n ? `<button class="ld id" data-a="idle" title="Ke pekerja yang menganggur berikutnya (I)"><img src="${ICON.worker}" alt="">${n} menganggur</button>` : ''}${semuaH(us)}${reguH(us)}${autoH(us)}${followH(us)}${us.length === 1 && broken(e) ? '<button data-a="fix" title="Kirim satu pekerja untuk memperbaikinya">Perbaiki</button>' : ''}${touchy ? '<button data-a="none">Lepas</button>' : ''}${wd ? '' : packH(e, us)}</div></div>`;
    if (w && kini.mlm) cm = kartuH();
    else if (w)
      cm = ['hall', 'altar', 'rax', 'house', 'smith', 'mill', 'multi', 'tower', 'wall', 'gate']
        .map((t, i) => {
          const m = most(t),
            n = m && `${tally(t)} dari ${m}`;
          return card(
            'b:' + t,
            t,
            m ? { ...B[t], d: `${B[t].d}. Sudah ada ${n}` } : B[t],
            t === 'house' ? `+${homePop(1)} populasi` : t === 'hall' ? `+${HL[1].cap} populasi` : n || B[t].fx,
            i,
            kini.place?.t === t,
            maxed(t)
          );
        })
        .join('');
    else if (us.length === 1 && (U[e.type].hero || KIN[e.type])) cm = `<div class="sk">${skH(e)}</div>`;
  } else if (e.k === 'bld') {
    const d = B[e.type];
    if (e.rel)
      h = `<img src="${ICON[LVL[e.type] && e.lv > 1 ? e.type + e.lv : e.type]}" alt=""><div><h2>${nameOf(e)}</h2>${HPB}<p>Sedang dipindahkan ke sini. Bisa dipakai lagi setelah selesai</p><div class="bar"><u id="pg"></u></div></div>`;
    else if (!e.done)
      h = `<img src="${ICON[e.type]}" alt=""><div><h2>${d.n}</h2>${HPB}<p>${kini.units.some(u => u.task?.b === e) ? 'Sedang dibangun' : 'Butuh pekerja untuk lanjut'}</p><div class="bar"><u id="pg"></u></div><div class="row"><button data-a="cancelb">Batalkan</button></div></div>`;
    else {
      const hall = e.type === 'hall',
        nx = nextLv(e),
        op = hall && nx ? [opensT(e.lv + 1), giftT(e.lv + 1)].filter(Boolean).join(', serta ') : '',
        gn = gunOf(e),
        fb =
          e.dmg > 0 && !e.duel
            ? '<button class="mend" data-a="fix" title="Semua pekerja memperbaiki bangunan ini, lalu kembali ke kegiatan sebelumnya"><b>Perbaiki</b><small id="fm"></small></button>'
            : '',
        tw = TW[e.kind],
        baris = e.pg ? deret(e).length : 0,
        pg = e.pg
          ? `${e.type === 'wall' ? '<button data-a="gerbang" title="Ganti bagian tembok ini dengan gerbang yang bisa dilewati pasukanmu">Jadikan gerbang</button>' : ''}<button data-a="bongkar" title="Membongkar, separuh harganya kembali">Bongkar</button>${baris > 1 ? `<button data-a="deret" title="Membongkar semua tembok dan gerbang yang segaris dengan ini, separuh harganya kembali">Bongkar sederet (${baris})</button>` : ''}`
          : '',
        sh = gn
          ? `<p class="st">Serangan ${nanti.num(gn.dmg + (tw ? tier(e, 'mach').ma : 0))} tiap ${dec(gn.cd)} detik, jarak ${dec(gn.rg)} petak${gn.tg > 1 && !tw ? `, sampai ${gn.tg} musuh sekaligus` : ''}</p>`
          : e.kind === 'camp'
            ? `<p>${campT(e)}</p>`
            : '';
      h = `<img src="${ICON[LVL[e.type] && e.lv > 1 ? e.type + e.lv : e.kind || e.type]}" alt=""><div><h2>${nameOf(e)}</h2>${HPB}${sh}${
        e.up != null
          ? `<p>Naik ke level ${e.lv + 1}${e.q.length ? `, ${e.q.length} pekerja menunggu dilatih` : ''}</p><div class="bar"><u id="pg"></u></div><div class="row"><button data-a="cancelu">Batalkan</button>${fb}</div>`
          : e.res
            ? `<p>${kindOf(e.res.k) ? 'Sedang diubah menjadi ' + kindOf(e.res.k).n : `Mengerjakan upgrade ${LINE[e.res.k].toLowerCase()} tingkat ${S.tech[e.res.k] + 1}`}</p><div class="bar"><u id="pg"></u></div><div class="row"><button data-a="cancelr">Batalkan</button>${fb}</div>`
            : e.q.length
              ? `${e.type === 'altar' ? `<p>${S.roster[e.q[0].type] ? `Membangkitkan ${U[e.q[0].type].n} level ${S.roster[e.q[0].type].lv}` : 'Memanggil ' + U[e.q[0].type].n}, <span id="qs"></span>. Klik gambarnya untuk batal</p>` : ''}<div class="row">${e.q.map((q, i) => `<button class="q" data-a="q:${i}" title="Batalkan ${U[q.type].n}" aria-label="Batalkan ${U[q.type].n}"><img src="${ICON[q.type]}" alt="">${i ? '' : '<u id="pg"></u>'}</button>`).join('')}${fb}</div>`
              : fb || pg
                ? `${pg && !fb ? `<p>${d.d}</p>` : ''}<div class="row">${fb}${pg}</div>`
                : `<p>${
                    e.type === 'house'
                      ? `Menampung ${homePop(e.lv)} populasi. ${gn ? `Menyerang satu musuh di darat${gn.aa ? ' atau udara' : ''} yang mendekat` : 'Mulai level 2 bisa menyerang musuh di dekatnya'}`
                      : hall
                        ? nx
                          ? `Level ${e.lv + 1}: ${fmt(nx.hp)} HP, sampai ${nx.men} pekerja, ${nx.cap} populasi${plusT(e.lv + 1)}${gn ? `, serangan ${dec(nx.dmg)}` : gunT(nx)}${op ? ', ' + op : ''}${!kini.mlm && wavesAt(e.lv + 1).length && hallLv(0) <= e.lv ? `. Membuka ${wavesAt(e.lv + 1).length} wave raid: ${raidR(e.lv + 1)}` : ''}`
                          : `Level tertinggi, sampai ${HL[e.lv].men} pekerja, menampung ${HL[e.lv].cap} populasi${plusT(e.lv)}`
                        : e.type === 'smith' && (pct('atk') || pct('def'))
                          ? `Pasukan selain mesin: serangan +${pct('atk')}%, pertahanan +${pct('def')}%`
                          : e.type === 'mill' && (S.tech.mach || S.tech.bld)
                            ? [
                                ['mach', o => `Mesin: serangan +${dec(o.ma)}, HP +${fmt(o.mh)}`],
                                ['bld', o => `Bangunan: HP +${fmt(o.bh)}, pantulan ${dec(o.br)}%`]
                              ]
                                .filter(([k]: any[]) => S.tech[k])
                                .map(([k, f]: any[]) => f(UW[S.tech[k]]))
                                .join('. ')
                            : e.type === 'altar'
                              ? altarT()
                              : tw
                                ? hitT(e.kind)
                                : e.type === 'tower'
                                  ? 'Belum bisa menyerang. Pilih satu upgrade, setelah itu tidak bisa diganti.'
                                  : e.kind === 'shop'
                                    ? `Tiap item paling banyak ${quota()} sesuai level Balai. Stoknya terisi lagi kalau itemnya jatuh, hilang, atau tidak dipakai lagi.`
                                    : e.kind === 'camp'
                                      ? healT() + '.'
                                      : e.type === 'multi'
                                        ? 'Pilih satu upgrade, setelah itu tidak bisa diganti.'
                                        : d.d
                  }</p>`
      }${posH(e)}</div>`;
      const L = Object.keys(U).filter(t => U[t].from === e.type && !U[t].hero),
        hl = hallLv();
      cm = L.map((t, i) =>
        card(
          't:' + t,
          t,
          { ...U[t], sn: { ballista: 'Balista', airship: 'K. Udara', warship: 'K. Perang', bomber: 'Pengebom' }[t], d: U[t].d || statT(t) },
          U[t].lv > hl
            ? 'Balai level ' + U[t].lv
            : U[t].max && maxed(t)
              ? `${fleet(t)} dari ${U[t].max}`
              : (U[t].max ? `${fleet(t)} dari ${U[t].max}<br>` : '') + U[t].time + ' detik',
          i,
          0,
          U[t].lv > hl || maxed(t)
        )
      ).join('');
      if (nx && e.up == null && !hall)
        cm = card(
          'up',
          e.type + (e.lv + 1),
          {
            ...nx,
            n: 'Naik level ' + (e.lv + 1),
            d: `${fmt(nx.hp)} HP, ${homePop(e.lv + 1)} populasi, menyerang musuh dalam ${dec(nx.rg)} petak dengan serangan ${dec(nx.dmg)}`
          },
          nx.lv > hl ? 'Balai level ' + nx.lv : `${homePop(e.lv + 1)} populasi<br>serangan ${dec(nx.dmg)}<br>${nx.time} detik`,
          0,
          0,
          nx.lv > hl
        );
      /* kartu kembalikan pekerja ada di antara melatih dan naik level, supaya letaknya tidak bergeser ke bawah kursor saat kartu naik level hilang. Sengaja tanpa tombol huruf */
      if (hall) {
        const o = backG(),
          n = crewOf().length;
        cm += card(
          'back',
          'worker',
          {
            n: 'Kembalikan',
            d: `Kembalikan satu pekerja: jumlah pekerja berkurang 1, dan ${o.g} emas kembali (${tune.backP}% harganya). Yang menganggur didahulukan`
          },
          n ? `pekerja (${n})<br>+${o.g} emas<br>-1 pekerja` : folksOf().length ? 'sedang melawan raid' : 'belum ada pekerja',
          -1,
          0,
          !n
        );
      }
      if (hall && nx && e.up == null) cm += hallUp(e, 'up', L.length);
      if (SHOP[e.type] && !e.res)
        cm = SHOP[e.type]
          .filter(k => UPS[k][S.tech[k] + 1])
          .map((k, i) => {
            const n = S.tech[k] + 1,
              o = UPS[k][n],
              lock = o.lv > hl;
            return card(
              'r:' + k,
              k,
              { g: o.g, w: o.w, bd: n, n: LINE[k] + ' ' + n, d: `${gainT(k, o)} ${o.time} detik` },
              lock
                ? 'Balai level ' + o.lv
                : k === 'mach'
                  ? `+${dec(o.ma)} serangan<br>+${fmt(o.mh)} HP<br>${o.time} detik`
                  : k === 'bld'
                    ? `+${fmt(o.bh)} HP<br>pantulan ${dec(o.br)}%<br>${o.time} detik`
                    : `+${o[k]}%, ${o.time} detik`,
              i,
              0,
              lock
            );
          })
          .join('');
      /* pilihan upgrade Menara Jaga. Angka serangannya sudah termasuk upgrade Mesin */
      if (e.type === 'tower' && !tw && !e.res)
        cm = Object.keys(TW)
          .map((k, i) => {
            const o = TW[k],
              lock = o.lv > hl,
              a = nanti.num(o.dmg + tier(e, 'mach').ma);
            return card(
              'k:' + k,
              k,
              { g: o.g, w: o.w, n: o.n, d: `${o.n}: serangan ${a} tiap ${dec(o.cd)} detik, jarak ${dec(o.rg)} petak. ${hitT(k)}` },
              lock
                ? 'Balai level ' + o.lv
                : `serangan ${a}<br>${o.area ? `area ${dec(o.area)} petak` : o.tg > 1 ? o.tg + ' sasaran' : o.sl ? `melambat ${dec(o.sl)}%` : '1 sasaran'}<br>${o.time} detik`,
              i,
              0,
              lock
            );
          })
          .join('');
      /* pilihan Bangunan Serbaguna, barang di Toko Item (sisa stoknya di belakang nama, supaya tetap terlihat di layar kecil) */
      if (e.type === 'multi' && !e.kind && !e.res)
        cm = Object.keys(MW)
          .map((k, i) => {
            const o = MW[k],
              n = tallyK(k),
              m = mostK(k),
              x = moreK(k),
              full = n >= m,
              lock = full || o.lv > hl;
            return card(
              'k:' + k,
              k,
              { g: o.g, w: o.w, n: o.n, d: kindD(k) },
              full
                ? `sudah ${n} dari ${m}${x ? '<br>tambah di Balai level ' + x : ''}`
                : lock
                  ? 'Balai level ' + o.lv
                  : `${n} dari ${m}<br>${k === 'shop' ? GOODS.length + ' item khusus' : 'pemulihan dan penjaga'}<br>${o.time} detik`,
              i,
              0,
              lock
            );
          })
          .join('');
      if (e.kind === 'shop')
        cm = GOODS.map((t, i) => {
          const o = ITEM[t],
            n = stockOf(t),
            r = n ? buyer(e, t) : null;
          return card(
            'buy:' + t,
            t,
            { g: o.g, bd: n, n: `${o.n} (${n})`, d: `${o.n}, ${kindT(t).toLowerCase()}. ${itemT(t)} Stok ${n} dari ${quota()}` },
            r
              ? `${fxS(t)}<br>untuk ${U[r.type].n}`
              : n
                ? kini.units.some(u => !u.foe && !u.duel && slots(u) > 0)
                  ? 'tas penuh'
                  : 'butuh hero'
                : 'stok habis',
            i,
            0,
            !r
          );
        }).join('');
      /* tanpa tombol huruf dan selalu paling belakang, supaya letak kartu lain tidak bergeser */
      if (kini.mlm && e.type === 'smith' && !e.res) cm += smithH();
      if (kini.mlm && tw && e.type === 'tower') cm = menaraH(e);
      if (bisaGeser(e.type) && !e.duel) {
        const o = relC(e.type),
          no = relWhy(e);
        cm += card(
          'rel',
          e.type + (LVL[e.type] && e.lv > 1 ? e.lv : ''),
          {
            ...o,
            n: 'Pindahkan',
            d: no || `Pindahkan ${B[e.type].n} ke tempat lain di area kotamu, ${dec(o.time)} detik. Selama dipindahkan tidak bisa dipakai`
          },
          no ? 'masih bekerja' : dec(o.time) + ' detik',
          -1,
          kini.place?.me === e,
          !!no
        );
      }

      /* setelah dua hero terpilih, hanya kartu keduanya yang tampil */
      if (e.type === 'altar') {
        const p = picked(),
          full = p.length >= heroMax();
        cm = Object.keys(U)
          .filter(t => U[t].hero && !U[t].mlm && (!full || p.includes(t)))
          .map((t, i) => {
            const o = U[t],
              st = heroSt(t),
              c = priceOf(t),
              lv = (st === 'alive' ? heroes().find(u => u.type === t) : S.roster[t])?.lv || 1,
              d = `${o.n}, ${o.hero}. ${skT(t, lv)}`;
            if (st === 'alive' || st === 'queue')
              return card(
                't:' + t,
                t,
                { n: o.n, d },
                st === 'alive' ? `level ${lv}<br>masih hidup` : S.roster[t] ? `level ${lv}<br>dibangkitkan` : 'sedang dipanggil',
                i,
                0,
                1
              );
            return card(
              't:' + t,
              t,
              p.length
                ? { n: o.n, g: c.g, w: c.w, pop: o.pop, d: st ? `Bangkitkan ${o.n} level ${lv}` : d }
                : { n: o.n, free: 1, pop: o.pop, d },
              st ? `bangkit level ${lv}<br>${c.time} detik` : p.length ? `${o.hero}<br>${c.time} detik` : o.hero,
              i,
              st === 'fallen'
            );
          })
          .join('');
      }
    }
  } else if (e.k === 'dum')
    h = `<img src="${ICON[e.air ? 'kite' : e.s > 1 ? 'hut' : 'dummy']}" alt=""><div><h2>${nameOf(e)}</h2>${HPB}<p>${e.air ? 'Sasaran udara. Hanya ' + listing(antiAir().map(n => n.toLowerCase())) + ' yang bisa mengenainya.' : (e.s > 1 ? 'Sasaran bangunan. ' : '') + 'Pilih pasukan, lalu klik kanan sasaran ini.'}</p></div>`;
  else if (e.k === 'item') {
    const jp = penjemput(e);
    h = `<img src="${ICON[e.type]}" alt=""><div><h2>${nameOf(e)} ${trH(e.type)}</h2><p>${kindT(e.type)}. ${itemT(e.type)}</p><p>${jp ? `Paling berguna untuk ${nameOf(jp)}.` : 'Belum ada hero atau pasukan yang bisa membawanya.'}${tune.dropT > 0 ? ' Hilang dalam <span id="dl"></span>.' : ''}</p>${jp ? `<div class="row"><button class="ld id" data-a="jemput"><img src="${ICON[jp.type]}" alt="">Suruh ${U[jp.type].n} mengambil</button></div>` : ''}</div>`;
  } else if (e.k === 'mine')
    h = kini.mlm
      ? tambangM(e)
      : `<img src="${ICON.mine}" alt=""><div><h2>Tambang emas</h2><p>Sisa ${fmt(e.gold)} emas. ${tambangT(e)}</p></div>`;
  else h = `<img src="${ICON.oak}" alt=""><div><h2>Pohon</h2><p>Sisa ${left(e)} kayu</p></div>`;
  if (lihat && (us.length !== 1 || e !== lihat.u || e.bag[lihat.i] !== lihat.t)) lihat = null;
  if (lihat) h = lihatH(e, lihat.i);
  if (kini.place) {
    h = taruhH();
    if (touchy) cm = '';
  }
  if (force || h !== sig) put($('info'), (sig = h));
  const bg = (wd && e && packH(e, us)) || '';
  if (force || bg !== bsig) put($('bagb'), (bsig = bg) && '<h3>Item</h3>' + bg);
  $('bagb').hidden = !bg;
  $('core').hidden = !h;
  if (wd && us.length > 1) usBars(us);
  if (force || cm !== csig) {
    put($('cmd'), (csig = cm));
    $('cmd').hidden = !cm;
    if (tipA) showTip();
  }
  if ($('hb') && e) {
    const v = hpOf(e),
      M = maxHp(e);
    gaya($('hb'), 'width', (100 * v) / M + '%');
    gaya($('hb'), 'background', nanti.hpCol(v / M));
    tulis($('hn'), fmt(v) + ' / ' + fmt(M) + (wd ? '' : ' HP'));
  }
  const fk = $('fm') || $('fc');
  if (fk) {
    const L = e ? [e] : hurts(),
      o = { g: 0, w: 0 },
      n = cnt(u => u.task?.t === 'fix' && L.includes(u.task.b));
    for (const b of L) {
      const p = worth(b),
        q = ((b.dmg / maxHp(b)) * tune.repCost) / 100;
      o.g += p.g * q;
      o.w += p.w * q;
    }
    const l =
      [
        [o.g, 'emas'],
        [o.w, 'kayu']
      ]
        .map(([v, k]: any[]) => [Math.ceil(v), k])
        .filter(a => a[0])
        .map(a => a.join(' '))
        .join(', ') || 'gratis';
    fk.textContent =
      (fk.id === 'fm'
        ? n
          ? `${n} pekerja, sisa `
          : e
            ? ''
            : `${L.length} rusak, `
        : n
          ? `${n} pekerja memperbaiki, sisa biaya `
          : 'Rusak, biaya perbaikan ') + l;
  }
  if (!e)
    for (const u of $('cmd').querySelectorAll('[data-hp]')) {
      const b = kini.blds.find(o => o.id === u.dataset.hp);
      if (b) {
        const j = b.done && b.up == null,
          r = j ? hpOf(b) / maxHp(b) : b.done ? busy(b) || 0 : b.prog;
        gaya(u, 'width', 100 * r + '%');
        gaya(u, 'background', j ? nanti.hpCol(r) : 'var(--sun)');
      }
    }
  if ($('dl') && e?.k === 'item') tulis($('dl'), clock(Math.ceil(dropLeft(e))));
  if ($('qs') && e?.q?.length) tulis($('qs'), Math.max(0, Math.ceil(priceOf(e.q[0].type).time - e.q[0].t - 1e-6)) + ' detik lagi');
  const g = $('pg');
  if (g && e) gaya(g, 'width', 100 * (busy(e) || 0) + '%');
};
nanti.ui = ui;

let jn = 0;
const act = a => {
  const e = kini.sel[0],
    [k, v] = a.split(':');
  if (k === 'job') {
    const l = crewBy(v),
      u = l[jn++ % l.length];
    if (u) goTo((u.ship || u).x, (u.ship || u).z);
    return;
  }
  if (k === 'idle') {
    nextIdle();
    return;
  }
  if (k === 'one' || k === 'cls') {
    select(kini.sel.filter(u => (k === 'one' ? u.id === v : u.type === v)));
    return;
  }
  if (k === 'uph') {
    const b = kini.blds.find(o => o.id === v);
    if (b) guest() ? nanti.cmdOut('a', 'up', 0, [b]) : upLv(b);
    ui(true);
    return;
  }
  if (k === 'ambil') {
    if (e?.k === 'mine') ambilTambang(e);
    ui(true);
    return;
  }
  /* melihat item di tas dulu, supaya tidak jatuh karena salah tekan */
  if (k === 'bag' && e?.bag?.[+v] && !e.foe && !e.duel && !bound(e)) {
    lihat = { u: e, i: +v, t: e.bag[+v] };
    ui(true);
    return;
  }
  if (k === 'tas') {
    lihat = null;
    ui(true);
    return;
  }
  if (k === 'letak' && e?.k === 'unit' && !e.foe) {
    lihat = null;
    if (guest()) nanti.cmdOut('a', 'bag:' + v);
    else putItem(e, +v);
    ui(true);
    return;
  }
  if (k === 'item') {
    const o = dekatKita()[0];
    if (o) {
      select([o]);
      goTo(o.x, o.z);
    }
    return;
  }
  if (k === 'jemput' && e?.k === 'item') {
    const u = penjemput(e);
    if (u) {
      if (guest()) nanti.cmdOut('o', nanti.refOf(e), [e.x, e.z], [u]);
      else fetchItem([u], e);
      select([u]);
    }
    return;
  }
  if (k === 'fixall') {
    const l = hurts();
    if (l.length) {
      if (guest()) nanti.cmdOut('a', k, 0, [l[0]]);
      else mend();
      ui(true);
    }
    return;
  }
  if (k === 'go') {
    const b = kini.blds.find(o => o.id === v);
    if (b) goTo(...mid(b));
    return;
  }
  if (k === 'taruh') {
    if (kini.place) doPlace();
    ui(true);
    return;
  }
  if (k === 'putar') {
    nanti.putarTaruh();
    ui(true);
    return;
  }
  if (e?.foe || (e && bound(e) && k !== 'none')) return;
  if (k === 'rel') {
    if (e?.k === 'bld') kini.place?.me === e ? cancelPlace() : startPlace(e.type, e);
    ui(true);
    return;
  }
  if (kini.mlm && actM(k, v, e, a)) {
    ui(true);
    return;
  }
  if (guest() && k !== 'b' && k !== 'none') {
    if (e) nanti.cmdOut('a', a);
    return;
  }
  if (k === 'b') kini.place?.t === v ? cancelPlace() : startPlace(v);
  else if (k === 't') train(e, v);
  else if (k === 'q') {
    const q = e.q.splice(+v, 1)[0];
    if (q) {
      const p = priceOf(q.type);
      S.gold += p.g;
      S.wood += p.w;
    }
  } else if (k === 'stop')
    for (const u of kini.sel)
      if (u.k === 'unit') {
        idle(u);
        u.todo = [];
        u.lead = null;
        nanti.tandai([u], 1);
      }
  if (k === 'tn') {
    const l = ownFight(kini.sel),
      on = l.every(u => !u.tn);
    for (const u of l) {
      u.tn = on;
      if (on && u.task?.am) u.task.am = 0;
    }
  }
  if (k === 'f') followNo(+v);
  if (k === 'gold' || k === 'wood') setWork(k);
  if (k === 'all') follow(troops(e), e);
  if (k === 'none') kini.sel = [];
  if (k === 'bag') bagAct(e, +v);
  if (k === 'semua') ambilSemua(kini.sel.filter(u => u.k === 'unit' && u.type !== 'worker'));
  if (k === 'beri') {
    const [i, n] = v.split('x'),
      r = kini.units.find(u => u.id === 'u' + n);
    if (r) beri(e, +i, r);
  }
  if (k === 'cancelb') cancelBld(e);
  if (k === 'bongkar' && e.pg && e.done) bongkar(e);
  if (k === 'deret' && e.pg && e.done) bongkarDeret(e);
  if (k === 'gerbang' && e.type === 'wall') jadikanGerbang(e);
  if (k === 'up') upLv(e);
  if (k === 'back') sendBack(e);
  if (k === 'cancelu') cancelUp(e);
  if (k === 'r') research(e, v);
  if (k === 'k') equip(e, v);
  if (k === 'buy') buyItem(e, v);
  if (k === 'cancelr') cancelRes(e);
  if (k === 'out') for (const u of [...kini.sel]) if (u.k === 'unit' && U[u.type].hold) unload(u);
  if (k === 'fix') mend(e);
  ui(true);
};
nanti.act = act;

document.querySelector('footer').addEventListener('click', e => {
  const b = e.target.closest('[data-a]');
  if (b) act(b.dataset.a);
});
let ni = 0;
const nextIdle = () => {
  const l = crewBy('');
  if (!l.length) {
    toast('Semua pekerja sibuk.');
    return;
  }
  const u = l[ni++ % l.length];
  select([u]);
  goTo(u.x, u.z);
};
nanti.nextIdle = nextIdle;

/* memilih Balai Utama dan mengarahkan kamera ke sana. Ditekan lagi, pindah ke Balai berikutnya */
const hallGo = () => {
  const l = kini.blds.filter(b => b.type === 'hall' && !b.foe && !b.duel),
    b = l[(l.indexOf(kini.sel[0]) + 1) % l.length];
  if (b) {
    select([b]);
    goTo(...mid(b));
  }
};
nanti.hallGo = hallGo;

const pauseGame = () => {
  if (NET.role) toast('Permainan bersama teman tidak bisa dijeda.');
  else S.pause = !S.pause;
};
nanti.pauseGame = pauseGame;

/* detik jadi teks: clock untuk jam di pojok, lasts untuk kalimat */
const clock = t => {
    const h = Math.floor(t / 3600),
      m = Math.floor(t / 60) % 60,
      s = Math.floor(t % 60);
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
  },
  lasts = t => {
    const h = Math.floor(t / 3600),
      m = Math.floor(t / 60) % 60,
      s = Math.floor(t % 60);
    return (
      [
        [h, 'jam'],
        [m, 'menit'],
        [s, 'detik']
      ]
        .filter(a => a[0])
        .map(a => a.join(' '))
        .join(' ') || '0 detik'
    );
  };
nanti.lasts = lasts;

/* daftar kerajaan di kiri atas, sekutu berdampingan */
const drawSides: (() => void) & { h?: string; r?: string } = () => {
  if (!kini.mlm && $('clk').classList.contains('mode-m')) {
    $('clk').classList.remove('mlm', 'mode-m');
    $('u-cak').setAttribute('href', '#s-surya');
    $('cakram').style.setProperty('--p', '100');
  }
  if (kini.mlm) jamH(clock);
  else tulis($('v-time'), clock(S.out ? S.end || S.time : S.time));
  if ($('v-fase').textContent !== 'Bertahan' && !kini.mlm) $('v-fase').textContent = 'Bertahan';
  /* hitung mundur wave berikutnya, atau sisa monster yang sedang menyerang */ if (!kini.mlm) {
    const n = raiders(0).length,
      w = waveOf(0),
      t = S.out
        ? ''
        : n
          ? `Raid monster<b>${n} tersisa</b>`
          : !w
            ? 'Raid monster<b>selesai</b>'
            : S.rt || hallLv(0) >= w.lv
              ? `Raid<i> ${waveT(S.rv || 0)}</i><b>${clock(S.rt ? Math.max(0, Math.ceil(S.rt - S.time)) : RAID.every)}</b>`
              : `Raid monster<b>Balai level ${w.lv}</b>`;
    if (drawSides.r !== t) {
      $('v-raid').innerHTML = drawSides.r = t;
      $('v-raid').hidden = !t;
    }
    $('v-raid').classList.toggle('now', n > 0);
  }
  const l = kini.bots.length ? [0, ...kini.bots.map(b => b.foe)].sort((a, b) => (purse(a).team || 9) - (purse(b).team || 9)) : [],
    h = kini.mlm
      ? sekutuH(l)
      : l
          .map(f => {
            const P = purse(f);
            return `<li${P.out ? ' class="out"' : ''} style="--c:${TC[P.col][1]}"><i></i><b>${f ? P.name : NET.role ? P.name + ' (kamu)' : 'Kamu'}</b><span>${P.out ? 'kalah' : P.off ? 'terputus' : P.team ? 'Aliansi ' + P.team : ''}</span></li>`;
          })
          .join('');
  if (drawSides.h !== h) {
    $('sides').innerHTML = drawSides.h = h;
    $('dots').innerHTML = l.map(f => `<i${purse(f).out ? ' class="out"' : ''} style="--c:${TC[purse(f).col][1]}"></i>`).join('');
    $('d-side').hidden = !l.length;
  }
};
const sliders = () => {
  $('sliders').innerHTML = TUNE.map(
    ([k, n, a, b, s]) =>
      `<label for="s-${k}">${n}<output id="o-${k}">${tune[k].toLocaleString('id-ID')}</output><input type="range" id="s-${k}" min="${a}" max="${b}" step="${s}" value="${tune[k]}"></label>`
  ).join('');
};
$('sliders').addEventListener('input', e => {
  const k = e.target.id.slice(2);
  tune[k] = +e.target.value;
  $('o-' + k).textContent = tune[k].toLocaleString('id-ID');
  ui(true);
});

export { act, clock, hallGo, lasts, nextIdle, pauseGame, rkH, sliders, ui };
