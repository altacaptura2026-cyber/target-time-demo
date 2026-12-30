"""Gera demo/index.html a partir do app real (app/index.html) com dados fictícios.
Rode de novo sempre que o app mudar:  python3 demo/build.py"""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
s = (root / 'app' / 'index.html').read_text()
def rep(a, b):
    global s
    assert s.count(a) == 1, a[:60]
    s = s.replace(a, b)
rep('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/app/">\n<meta name="robots" content="noindex">')
rep('<link rel="manifest" href="manifest.webmanifest">\n', '')
rep('if (/*LANGGATE*/true &&', 'if (/*LANGGATE*/false &&')  # a demonstração não pergunta o idioma
rep('<title>Target Time</title>', '<title>Target Time · Demonstração</title>')
rep('<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>', '<script src="/demo/demo-data.js"></script>')
rep("if (!NATIVE && 'serviceWorker' in navigator) navigator.serviceWorker.register('/app/sw.js', { scope: '/app/' }).then(r => { swReg = r; }).catch(() => {});", '')
rep("const pushOk = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;", 'const pushOk = () => false;')
rep('<div class="toast" id="toast" role="status"></div>', '<div class="toast" id="toast" role="status"></div>\n<a class="demo-chip" href="/app/">Demonstração · dados fictícios <b>Criar conta</b></a>')
css = '.scr{padding-top:calc(max(env(safe-area-inset-top),44px) + 34px)!important}.scr>.hdr{top:calc(-1 * (max(env(safe-area-inset-top),44px) + 34px));margin-top:calc(-1 * (max(env(safe-area-inset-top),44px) + 34px));padding-top:calc(max(env(safe-area-inset-top),44px) + 40px)}.lngsw{top:calc(max(env(safe-area-inset-top),44px) + 44px)!important}.demo-chip{position:absolute;left:50%;transform:translateX(-50%);top:max(env(safe-area-inset-top),8px);z-index:40;display:flex;gap:8px;align-items:center;white-space:nowrap;padding:6px 6px 6px 14px;border-radius:999px;background:rgba(22,22,22,.7);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);font:600 12px Inter,sans-serif;color:#A3A3A3;text-decoration:none}.demo-chip b{background:#D4F542;color:#000;border-radius:999px;padding:4px 10px;font-weight:700}\n'
i = s.rfind('</style>'); s = s[:i] + css + s[i:]
(root / 'demo' / 'index.html').write_text(s)
print('demo/index.html gerado', len(s))
