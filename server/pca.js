// Principal component analysis, used to place every passage (and each
// visitor question) in the 3D map. Fitted once when the index is built;
// the saved mean and components project new vectors at query time.

function dot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }

export function fitPCA(vectors, k = 3) {
  const n = vectors.length, d = vectors[0].length;
  const mean = new Array(d).fill(0);
  for (const v of vectors) for (let j = 0; j < d; j++) mean[j] += v[j] / n;
  const X = vectors.map((v) => v.map((x, j) => x - mean[j]));

  // Eigenvectors of the small n x n Gram matrix, by power iteration with deflation.
  const G = X.map((a) => X.map((b) => dot(a, b)));
  const comps = [];
  for (let c = 0; c < Math.min(k, n - 1); c++) {
    let u = Array.from({ length: n }, (_, i) => Math.sin(i * 12.9898 + c * 78.233) + 0.01);
    let lambda = 0;
    for (let it = 0; it < 500; it++) {
      const w = G.map((row) => dot(row, u));
      lambda = Math.hypot(...w);
      if (!lambda) break;
      const next = w.map((x) => x / lambda);
      const delta = Math.hypot(...next.map((x, i) => x - u[i]));
      u = next;
      if (delta < 1e-10) break;
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) G[i][j] -= lambda * u[i] * u[j];
    const comp = new Array(d).fill(0);
    for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) comp[j] += X[i][j] * u[i];
    const norm = Math.hypot(...comp) || 1;
    comps.push(comp.map((x) => x / norm));
  }
  while (comps.length < k) comps.push(new Array(d).fill(0));

  // Scale each axis on its own so the passages fill a [-1, 1] cube rather
  // than a thin slab along the first component. The 95th-percentile distance
  // sets the scale, so one outlier cannot squash everything else together.
  const scale = comps.map((comp) => {
    const d = X.map((row) => Math.abs(dot(row, comp))).sort((a, b) => a - b);
    return 0.8 / (d[Math.min(d.length - 1, Math.floor(d.length * 0.95))] || 1e-9);
  });
  const round = (x) => Math.round(x * 1e5) / 1e5;
  return { mean: mean.map(round), comps: comps.map((c) => c.map(round)), scale };
}

export function project(vector, pca) {
  const centred = vector.map((x, j) => x - pca.mean[j]);
  return pca.comps.map((comp, k) => {
    const v = dot(centred, comp) * pca.scale[k];
    return Math.round(Math.max(-1.1, Math.min(1.1, v)) * 1000) / 1000;
  });
}
