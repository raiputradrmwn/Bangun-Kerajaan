/* Pesan singkat di layar dan angka yang melayang. */
import { kini, nanti } from '../inti/kini';
import { $ } from '../inti/dasar';
import { NET, purse } from '../inti/kerajaan';
import { eye } from '../gambar/adegan';
import { cue } from '../suara/bunyi';

let tt = 0;
const toast = (m, s = 2.8) => {
  /* selama perintah teman dijalankan (proxy), pihak 0 adalah teman itu dan pihak proxy adalah pemain di layar ini */ const to = NET.proxy
    ? kini.voice === NET.proxy
      ? 0
      : kini.voice || NET.proxy
    : kini.voice;
  if (to) {
    nanti.netSay(to, m, s);
    return;
  }
  if (kini.hush || kini.demo) return;
  cue(m);
  $('toast').textContent = m;
  $('toast').classList.add('on');
  clearTimeout(tt);
  tt = setTimeout(() => $('toast').classList.remove('on'), s * 1000);
};
nanti.toast = toast;

const nope = k => {
  if (kini.hush || kini.voice || NET.proxy) return;
  const e = $('r-' + k);
  e.classList.add('no');
  setTimeout(() => e.classList.remove('no'), 500);
};
const pay = (o, f?) => {
  const P = purse(f);
  if (P.gold < o.g) {
    toast('Emas kurang. Tambah pekerja di tambang.');
    nope('gold');
    return false;
  }
  if (P.wood < o.w) {
    toast('Kayu kurang. Suruh pekerja menebang pohon.');
    nope('wood');
    return false;
  }
  if (o.c && !(P.coal >= o.c)) {
    toast('Batu bara kurang. Bangun Pos Tambang di tambang hitam.');
    nope('coal');
    return false;
  }
  P.gold -= o.g || 0;
  P.wood -= o.w || 0;
  if (o.c) P.coal -= o.c;
  return true;
};
const floats = [],
  terlihat = (x, z) => Math.abs(x - eye.x) < nanti.SEEN && Math.abs(z - eye.z) < nanti.SEEN,
  say = (x, y, z?, t?, c?) => {
    if (terlihat(x, z)) floats.push({ x, y, z, t, c, l: 1 });
  };

export { floats, nope, pay, say, terlihat, toast };
