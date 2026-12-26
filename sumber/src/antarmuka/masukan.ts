/* Tetikus, sentuhan, dan papan tombol. */
import { kini, nanti } from '../inti/kini';
import { $ } from '../inti/dasar';
import { heroMax } from '../inti/kerajaan';
import { clamp } from '../peta/peta';
import { ZMAX, ZMIN, eye } from '../gambar/adegan';
import { mends } from '../main/unit';
import { highOf } from '../tempur/hp';
import { bound } from '../tempur/serangan';
import { rides } from '../main/kapal';
import { shipNo, followNo, pickHero } from '../main/ikut';
import { cancelPlace, doPlace, movePlace, order } from '../main/perintah';
import { ground, pan, pick, scr, select } from './kamera';

const K = new Set(),
  ov = $('ov');
nanti.K = K;
let drag = null,
  last = { t: 0, e: null };
const tch = new Map();
let pinch = 0,
  moved = false;
const pos: (e: any) => [number, number] = e => {
  const r = ov.getBoundingClientRect();
  return [e.clientX - r.left, e.clientY - r.top];
};
const tap = (x, y, add, touch) => {
  if (kini.tdk) {
    nanti.taruhTanda(ground(x, y));
    return;
  }
  if (kini.place) {
    movePlace(x, y);
    doPlace();
    return;
  }
  const e = pick(x, y, touch),
    now = performance.now(),
    dbl = now - last.t < 330 && e && last.e === e;
  last = { t: now, e };
  if (dbl && e.k === 'unit' && !e.foe && !bound(e)) {
    select(
      kini.units.filter(u => {
        if (u.type !== e.type || u.hid || u.foe || u.camp) return false;
        const [a, b] = scr(u.x, highOf(u), u.z);
        return a > 0 && b > 0 && a < kini.W && b < kini.H;
      })
    );
    return;
  }
  const us = kini.sel.some(o => o.k === 'unit' && !o.foe);
  if (
    touch &&
    us &&
    (e?.k !== 'unit' ||
      e.foe ||
      rides(
        e,
        kini.sel.filter(o => o.k === 'unit')
      ) ||
      mends(
        e,
        kini.sel.filter(o => o.k === 'unit')
      )) &&
    !(e?.k === 'bld' && e.done && !e.foe && !kini.sel.some(o => o.carry?.n || (e.dmg > 0 && o.type === 'worker')))
  ) {
    const p = ground(x, y);
    if (p) order(e, p);
    return;
  }
  /* menekan tanah kosong menutup panel yang terbuka */ if (!e && !kini.sel.length) nanti.tutupTab();
  select(e ? [e] : add ? kini.sel : [], add && e);
};
ov.addEventListener('contextmenu', e => e.preventDefault());
ov.addEventListener('pointerdown', e => {
  ov.focus({ preventScroll: true });
  try {
    ov.setPointerCapture(e.pointerId);
  } catch (_) {}
  const [x, y] = pos(e);
  kini.mx = x;
  kini.my = y;
  kini.hx = e.pointerType !== 'touch';
  if (!kini.hx) {
    tch.set(e.pointerId, [x, y]);
    if (tch.size === 1) moved = false;
    if (tch.size === 2) {
      const [a, b] = [...tch.values()];
      pinch = Math.hypot(a[0] - b[0], a[1] - b[1]);
      moved = true;
    }
    return;
  }
  if (e.button === 0) {
    drag = { b: 0, x, y };
    /* tembok bisa ditarik sekali jalan: tekan di titik awal, lepas di titik akhir */
    if (kini.place?.t === 'wall' && !kini.place.a) {
      movePlace(x, y);
      doPlace();
      drag.w = true;
    }
  } else if (e.button === 1) {
    drag = { b: 1, x, y };
    e.preventDefault();
  } else if (e.button === 2) {
    if (kini.place) {
      cancelPlace();
      nanti.ui(true);
      return;
    }
    const p = ground(x, y);
    if (p) order(pick(x, y), p);
  }
});
ov.addEventListener('pointermove', e => {
  const [x, y] = pos(e);
  if (e.pointerType === 'touch') {
    const o = tch.get(e.pointerId);
    if (!o) return;
    if (tch.size === 1) {
      if (moved || Math.hypot(x - o[0], y - o[1]) > 9) {
        moved = true;
        const k = (eye.d * 0.0013 * 900) / kini.H;
        pan(-(x - o[0]) * k, (y - o[1]) * k * 1.25);
        tch.set(e.pointerId, [x, y]);
      }
    } else {
      tch.set(e.pointerId, [x, y]);
      const [a, b] = [...tch.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      eye.td = clamp((eye.td * pinch) / d, ZMIN, ZMAX);
      pinch = d;
    }
    return;
  }
  if (drag?.b === 1) {
    const k = (eye.d * 0.0013 * 900) / kini.H;
    pan(-(x - kini.mx) * k, (y - kini.my) * k * 1.25);
  }
  kini.mx = x;
  kini.my = y;
  kini.hx = true;
  movePlace(x, y);
});
const up = e => {
  const [x, y] = pos(e);
  if (e.pointerType === 'touch') {
    const one = tch.size === 1;
    tch.delete(e.pointerId);
    if (one && !moved && e.type === 'pointerup') {
      kini.mx = x;
      kini.my = y;
      tap(x, y, false, true);
    }
    return;
  }
  if (drag?.b === 0 && e.type === 'pointerup' && !(drag.w && Math.hypot(x - drag.x, y - drag.y) < 12)) {
    if (!kini.place && Math.hypot(x - drag.x, y - drag.y) > 6) {
      const a = Math.min(x, drag.x),
        b = Math.max(x, drag.x),
        c = Math.min(y, drag.y),
        d = Math.max(y, drag.y),
        l = kini.units.filter(u => {
          if (u.hid || u.foe || bound(u)) return false;
          const [p, q] = scr(u.x, highOf(u), u.z);
          return p >= a && p <= b && q >= c && q <= d;
        });
      if (l.length || !e.shiftKey) select(l, e.shiftKey);
    } else tap(x, y, e.shiftKey, false);
  }
  drag = null;
};
ov.addEventListener('pointerup', up);
ov.addEventListener('pointercancel', up);
ov.addEventListener('pointerleave', () => {
  kini.hx = false;
});
ov.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    eye.td = clamp(eye.td * Math.exp(clamp(e.deltaY, -120, 120) * 0.0014), ZMIN, ZMAX);
  },
  { passive: false }
);
addEventListener('blur', () => K.clear());
addEventListener('keydown', e => {
  if (nanti.modal() || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase(),
    n = +(/^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1] || (/^[1-9]$/.test(k) ? k : 0));
  if (/^(w|a|s|d|q|e|arrow.*)$/.test(k)) {
    K.add(k);
    if (k[0] === 'a' && k.length > 1) e.preventDefault();
  } else if (e.repeat) return;
  else if (n) {
    if (n <= heroMax()) (e.shiftKey ? followNo : pickHero)(n - 1);
    else if (n === shipNo() && !e.shiftKey) pickHero(n - 1);
  } else if (k === 'escape') {
    if (kini.tdk) kini.tdk = '';
    else if (kini.place) cancelPlace();
    else if (!nanti.tutupTab()) kini.sel = [];
    nanti.ui(true);
  } else if (k === 'r' && nanti.putarTaruh()) nanti.ui(true);
  else if (nanti.KEYS.includes(k)) {
    const b = [...$('cmd').querySelectorAll('button')].find(b => b.querySelector('kbd')?.textContent.toLowerCase() === k);
    b ? b.click() : nanti.pintas(k);
  } else if (k === ' ' && !document.activeElement?.matches(':is(button, summary, select, input):focus-visible')) {
    /* tombol yang tadi diklik tidak ikut tertekan oleh Spasi */ e.preventDefault();
    ov.focus({ preventScroll: true });
    nanti.lipatPanel();
    nanti.ui(true);
  } else if (k === 'h') nanti.hallGo();
  else if (k === 'i') nanti.nextIdle();
  else if (k === 'm') nanti.monSheet();
  else if (k === 'k') nanti.charSheet();
  else if (k === 'n') nanti.bldSheet();
  else if (k === 'l') nanti.itemSheet();
  else if (k === 'o') nanti.setSheet();
  else if (k === 'p') nanti.pauseGame();
  else if (k === 'x') nanti.act('stop');
  else if (k === 'u') nanti.act('out');
});
addEventListener('keyup', e => K.delete(e.key.toLowerCase()));

export { K, drag, ov };
