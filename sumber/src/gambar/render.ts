/* Penggambar WebGL. */
import * as T from 'three';
import { $ } from '../inti/dasar';
import { TERANG } from './warna';

/* pilihan kualitas dan tingkat otomatis terakhir di perangkat ini (lihat mutu.ts). Tepi halus tidak bisa diubah setelah menyala, jadi di perangkat yang lemah dimatikan sejak awal */
const ingat = k => {
  try {
    return JSON.parse(localStorage.getItem('bk-' + k) as string);
  } catch (e) {
    return null;
  }
};
const TINGKAT = ingat('gfx') === 2 ? 2 : ingat('gfx') === 1 ? 0 : Date.now() - ingat('gft')?.t < 864e5 ? +ingat('gft').l || 0 : 0,
  HEMAT = TINGKAT > 1;
let R;
try {
  R = new T.WebGLRenderer({
    canvas: $('gl'),
    antialias: !HEMAT,
    alpha: true,
    /* laptop dengan dua kartu grafis memakai yang kuat */ powerPreference: 'high-performance'
  });
} catch (e) {
  $('boot').textContent = 'Browser ini belum mengaktifkan WebGL, jadi game 3D tidak bisa jalan di sini.';
  throw e;
}
/* memeriksa pesan kesalahan shader memperlambat saat mulai, jadi hanya dilakukan saat pengembangan */
R.debug.checkShaderErrors = import.meta.env.DEV;
R.outputEncoding = T.sRGBEncoding;
/* rumusnya ada di warna.ts */
R.toneMapping = (T as any).CustomToneMapping;
R.toneMappingExposure = TERANG;
R.shadowMap.enabled = true;
R.shadowMap.type = T.PCFSoftShadowMap;

/* nama kartu grafisnya. LUNAK = browser menggambar tanpa kartu grafis, jadi pasti patah-patah di laptop apa pun */
const KARTU = (() => {
  try {
    const g = R.getContext(),
      e = g.getExtension('WEBGL_debug_renderer_info'),
      n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    return (/^ANGLE \([^,]*, *(.*?)(?: Direct3D| \(0x|, |\)$)/.exec(n)?.[1] || n).replace(/\((R|TM)\)/gi, '').slice(0, 44);
  } catch (e) {
    return '?';
  }
})();
const LUNAK = /swiftshader|basic render|llvmpipe|software/i.test(KARTU);

export { HEMAT, KARTU, LUNAK, R };
