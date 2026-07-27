import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import storeHandler from '../api/store.js';
import adminHandler from '../api/admin.js';
import ordersHandler from '../api/orders.js';
import mediaHandler from '../api/media.js';
import supportHandler from '../api/support.js';
import healthHandler from '../api/health.js';
import imageHandler from '../api/image.js';

const root=path.resolve(new URL('..',import.meta.url).pathname);
const handlers={'/api/store':storeHandler,'/api/admin':adminHandler,'/api/orders':ordersHandler,'/api/media':mediaHandler,'/api/support':supportHandler,'/api/health':healthHandler,'/api/image':imageHandler};
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.json':'application/json; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://127.0.0.1:4173');
    if(handlers[url.pathname]){
      const chunks=[];for await(const c of req)chunks.push(c);const body=chunks.length?Buffer.concat(chunks):undefined;
      const request=new Request(url,{method:req.method,headers:req.headers,body:['GET','HEAD'].includes(req.method)?undefined:body});
      const response=await handlers[url.pathname].fetch(request);
      res.statusCode=response.status;
      for(const [k,v] of response.headers){if(k.toLowerCase()==='set-cookie')res.appendHeader(k,v);else res.setHeader(k,v);}
      res.end(Buffer.from(await response.arrayBuffer()));return;
    }
    let pathname=decodeURIComponent(url.pathname);
    if(pathname==='/')pathname='/index.html';
    if(pathname==='/admin'||pathname==='/admin/')pathname='/admin/index.html';
    const file=path.resolve(root,'.'+pathname);
    if(!file.startsWith(root))throw Object.assign(new Error('Forbidden'),{status:403});
    const info=await stat(file);if(info.isDirectory())throw new Error('Not file');
    res.statusCode=200;res.setHeader('content-type',mime[path.extname(file)]||'application/octet-stream');res.end(await readFile(file));
  }catch(error){res.statusCode=error.status||404;res.setHeader('content-type','text/plain; charset=utf-8');res.end('Not found');}
});
server.listen(4173,'127.0.0.1',()=>console.log('ICANT test server http://127.0.0.1:4173'));
