// Monta a pasta www com os arquivos do app (../app) para irem DENTRO do pacote das lojas.
// Assim o app não depende do domínio do site para abrir.
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, '..', 'app'), out = path.join(__dirname, 'www');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true, filter: p => !/(^|\/)(splash|sw\.js|manifest\.webmanifest|email-topo\.png)$/.test(p.replace(/\\/g, '/')) });
// Supabase vai junto no pacote, em vez de ser baixado da internet a cada abertura.
const sbFile = path.join(__dirname, 'node_modules', '@supabase', 'supabase-js', 'dist', 'umd', 'supabase.js');
fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });
fs.copyFileSync(sbFile, path.join(out, 'vendor', 'supabase.js'));
const f = path.join(out, 'index.html');
let h = fs.readFileSync(f, 'utf8');
const cdn = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
if (!h.includes(cdn)) throw new Error('script do Supabase não encontrado no index.html');
h = h.replace(cdn, 'vendor/supabase.js');
// Fontes dentro do pacote, para o app abrir com a cara certa mesmo com internet ruim.
const fonts = { archivo: ['600', '700', '800-italic', '900-italic'], 'big-shoulders-display': ['800', '900'], inter: ['400', '500', '600', '700'], 'jetbrains-mono': ['500', '700'] };
const fdir = path.join(out, 'fonts'); fs.mkdirSync(path.join(fdir, 'files'), { recursive: true });
let css = '';
for (const [fam, ws] of Object.entries(fonts)) for (const w of ws) {
  const base = path.join(__dirname, 'node_modules', '@fontsource', fam);
  const c = fs.readFileSync(path.join(base, 'latin-' + w + '.css'), 'utf8');
  for (const m of c.matchAll(/url\(\.\/files\/([^)]+)\)/g)) fs.copyFileSync(path.join(base, 'files', m[1]), path.join(fdir, 'files', m[1]));
  css += c + '\n';
}
fs.writeFileSync(path.join(fdir, 'fonts.css'), css);
const gf = /<link href="https:\/\/fonts\.googleapis\.com\/css2[^"]*"[^>]*>/;
if (!gf.test(h)) throw new Error('link das fontes não encontrado no index.html');
h = h.replace(gf, '<link href="fonts/fonts.css" rel="stylesheet">').replace(/<link rel="preconnect"[^>]*>\s*/g, '');
h = h.replace(/<link rel="manifest"[^>]*>\s*/, '').replace(/<link rel="apple-touch-startup-image"[^>]*>\s*/g, '');
fs.writeFileSync(f, h);
console.log('www pronto:', fs.readdirSync(out).length, 'itens');
