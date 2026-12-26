/* Bayangan sudut (ambient occlusion) yang dipanggang ke warna titik model. Dihitung sekali saat model dibuat, jadi tidak menambah beban saat bermain dan tidak butuh tekstur. */

/* arah sinar uji, tersebar rata di permukaan bola */
const ARAH = Float32Array.from(
  [...Array(14)].flatMap((_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 14,
      r = Math.sqrt(1 - y * y),
      a = i * 2.39996;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  })
);
const PETAK = 20,
  JAUH = 6;

/* P = titik segitiga [x, y, z, ...]. Hasilnya satu angka per titik: 1 terbuka, makin kecil makin terhimpit bagian lain atau tanah. kuat = seberapa gelap yang paling terhimpit */
export const teduh = (P: ArrayLike<number>, kuat = 0.62) => {
  const n = P.length / 3,
    out = new Float32Array(n).fill(1),
    lo = [1e9, 1e9, 1e9],
    hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length; i++) {
    const k = i % 3;
    if (P[i] < lo[k]) lo[k] = P[i];
    if (P[i] > hi[k]) hi[k] = P[i];
  }
  const s = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / PETAK;
  if (!(s > 0)) return out;
  /* model yang berdiri di tanah ikut digelapkan oleh tanahnya. Bagian badan yang porosnya di tengah tidak */
  const tanah = lo[1] > -0.05 && lo[1] < 0.2 ? 0 : -1e9,
    [X, Y, Z] = [0, 1, 2].map(k => Math.floor((hi[k] - lo[k]) / s) + 1),
    isi = new Uint8Array(X * Y * Z),
    tandai = (x, y, z) => {
      isi[Math.floor((x - lo[0]) / s) + X * (Math.floor((y - lo[1]) / s) + Y * Math.floor((z - lo[2]) / s))] = 1;
    };
  for (let t = 0; t < P.length; t += 9) {
    const ax = P[t],
      ay = P[t + 1],
      az = P[t + 2],
      bx = P[t + 3],
      by = P[t + 4],
      bz = P[t + 5],
      cx = P[t + 6],
      cy = P[t + 7],
      cz = P[t + 8],
      m =
        Math.ceil(
          Math.max(Math.hypot(bx - ax, by - ay, bz - az), Math.hypot(cx - ax, cy - ay, cz - az), Math.hypot(cx - bx, cy - by, cz - bz)) / s
        ) + 1;
    for (let i = 0; i <= m; i++)
      for (let j = 0; j <= m - i; j++) {
        const u = i / m,
          v = j / m,
          w = 1 - u - v;
        tandai(ax * w + bx * u + cx * v, ay * w + by * u + cy * v, az * w + bz * u + cz * v);
      }
  }
  for (let t = 0; t < P.length; t += 9) {
    const ax = P[t],
      ay = P[t + 1],
      az = P[t + 2],
      bx = P[t + 3],
      by = P[t + 4],
      bz = P[t + 5],
      cx = P[t + 6],
      cy = P[t + 7],
      cz = P[t + 8];
    let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay),
      ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az),
      nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const L = Math.hypot(nx, ny, nz) || 1,
      mx = (ax + bx + cx) / 3,
      my = (ay + by + cy) / 3,
      mz = (az + bz + cz) / 3;
    nx /= L;
    ny /= L;
    nz /= L;
    for (let q = 0; q < 3; q++) {
      /* titik ujinya sedikit masuk ke tengah segitiga dan terangkat dari permukaannya, supaya tidak menabrak dirinya sendiri */
      const x = P[t + q * 3] * 0.9 + mx * 0.1 + nx * s * 1.7,
        y = P[t + q * 3 + 1] * 0.9 + my * 0.1 + ny * s * 1.7,
        z = P[t + q * 3 + 2] * 0.9 + mz * 0.1 + nz * s * 1.7;
      let kena = 0,
        semua = 0;
      for (let a = 0; a < ARAH.length; a += 3) {
        const dx = ARAH[a],
          dy = ARAH[a + 1],
          dz = ARAH[a + 2],
          d = dx * nx + dy * ny + dz * nz;
        if (d < 0.12) continue;
        semua += d;
        for (let k = 0; k <= JAUH; k++) {
          const px = x + dx * s * k,
            py = y + dy * s * k,
            pz = z + dz * s * k,
            i = Math.floor((px - lo[0]) / s),
            j = Math.floor((py - lo[1]) / s),
            l = Math.floor((pz - lo[2]) / s);
          if (py < tanah || (i >= 0 && j >= 0 && l >= 0 && i < X && j < Y && l < Z && isi[i + X * (j + Y * l)])) {
            kena += d * (1 - k / (JAUH + 1));
            break;
          }
        }
      }
      out[t / 3 + q] = 1 - (kuat * kena) / (semua || 1);
    }
  }
  return out;
};
