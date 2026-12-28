/* Tekstur dan cara menempelkannya. Gambarnya ada di src/tekstur, dilukis oleh alat/lukis.mjs, dan boleh diganti gambar lain yang ukurannya sama.
   Nilai tengah (abu-abu 128) = netral: warna model dikali tekstur, lalu dikali dua. Jadi warna kerajaan tetap bekerja seperti biasa. */
import * as T from 'three';
import { HEMAT, R } from './render';

const FILE = import.meta.glob('../tekstur/*.webp', { eager: true, import: 'default', query: '?inline' }) as Record<string, string>;
/* urutan lapisan di dalam larik tekstur */
export const LAPIS_TANAH = ['rumput', 'lebat', 'tanah', 'pasir'];
export const LAPIS = [
  'polos',
  'kayu',
  'papan',
  'batu',
  'plester',
  'jerami',
  'genteng',
  'kulit',
  'jarum',
  'daun',
  'kain',
  'logam',
  'batuan'
];
/* browser lama tanpa WebGL2 tetap bisa main, hanya tanpa tekstur */
export const ADA = R.capabilities.isWebGL2;

const muat = async (nama: string[], n: number) => {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const g = c.getContext('2d', { willReadFrequently: true }),
    data = new Uint8Array(n * n * 4 * nama.length);
  /* dibalik supaya bagian atas gambar menjadi bagian atas dinding */
  g.setTransform(1, 0, 0, -1, 0, n);
  const l = await Promise.all(
    nama.map(async k => {
      const im = new Image();
      im.src = FILE[`../tekstur/${k}.webp`];
      await im.decode();
      return im;
    })
  );
  l.forEach((im, i) => {
    g.drawImage(im, 0, 0, n, n);
    data.set(g.getImageData(0, 0, n, n).data, n * n * 4 * i);
  });
  const t = new T.DataTexture2DArray(data, n, n, nama.length);
  t.format = T.RGBAFormat;
  t.type = T.UnsignedByteType;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = Math.min(HEMAT ? 1 : 4, R.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  return t;
};
const [tkTanah, tkBahan, tkAir] = ADA
  ? await Promise.all([muat(LAPIS_TANAH, 512), muat(LAPIS, 256), muat(['buih', 'riak'], 256)])
  : [null, null, null];
export { tkAir };

/* bertekstur = material biasa yang juga membaca atribut bahan (letak di tekstur, nomor lapisan) */
export const bertekstur = (m: any) => {
  if (!ADA) return m;
  m.onBeforeCompile = s => {
    s.uniforms.tkBahan = { value: tkBahan };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 bahan;\nvarying vec2 vBahan;\nflat varying float vLapis;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBahan = bahan.xy;\nvLapis = bahan.z;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nprecision mediump sampler2DArray;\nuniform sampler2DArray tkBahan;\nvarying vec2 vBahan;\nflat varying float vLapis;'
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb *= texture( tkBahan, vec3( vBahan, vLapis ) ).rgb * 2.0;'
      );
  };
  return m;
};
/* tanah untuk kualitas paling ringan: satu tekstur saja, warnanya dicampur langsung dari bobotnya */
export const materialTanahHemat = (warna: { rumput; lebat; tanah; pasir }) => {
  const m: any = new T.MeshLambertMaterial({ vertexColors: true });
  if (!ADA) return m;
  m.onBeforeCompile = s => {
    s.uniforms.tkTanah = { value: tkTanah };
    for (const k in warna) s.uniforms['w_' + k] = { value: warna[k] };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec3 bobot;\nvarying vec3 vWarna;\nvarying vec2 vTanah;\nuniform vec3 w_rumput, w_lebat, w_tanah, w_pasir;'
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
vTanah = position.xz * 0.125;
vWarna = mix( w_rumput, w_lebat, smoothstep( 0.36, 0.64, bobot.x ) );
vWarna = mix( vWarna, w_tanah, smoothstep( 0.35, 0.65, bobot.y ) );
vWarna = mix( vWarna, w_pasir, smoothstep( 0.35, 0.65, bobot.z ) );
vWarna *= mix( vec3( 0.7, 0.68, 0.7 ), vec3( 1.0 ), smoothstep( -0.36, -0.1, position.y ) ) * 2.0;`
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nprecision mediump sampler2DArray;\nuniform sampler2DArray tkTanah;\nvarying vec3 vWarna;\nvarying vec2 vTanah;'
      )
      .replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb *= texture( tkTanah, vec3( vTanah, 0.0 ) ).rgb * vWarna;'
      );
  };
  return m;
};
/* material tanah: rumput, rumput lebat, tanah, dan pasir dicampur menurut bobot tiap titik. Tepinya mengikuti helai rumput dan kerikil di teksturnya, jadi tidak lurus */
export const materialTanah = (warna: { rumput; lebat; tanah; pasir }) => {
  const m: any = new T.MeshLambertMaterial({ vertexColors: true });
  if (!ADA) return m;
  m.onBeforeCompile = s => {
    s.uniforms.tkTanah = { value: tkTanah };
    for (const k in warna) s.uniforms['w_' + k] = { value: warna[k] };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 bobot;\nvarying vec3 vBobot;\nvarying vec3 vTanah;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBobot = bobot;\nvTanah = vec3( position.xz * 0.125, position.y );');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
precision mediump sampler2DArray;
uniform sampler2DArray tkTanah;
uniform vec3 w_rumput, w_lebat, w_tanah, w_pasir;
varying vec3 vBobot;
varying vec3 vTanah;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{
  vec2 p = vTanah.xy;
  vec3 a = texture( tkTanah, vec3( p, 0.0 ) ).rgb;
  vec3 b = texture( tkTanah, vec3( p * 0.83 + 0.31, 1.0 ) ).rgb;
  vec3 c = texture( tkTanah, vec3( p * 1.1, 2.0 ) ).rgb;
  vec3 d = texture( tkTanah, vec3( p, 3.0 ) ).rgb;
  float lebat = smoothstep( 0.36, 0.64, vBobot.x + ( b.g - 0.5 ) * 0.9 );
  vec3 w = mix( a * w_rumput, b * w_lebat, lebat );
  w = mix( w, c * w_tanah, smoothstep( 0.4, 0.62, vBobot.y + ( c.g - 0.5 ) * 0.35 - ( a.g - 0.5 ) * 0.9 ) );
  w = mix( w, d * w_pasir, smoothstep( 0.35, 0.65, vBobot.z - ( a.g - 0.5 ) * 0.7 ) );
  /* pasir yang baru tersapu ombak lebih gelap */
  w *= mix( vec3( 0.7, 0.68, 0.7 ), vec3( 1.0 ), smoothstep( -0.36, -0.1, vTanah.z + ( d.g - 0.5 ) * 0.3 ) );
  diffuseColor.rgb *= w * 2.0;
}`
      );
  };
  return m;
};
