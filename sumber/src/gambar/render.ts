/* Penggambar WebGL. */
import * as T from 'three';
import { $ } from '../inti/dasar';
import { TERANG } from './warna';

let R;
try {
  R = new T.WebGLRenderer({
    canvas: $('gl'),
    antialias: true,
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

export { R };
