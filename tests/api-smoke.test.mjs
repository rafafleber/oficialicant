import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { rm } from 'node:fs/promises';

process.env.ICANT_ADMIN_EMAIL='admin@icant.test';
process.env.ICANT_SETUP_TOKEN='token-de-teste-comprido';
process.env.ICANT_SESSION_SECRET='segredo-de-sessao-de-teste-com-tamanho-suficiente';
process.env.ICANT_ENCRYPTION_KEY=crypto.randomBytes(32).toString('base64');
process.env.NODE_ENV='test';
delete process.env.VERCEL;
delete process.env.BLOB_READ_WRITE_TOKEN;

const BASE32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Decode(value){let bits=0,acc=0,out=[];for(const char of value.replace(/[^A-Z2-7]/gi,'').toUpperCase()){acc=(acc<<5)|BASE32.indexOf(char);bits+=5;if(bits>=8){out.push((acc>>>(bits-8))&255);bits-=8;}}return Buffer.from(out);}
function totp(secret){const counter=Math.floor(Date.now()/30000);const buffer=Buffer.alloc(8);buffer.writeBigUInt64BE(BigInt(counter));const hash=crypto.createHmac('sha1',base32Decode(secret)).update(buffer).digest();const offset=hash.at(-1)&15;return String((hash.readUInt32BE(offset)&0x7fffffff)%1_000_000).padStart(6,'0');}
async function json(response){const data=await response.json();assert.equal(data.ok,true,data.error||'API falhou');return data;}

test('fluxo real: ativação, sessão, cadastro e catálogo público',async()=>{
  await rm('.local-data',{recursive:true,force:true});
  const [{default:admin},{default:store}]=await Promise.all([import('../api/admin.js'),import('../api/store.js')]);
  let response=await admin.fetch(new Request('http://local/api/admin?action=status'));
  let data=await json(response);assert.equal(data.activated,false);assert.equal(data.storageConfigured,true);

  response=await admin.fetch(new Request('http://local/api/admin?action=activate-start',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Admin ICANT',email:process.env.ICANT_ADMIN_EMAIL,code:process.env.ICANT_SETUP_TOKEN,password:'SenhaSegura123!'})}));
  data=await json(response);assert.ok(data.activationId);assert.ok(data.secret);

  response=await admin.fetch(new Request('http://local/api/admin?action=activate-finish',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({activationId:data.activationId,totp:totp(data.secret)})}));
  data=await json(response);const cookie=response.headers.get('set-cookie');assert.match(cookie,/icant_admin=/);

  response=await admin.fetch(new Request('http://local/api/admin?action=me',{headers:{cookie}}));
  data=await json(response);assert.equal(data.admin.email,process.env.ICANT_ADMIN_EMAIL);

  response=await admin.fetch(new Request('http://local/api/admin?action=save',{method:'POST',headers:{'content-type':'application/json',cookie},body:JSON.stringify({type:'products',item:{name:'Produto de teste automatizado',price:99.9,stock:2,status:'published',active:true,images:[]}})}));
  data=await json(response);assert.ok(data.item.id);const productId=data.item.id;

  response=await store.fetch(new Request('http://local/api/store'));
  data=await json(response);assert.equal(data.products.length,1);assert.equal(data.products[0].id,productId);assert.equal(data.products[0].price,99.9);

  await rm('.local-data',{recursive:true,force:true});
});
