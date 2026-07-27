# Testes executados — pacote Git/Vercel

## Verificação estática

- Presença dos arquivos essenciais.
- `node --check` em 13 arquivos JavaScript.
- Referências do `index.html` e do painel.
- Presença da animação `icantLogoFlip` em 2,1 segundos.
- Regra final de `prefers-reduced-motion`.

## Testes automatizados

Comando: `npm run verify`

Resultado: 5 testes aprovados.

- Catálogo inicial sem produtos de demonstração.
- Identidade padrão ICANT preservada.
- Sanitização básica.
- Ausência de `localStorage` usado como banco.
- Fluxo real da API local: ativação, 2FA, sessão, cadastro de produto e leitura pelo catálogo público.

## Chromium real

- Desktop 1440 × 900: loja renderizada, catálogo vazio e sem erro de console.
- Mobile 390 × 844: navegação inferior visível e sem erro de console.
- Logo: transformação 3D mudou entre duas medições.
- Redução de movimento: `animation-name: none` e `transform: none`.
- Painel: formulário de ativação exibido; não ficou preso em “Carregando painel...”.

As capturas e os resultados JSON estão em `tests/evidence/` e `tests/browser-results.json`.

## Limitações não testadas

- Deploy remoto dentro da conta Vercel do proprietário.
- Persistência com um Blob real da conta do proprietário.
- Pagamentos e frete de transportadoras reais.
- Editor visual avançado estilo Canva.
- APK Android.
