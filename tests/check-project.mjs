import { access, readFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const root=process.cwd();
const required=['index.html','admin/index.html','assets/js/store.js','assets/js/admin.js','assets/js/static-admin-store.js','assets/css/site.css','assets/css/admin.css','assets/img/icant-logo.png','api/store.js','api/admin.js','api/orders.js','vercel.json','.env.example'];
for(const file of required) await access(path.join(root,file));
const js=['assets/js/store.js','assets/js/admin.js','assets/js/static-admin-store.js','api/store.js','api/admin.js','api/orders.js','api/media.js','api/support.js','api/health.js','api/image.js','api/_lib/core.js','api/_lib/storage.js','api/_lib/context.js'];
for(const file of js) execFileSync(process.execPath,['--check',path.join(root,file)],{stdio:'inherit'});
const index=await readFile(path.join(root,'index.html'),'utf8');
if(!index.includes('/assets/js/store.js'))throw new Error('index.html não carrega store.js');
const admin=await readFile(path.join(root,'admin/index.html'),'utf8');
for(const ref of ['/assets/js/static-admin-store.js','/assets/js/admin.js'])if(!admin.includes(ref))throw new Error(`Painel não carrega ${ref}`);
const css=await readFile(path.join(root,'assets/css/site.css'),'utf8');
if(!css.includes('@keyframes icantLogoFlip')||!css.includes('2.1s linear infinite'))throw new Error('Animação 3D da logo ausente');
if(!css.includes('@media (prefers-reduced-motion: reduce)'))throw new Error('Acessibilidade reduced-motion ausente');
console.log(`OK: ${required.length} arquivos essenciais e ${js.length} arquivos JavaScript verificados.`);
