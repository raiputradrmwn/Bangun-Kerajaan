/* Semua warna dunia dan cara cahayanya diolah. Mau mengubah suasana, cukup dari sini. */
import * as T from 'three';

/* Rumput hijau hangat, pohon lebih gelap dan kebiruan. Dengan begitu warna kerajaan (merah muda, kuning, toska) tetap paling menonjol. */
export const TANAH = {
  rumput: '#8ba651',
  lebat: '#6f9246',
  jalan: '#b18b5c',
  pasir: '#e2cb98',
  hangus: '#a08e74',
  /* pengali warna tanah di bawah pohon */ teduhan: '#a9b89f'
};
export const POHON = {
  cemara: ['#2c5c49', '#357056', '#458264'],
  rindang: ['#4d8240', '#5f964a', '#3f7238'],
  batang: ['#6b4d38', '#74553d']
};
/* dangkal, air, dalam = warna laut dari tepi ke tengah. dasar = lantai laut di luar pulau */
export const LAUT = { langit: '#a9d8dc', dangkal: '#8fdccb', air: '#3ba9b0', dalam: '#1f7589', dasar: '#1f7589', buih: '#eefbff' };
/* warna yang sama untuk peta mini */
export const PETA = {
  air: '#2f96a0',
  pasir: '#ecdcae',
  jalan: '#c09a68',
  rumput: '#8aa452',
  hangus: '#87835f',
  cemara: '#2d6049',
  rindang: '#4c7d3e'
};
/* matahari agak jingga, cahaya langit kebiruan: bagian yang terkena sinar hangat, bayangannya dingin */
export const CAHAYA = { matahari: '#ffdcae', kuat: 1.04, langit: '#bcd3ff', pantul: '#a39a7c', langitKuat: 0.62 };

/* Pengolahan akhir, dihitung langsung di tiap material, jadi tidak ada gambar layar penuh tambahan:
 1. yang terlalu terang melandai ke putih, bukan terpotong
 2. bagian gelap digeser ke biru, bagian terang ke kuning
 3. warnanya sedikit dikuatkan */
T.ShaderChunk.tonemapping_pars_fragment = T.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure;
  vec3 x = max( color - 0.55, 0.0 );
  color = min( color, vec3( 0.55 ) ) + x / ( 1.0 + x / 0.45 );
  float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
  color *= mix( vec3( 0.92, 0.98, 1.12 ), vec3( 1.0 ), smoothstep( 0.0, 0.3, l ) );
  color *= mix( vec3( 1.0 ), vec3( 1.02, 1.0, 0.96 ), smoothstep( 0.3, 0.8, l ) );
  return clamp( mix( vec3( l ), color, 1.05 ), 0.0, 1.0 );
}`
);
export const TERANG = 1.06;
