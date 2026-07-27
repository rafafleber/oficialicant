# ICANT — base Git/Vercel estabilizada

Esta versão preserva a identidade e a logo com rotação 3D da base enviada e recupera os arquivos críticos ausentes: `index.html`, `assets/js/store.js`, `assets/js/admin.js` e `assets/js/static-admin-store.js`.

## O que funciona nesta versão

- Loja pública responsiva com catálogo vazio seguro.
- Logo ICANT girando em 3D e respeitando `prefers-reduced-motion`.
- Produtos, busca, filtros, carrinho em memória e criação de pedido pela API.
- Painel com ativação segura, login, 2FA, dashboard, CRUD básico, configurações, editor visual básico, mídias, auditoria e backup.
- APIs existentes preservadas.
- Sem produtos de demonstração.
- Sem `localStorage` fingindo ser banco.

## Limite importante

Vercel Functions não oferece disco persistente. Para salvar produtos, configurações, pedidos e usuários no Vercel é necessário conectar um armazenamento persistente. O projeto inclui Vercel Blob como **adaptador opcional**, não como parte inseparável da arquitetura. Sem armazenamento, a loja abre vazia e o painel explica que não pode salvar.

## Publicar no GitHub e Vercel

1. Extraia o ZIP e envie todo o conteúdo para a raiz do repositório.
2. Na Vercel, importe o repositório.
3. Configure as variáveis de `.env.example` em Project Settings → Environment Variables.
4. Para usar o adaptador incluído, conecte um Blob privado e disponibilize `BLOB_READ_WRITE_TOKEN`.
5. Faça o deploy.
6. Abra `/admin/` e conclua a ativação usando `ICANT_ADMIN_EMAIL` e `ICANT_SETUP_TOKEN`.

Nunca salve os valores reais dessas variáveis no Git.

## Verificação local

```bash
npm install
npm run verify
npx vercel dev
```

Acesse `http://localhost:3000` e `http://localhost:3000/admin/`.

## Escopo real

Este ZIP é uma base executável e publicável, não a implementação integral das 85 seções do prompt mestre. Editor estilo Canva completo, PostgreSQL, Docker, APK, pagamentos reais, frete por transportadora, processamento avançado de mídia e demais fases continuam pendentes.
