/* Pembantu kecil yang dipakai di mana-mana. */

const $: (id: string) => any = id => document.getElementById(id),
  fmt = n => Math.floor(n).toLocaleString('id-ID');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  touchy = matchMedia('(pointer:coarse)').matches;

/* menulis ke halaman hanya kalau isinya berubah. Chrome melewati tulisan yang sama dengan sendirinya, Firefox tidak: panelnya disusun ulang walau tidak ada yang berubah */
const tulis = (el, t) => {
    t = String(t);
    if (el.textContent !== t) el.textContent = t;
  },
  gaya = (el, k, v) => {
    const g = (el.gy ??= {});
    if (g[k] === v) return;
    g[k] = v;
    el.style.setProperty(k, v);
  };

export { $, calm, fmt, gaya, touchy, tulis };
