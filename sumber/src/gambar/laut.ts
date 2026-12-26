/* Laut dan danau: warnanya mengikuti kedalaman, dan ombak berbuih bergerak ke pantai.
   Lembar airnya memakai titik yang sama dengan lembar tanah, jadi garis pantainya selalu pas. */
import * as T from 'three';
import { LAUT } from './warna';
import { col } from './model';
import { tkAir } from './tekstur';
import { CH } from './potongan';

/* tinggi permukaan air saat tenang */
const TINGGI = -0.42,
  waktu = { value: 0 },
  naik = { value: 0 };

const air: any = new T.MeshLambertMaterial({ color: tkAir ? '#ffffff' : col(LAUT.air), transparent: true, opacity: tkAir ? 1 : 0.8 });
if (tkAir)
  air.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tkAir: { value: tkAir }, uT: waktu, uNaik: naik });
    for (const k of ['dangkal', 'air', 'dalam', 'buih']) s.uniforms['a_' + k] = { value: col(LAUT[k]) };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float dasar;\nuniform float uNaik;\nvarying float vDalam;\nvarying vec2 vAir;'
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntransformed.y += uNaik;\nvDalam = transformed.y - dasar;\nvAir = position.xz;'
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
precision mediump sampler2DArray;
uniform sampler2DArray tkAir;
uniform float uT;
uniform vec3 a_dangkal, a_air, a_dalam, a_buih;
varying float vDalam;
varying vec2 vAir;`
      )
      .replace(
        '#include <color_fragment>',
        `{
  float d = max( vDalam, 0.0 );
  float r1 = texture( tkAir, vec3( vAir * 0.052 + vec2( 0.006, 0.004 ) * uT, 1.0 ) ).r;
  float r2 = texture( tkAir, vec3( vAir.yx * 0.083 + vec2( -0.007, 0.005 ) * uT, 1.0 ) ).r;
  float jaring = texture( tkAir, vec3( vAir * 0.16 + ( r1 - 0.5 ) * 0.12, 0.0 ) ).r;
  vec3 w = mix( a_dangkal, a_air, smoothstep( 0.05, 0.85, d ) );
  w = mix( w, a_dalam, smoothstep( 0.8, 2.1, d ) );
  float riak = r1 + r2 - 1.0;
  w *= 1.0 + riak * 0.42;
  /* kilau tipis di puncak riak */
  w += a_buih * smoothstep( 0.05, 0.4, riak ) * smoothstep( 0.35, 0.9, jaring ) * 0.16;
  /* ombak: garis depannya tegas, belakangnya terurai menjadi jaring buih */
  float f = fract( d * 1.35 + uT * 0.13 + ( r1 - 0.5 ) * 0.9 );
  float ombak = smoothstep( 0.0, 0.05, f ) * ( 1.0 - smoothstep( 0.05, 0.55, f ) );
  float dekat = 1.0 - smoothstep( 0.35, 1.05, d );
  float buih = smoothstep( 0.3, 0.75, ombak * ( 0.45 + jaring * 0.9 ) ) * dekat;
  /* buih tipis yang selalu ada di bibir pantai */
  buih = max( buih, 1.0 - smoothstep( 0.02, 0.07 + jaring * 0.13, d ) );
  diffuseColor.rgb = mix( w, a_buih, buih * 0.92 );
  diffuseColor.a = max( mix( 0.4, 0.95, smoothstep( 0.0, 1.2, d ) ), buih * 0.95 );
}`
      );
  };

const lembar = (G, g) => {
  const o = new T.Mesh(g, air);
  o.receiveShadow = true;
  /* digambar sebelum benda tembus pandang lain */ o.renderOrder = -1;
  G.add(o);
};
/* P = titik-titik lembar tanah, W titik tiap baris, sudutnya di A */
export const buatLaut = (G, P: Float32Array, W: number, A: number) => {
  const M = W - 1;
  for (let J = 0; J < M; J += CH)
    for (let I = 0; I < M; I += CH) {
      const nomor = new Map<number, number>(),
        x = [],
        p = [],
        q = [],
        titik = n => {
          let k = nomor.get(n);
          if (k === undefined) {
            nomor.set(n, (k = nomor.size));
            const i = n % W,
              j = (n - i) / W;
            /* titik di tepi lembar diluruskan supaya bertemu rapat dengan laut luar */
            p.push(i % M ? P[n * 3] : A + i, TINGGI, j % M ? P[n * 3 + 2] : A + j);
            q.push(P[n * 3 + 1]);
          }
          return k;
        };
      for (let j = J; j < Math.min(M, J + CH); j++)
        for (let i = I; i < Math.min(M, I + CH); i++) {
          const n = j * W + i;
          if (Math.min(P[n * 3 + 1], P[n * 3 + 4], P[(n + W) * 3 + 1], P[(n + W) * 3 + 4]) > TINGGI + 0.08) continue;
          /* arah potongan segitiganya sama dengan lembar tanah (lihat panggung.ts) */
          const l = (i - I + j - J) & 1 ? [n, n + W, n + 1, n + 1, n + W, n + W + 1] : [n, n + W, n + W + 1, n, n + W + 1, n + 1];
          for (const e of l) x.push(titik(e));
        }
      if (!x.length) continue;
      const g = new T.BufferGeometry();
      g.setIndex(x);
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute(
        'normal',
        new T.Float32BufferAttribute(
          p.map((_, i) => (i % 3 === 1 ? 1 : 0)),
          3
        )
      );
      g.setAttribute('dasar', new T.Float32BufferAttribute(q, 1));
      lembar(G, g);
    }
  /* laut luar: bingkai lebar di sekeliling lembar tanah */
  const a = A - 170,
    b = A + M + 170,
    c = A + M,
    t = [a, a, b, a, b, b, a, b, A, A, c, A, c, c, A, c],
    g = new T.BufferGeometry();
  g.setIndex([0, 1, 2, 3].flatMap(i => [i, i + 4, ((i + 1) % 4) + 4, i, ((i + 1) % 4) + 4, (i + 1) % 4]));
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [...Array(8)].flatMap((_, i) => [t[i * 2], TINGGI, t[i * 2 + 1]]),
      3
    )
  );
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      [...Array(8)].flatMap(() => [0, 1, 0]),
      3
    )
  );
  g.setAttribute('dasar', new T.Float32BufferAttribute(Array(8).fill(-2.6), 1));
  lembar(G, g);
};
/* t = jam dalam detik */
export const gerakLaut = t => {
  waktu.value = t % 4000;
  naik.value = Math.sin(t * 0.9) * 0.05;
};
