BASE='https://targettime.altatour.online/app'
def page(pre, title, body, cta, url, foot):
    return f'''<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>{title}</title></head>
<body style="margin:0;padding:0;background:#000000" bgcolor="#000000">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">{pre}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#000000" style="background:#000000"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px">
<tr><td align="center" style="padding:0 0 28px"><img src="{BASE}/icon-192.png" width="64" height="64" alt="" style="display:block;border:0;border-radius:16px"></td></tr>
<tr><td align="center" style="font:italic 900 22px/1 Arial Black,Arial,Helvetica,sans-serif;letter-spacing:-.3px;color:#FFFFFF;padding:0 0 36px">TARGET <span style="color:#D4F542">TIME</span></td></tr>
<tr><td bgcolor="#161616" style="background:#161616;border-radius:24px;padding:36px 28px">
<h1 style="margin:0 0 12px;font:700 26px/1.2 -apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#FFFFFF;letter-spacing:-.4px">{title}</h1>
<p style="margin:0 0 28px;font:400 16px/1.55 -apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#A3A3A3">{body}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#D4F542" style="background:#D4F542;border-radius:16px">
<a href="{url}" style="display:block;padding:17px 24px;font:700 17px/1 -apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#000000;text-decoration:none">{cta}</a></td></tr></table>
<p style="margin:24px 0 0;font:400 13px/1.5 -apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#737373">Se o botão não abrir, copie este endereço no navegador:<br><a href="{url}" style="color:#D4F542;word-break:break-all;text-decoration:none">{url}</a></p>
</td></tr>
<tr><td align="center" style="padding:28px 12px 0;font:400 13px/1.55 -apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#5C5C5C">{foot}<br><br>Target Time · Cada segundo vale posição.</td></tr>
</table></td></tr></table></body></html>'''
T={
 'confirmar-cadastro':('Confirme seu e-mail para entrar no ranking.','Confirme seu e-mail','Falta só um toque para ativar sua conta e começar a disputar posição na sua cidade.','Confirmar e-mail','{{ .ConfirmationURL }}','Se você não criou uma conta no Target Time, ignore este e-mail.','Confirme seu e-mail no Target Time'),
 'redefinir-senha':('Crie uma nova senha para sua conta.','Redefinir senha','Recebemos um pedido para trocar a senha da conta {{ .Email }}. O link vale por 1 hora.','Criar nova senha','{{ .ConfirmationURL }}','Se não foi você, ignore este e-mail. Sua senha continua a mesma.','Redefinir sua senha do Target Time'),
 'link-de-acesso':('Seu link para entrar no Target Time.','Seu link de acesso','Toque no botão para entrar na sua conta. O link vale por 1 hora e só funciona uma vez.','Entrar no Target Time','{{ .ConfirmationURL }}','Se você não pediu este link, ignore este e-mail.','Seu link de acesso ao Target Time'),
 'trocar-email':('Confirme o novo e-mail da sua conta.','Confirme o novo e-mail','Você pediu para trocar o e-mail da conta de {{ .Email }} para {{ .NewEmail }}. Confirme para concluir.','Confirmar troca','{{ .ConfirmationURL }}','Se você não pediu essa troca, ignore este e-mail e sua conta fica como está.','Confirme o novo e-mail do Target Time'),
 'convite':('Você foi convidado para o Target Time.','Você foi convidado','Entre no Target Time, envie seus tempos validados pelo GPS e veja sua posição no ranking da cidade.','Aceitar convite','{{ .ConfirmationURL }}','Se você não esperava este convite, ignore este e-mail.','Convite para o Target Time'),
}
assuntos=[]
for k,(pre,ti,bo,cta,url,foot,subj) in T.items():
    open(f'{k}.html','w').write(page(pre,ti,bo,cta,url,foot)); assuntos.append(f'{k}: {subj}')
    open(f'/tmp/prev-{k}.html','w').write(page(pre,ti,bo.replace('{{ .Email }}','voce@email.com').replace('{{ .NewEmail }}','novo@email.com'),cta,'https://targettime.altatour.online/app/#exemplo',foot).replace(BASE,'http://localhost:8765'))
open('ASSUNTOS.txt','w').write('\n'.join(assuntos)+'\n')
print('ok')
