import { defineConfig, type Plugin } from 'vite';

/* Menyatukan semua JS dan CSS ke dalam index.html, supaya game tetap satu file yang bisa dibuka langsung. */
const satuFile = (): Plugin => ({
  name: 'satu-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const html = bundle['index.html'];
    if (!html || html.type !== 'asset') throw new Error('index.html tidak ada di hasil bangun');
    let isi = String(html.source);
    for (const [nama, f] of Object.entries(bundle)) {
      if (f.type === 'chunk') {
        /* </script> di dalam kode akan menutup tag-nya terlalu cepat */
        const kode = f.code.replace(/<\/script/gi, '<\\/script');
        isi = isi.replace(/<script type="module"[^>]*><\/script>\s*/, '').replace('</body>', () => `<script type="module">${kode}</script>\n</body>`);
        delete bundle[nama];
      } else if (nama.endsWith('.css')) {
        const css = String(f.source);
        isi = isi.replace(/<link rel="stylesheet"[^>]*href="[^"]*assets[^"]*"[^>]*>/, () => `<style>${css}</style>`);
        delete bundle[nama];
      }
    }
    html.source = isi;
  }
});

export default defineConfig({
  base: './',
  plugins: [satuFile()],
  /* hasilnya ditaruh di luar folder sumber: ../index.html adalah file yang dibuka dan diunggah */
  build: { outDir: process.env.BK_OUT || '..', emptyOutDir: false, target: 'es2022', modulePreload: false, assetsInlineLimit: 1e8, chunkSizeWarningLimit: 2000 },
  server: { host: '127.0.0.1', port: 5199 }
});
