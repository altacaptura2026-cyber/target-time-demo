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
h = h.replace(/<link rel="manifest"[^>]*>\s*/, '').replace(/<link rel="apple-touch-startup-image"[^>]*>\s*/g, '');
fs.writeFileSync(f, h);
console.log('www pronto:', fs.readdirSync(out).length, 'itens');
