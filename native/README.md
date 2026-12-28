# Target Time — pacote para as lojas

Projeto Capacitor que embala o app (`../app`) para a Play Store e a App Store.
Os arquivos do app vão dentro do pacote, então ele não depende do domínio do site para abrir.

- `build-www.js` copia `../app` para `www/` e embute o Supabase.
- `android/` é o projeto Android. A compilação roda no GitHub (aba Actions, "App Android").
- Chaves de assinatura ficam só nos segredos do GitHub, nunca no repositório.

Identificador do app nas lojas: `com.altaproducts.targettime` (não pode mudar depois de publicado).
