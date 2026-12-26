/* Pembantu kecil yang dipakai di mana-mana. */

const $: (id: string) => any = id => document.getElementById(id),
  fmt = n => Math.floor(n).toLocaleString('id-ID');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches,
  touchy = matchMedia('(pointer:coarse)').matches;

export { $, calm, fmt, touchy };
