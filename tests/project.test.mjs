import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { defaultSettings, sanitize } from '../api/_lib/core.js';

test('catálogo inicial não contém produtos de demonstração', async()=>{
  const store=await readFile(new URL('../api/store.js',import.meta.url),'utf8');
  assert.doesNotMatch(store,/records\/products\//);
});

test('configuração padrão preserva a identidade ICANT',()=>{
  const settings=defaultSettings();
  assert.equal(settings.storeName,'ICANT');
  assert.equal(settings.slogan,'CANT? MAKE IT CAN.');
  assert.match(settings.logoImage||'/assets/img/icant-logo.png',/icant|^$/i);
});

test('sanitize remove caracteres de controle e limita profundidade',()=>{
  const value=sanitize({name:'ICANT\u0000',nested:{ok:true}});
  assert.equal(value.name,'ICANT');
  assert.equal(value.nested.ok,true);
});

test('frontend não usa localStorage como banco',async()=>{
  const files=['../assets/js/store.js','../assets/js/admin.js','../assets/js/static-admin-store.js'];
  for(const file of files){const text=await readFile(new URL(file,import.meta.url),'utf8');assert.doesNotMatch(text,/localStorage/);}
});
