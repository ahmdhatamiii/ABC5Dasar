/**
 * Build static site untuk Vercel dari GAS Project (single source of truth).
 * Membaca bank konten dari GAS Project/Code.gs dan menyuntikkannya ke
 * GAS Project/index.html, lalu menulis hasilnya ke dist/index.html.
 */
const fs = require('fs');
const path = require('path');

const root = __dirname;
const codeGsPath = path.join(root, 'GAS Project', 'Code.gs');
const indexHtmlPath = path.join(root, 'GAS Project', 'index.html');
const outDir = path.join(root, 'dist');
const outHtmlPath = path.join(outDir, 'index.html');

const codeGs = fs.readFileSync(codeGsPath, 'utf8');
const getBankKonten = new Function(codeGs + '\nreturn getBankKonten();');
const bankKonten = getBankKonten();

// Escape </script> agar aman di dalam tag <script type="application/json">
const safeJson = JSON.stringify(bankKonten).replace(/<\//g, '<\\/');

const html = fs.readFileSync(indexHtmlPath, 'utf8');
const placeholder = "<?!= typeof bankKonten !== 'undefined' ? bankKonten : '' ?>";

if (!html.includes(placeholder)) {
  throw new Error('Placeholder bankKonten tidak ditemukan di GAS Project/index.html');
}

const builtHtml = html.replace(placeholder, safeJson);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outHtmlPath, builtHtml, 'utf8');

console.log(
  'Build Vercel selesai -> dist/index.html | Kategori:',
  bankKonten.kategori.length,
  '| Impostor:',
  bankKonten.impostor.length,
  '| Tebak Gambar:',
  bankKonten.tebak.length
);
