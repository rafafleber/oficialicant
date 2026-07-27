const app = document.querySelector('#app');
const toastEl = document.querySelector('#toast');
const state = { data: null, cart: [], favorites: new Set(), selected: null };

const money = (value) => new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(value)||0);
const escapeHTML = (value='') => String(value).replace(/[&<>'"]/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[ch]));
const digits = (value='') => String(value).replace(/\D/g,'');
const icon = (name) => ({
  menu:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M3 6h18M3 12h18M3 18h18"/></svg>',
  search:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m16.5 16.5 4 4" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  heart:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-4.7-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.3-8 11-8 11Z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  bag:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 13H6L5 8Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 9V6a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  user:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21a8 8 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-8 9 8v10h-6v-6H9v6H3V11Z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  outfit:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 4 4-2 4 2 4 3-3 4v10H7V11L4 7l4-3Z" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
})[name] || '';

function toast(message){
  toastEl.textContent=message; toastEl.classList.add('show');
  clearTimeout(toastEl._timer); toastEl._timer=setTimeout(()=>toastEl.classList.remove('show'),2600);
}
function normalizeImage(value){
  if(Array.isArray(value)) return value[0] || '/assets/img/bag.svg';
  return value || '/assets/img/bag.svg';
}
function productImage(product){ return normalizeImage(product.images || product.image); }
function activeProducts(){ return (state.data?.products||[]).filter(p=>p.active!==false&&!p.archived); }
function cartCount(){ return state.cart.reduce((sum,item)=>sum+item.qty,0); }
function cartTotal(){ return state.cart.reduce((sum,item)=>sum+(Number(item.price)||0)*item.qty,0); }
function updateCounters(){ document.querySelectorAll('[data-cart-count]').forEach(el=>el.textContent=cartCount()); }

async function api(path, options={}){
  const response=await fetch(path,{headers:{'content-type':'application/json',...(options.headers||{})},...options});
  const payload=await response.json().catch(()=>({ok:false,error:'Resposta inválida do servidor.'}));
  if(!response.ok||payload.ok===false) throw new Error(payload.error||`Erro ${response.status}`);
  return payload;
}

function applyTheme(settings){
  const root=document.documentElement; const c=settings.colors||{};
  const vars={bg:c.background,surface:c.surface,text:c.text,inverse:c.inverse,muted:c.muted,accent:c.accent,card:c.card,font:settings.typography?.fontFamily,base:`${settings.typography?.baseSize||15}px`};
  for(const [key,value] of Object.entries(vars)) if(value) root.style.setProperty(`--${key}`,value);
  document.title=settings.seo?.title||`${settings.storeName||'ICANT'} — Official Store`;
  const meta=document.querySelector('meta[name="description"]'); if(meta) meta.content=settings.seo?.description||'';
  root.style.setProperty('--hero-height',`${settings.hero?.heightDesktop||520}px`);
  root.style.setProperty('--hero-mobile-height',`${settings.hero?.heightMobile||420}px`);
  root.style.setProperty('--hero-overlay',String((Number(settings.hero?.overlay)||25)/100));
}

function header(settings){
  const benefits=(settings.benefits||[]).map(item=>`<div class="benefit"><span>${escapeHTML(item.icon||'')}</span>${escapeHTML(item.text||'')}</div>`).join('');
  const navigation=(settings.navigation||[]).map(item=>`<a href="${escapeHTML(item.url||'/')}">${escapeHTML(item.label||'')}</a>`).join('');
  const logo=settings.logoImage||'/assets/img/icant-logo.png';
  return `${settings.promoBar?.enabled?`<div class="promo-bar">${escapeHTML(settings.promoBar.text||'')}</div>`:''}
  <div class="benefits">${benefits}</div>
  <header class="site-header">
    <button class="icon-btn mobile-menu-btn" data-action="menu" aria-label="Abrir menu">${icon('menu')}</button>
    <a class="brand" href="/" aria-label="ICANT início"><img src="${escapeHTML(logo)}" alt="${escapeHTML(settings.storeName||'ICANT')}"></a>
    <nav class="main-nav" aria-label="Navegação principal">${navigation}</nav>
    <div class="header-actions">
      <button class="icon-btn search-desktop" data-action="search" aria-label="Buscar">${icon('search')}</button>
      <button class="icon-btn account" data-action="profile" aria-label="Perfil">${icon('user')}</button>
      <button class="icon-btn" data-action="cart" aria-label="Carrinho">${icon('bag')}<span class="counter" data-cart-count>0</span></button>
    </div>
  </header>`;
}

function productCard(product){
  const old=Number(product.oldPrice||0); const price=Number(product.price||0);
  const stock=Number(product.stock||0); const badge=product.badge||(stock>0&&stock<=Number(product.lowStockThreshold??3)?'ÚLTIMAS UNIDADES':'');
  return `<article class="product-card" data-product="${escapeHTML(product.id)}">
    <div class="product-image">
      ${badge?`<span class="badge">${escapeHTML(badge)}</span>`:''}
      <button class="heart" data-action="favorite" data-id="${escapeHTML(product.id)}" aria-label="Favoritar">♡</button>
      <img src="${escapeHTML(productImage(product))}" alt="${escapeHTML(product.name||'Produto ICANT')}" loading="lazy">
    </div>
    <div class="product-info">
      <h3 class="product-name">${escapeHTML(product.name||'Produto')}</h3>
      <div class="price">${money(price)}${old>price?`<span class="old-price">${money(old)}</span>`:''}</div>
      <div class="card-meta">${stock>0?`${stock} em estoque`:'Indisponível'}</div>
    </div>
  </article>`;
}
function emptyProducts(){return `<div class="empty"><strong>CATÁLOGO EM PREPARAÇÃO</strong><p>Os primeiros produtos serão publicados em breve.</p></div>`;}
function productGrid(products){return products.length?`<div class="product-grid">${products.map(productCard).join('')}</div>`:emptyProducts();}

function home(settings){
  const products=activeProducts(); const sections=(settings.homeSections||[]).filter(s=>s.enabled!==false).sort((a,b)=>(a.order||0)-(b.order||0));
  const hero=settings.hero||{};
  let html=`${hero.enabled===false?'':`<section class="hero" style="background-image:url('${escapeHTML(hero.image||'/assets/img/hero.svg')}')"><div class="hero-content"><h1>${escapeHTML(hero.title||'ICANT')}</h1><p>${escapeHTML(hero.subtitle||'CANT? MAKE IT CAN.')}</p><a class="btn" href="${escapeHTML(hero.buttonLink||'/?view=shop')}">${escapeHTML(hero.buttonText||'SHOP NOW')}</a></div></section>`}<main class="page-white">`;
  for(const section of sections){ const list=products.slice(0,Math.max(1,Number(section.limit)||5)); html+=`<section class="section"><div class="section-head"><h2>${escapeHTML(section.title||'PRODUTOS')}</h2><a class="view-all" href="/?view=shop">VER TODOS</a></div>${productGrid(list)}</section>`; }
  if(!sections.length) html+=`<section class="section">${productGrid(products)}</section>`;
  return html+'</main>';
}
function shop(){
  const products=activeProducts();
  const categories=(state.data?.categories||[]).filter(c=>c.active!==false&&!c.archived);
  return `<main class="page-white"><section class="section"><div class="section-head"><h2>SHOP</h2></div><div class="shop-toolbar"><div class="filters"><input id="shopQuery" type="search" placeholder="Buscar produto"><select id="shopCategory"><option value="">Todas as categorias</option>${categories.map(c=>`<option value="${escapeHTML(c.id)}">${escapeHTML(c.name||c.title)}</option>`).join('')}</select><select id="shopOrder"><option value="new">Novidades</option><option value="low">Menor preço</option><option value="high">Maior preço</option></select></div><span id="shopCount">${products.length} produto(s)</span></div><div id="shopGrid">${productGrid(products)}</div></section></main>`;
}
function collectionView(type,title){
  const items=(state.data?.[type]||[]);
  return `<main class="page-white"><section class="section"><div class="section-head"><h2>${title}</h2></div>${items.length?`<div class="${type==='drops'?'drop-grid':'outfit-grid'}">${items.map(item=>`<article class="content-card"><img src="${escapeHTML(normalizeImage(item.images||item.image||item.cover))}" alt="${escapeHTML(item.name||item.title||title)}"><h3>${escapeHTML(item.name||item.title||title)}</h3><p>${escapeHTML(item.description||'')}</p></article>`).join('')}</div>`:`<div class="empty">Nenhum conteúdo publicado ainda.</div>`}</section></main>`;
}
function pageView(slug){
  const page=(state.data?.pages||[]).find(p=>p.slug===slug||p.id===slug);
  if(!page) return `<main class="page-white"><section class="page-content"><h1>Página não encontrada</h1><a class="btn dark" href="/">Voltar</a></section></main>`;
  return `<main class="page-white"><section class="page-content"><h1>${escapeHTML(page.title||'ICANT')}</h1><div class="rich">${escapeHTML(page.content||'')}</div></section></main>`;
}
function footer(settings){
  const pages=(state.data?.pages||[]).slice(0,6);
  return `<footer class="footer"><div class="footer-inner"><div><h3>${escapeHTML(settings.storeName||'ICANT')}</h3><p>${escapeHTML(settings.slogan||'CANT? MAKE IT CAN.')}</p><p>${escapeHTML(settings.contact?.address||'Brasil')}</p></div><div><h4>LOJA</h4><a href="/?view=shop">Produtos</a><a href="/?view=drops">Drops</a><a href="/?view=outfits">Outfits</a></div><div><h4>INFORMAÇÕES</h4>${pages.map(p=>`<a href="/?page=${escapeHTML(p.slug||p.id)}">${escapeHTML(p.title||'Página')}</a>`).join('')}</div><div><h4>CONTATO</h4><a href="mailto:${escapeHTML(settings.contact?.email||'')}">${escapeHTML(settings.contact?.email||'')}</a><a href="https://wa.me/${digits(settings.contact?.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a></div></div><div class="footer-bottom"><span>© ${new Date().getFullYear()} ICANT</span><span>CANT? MAKE IT CAN.</span></div></footer>
  <nav class="mobile-bottom" aria-label="Navegação mobile"><a href="/">${icon('home')}<span>Início</span></a><button data-action="search">${icon('search')}<span>Buscar</span></button><a href="/?view=outfits">${icon('outfit')}<span>Outfit</span></a><button data-action="cart">${icon('bag')}<span>Carrinho</span></button><button data-action="profile">${icon('user')}<span>Perfil</span></button></nav>`;
}

function render(){
  const settings=state.data.settings; applyTheme(settings);
  if(settings.maintenance?.enabled){app.innerHTML=`<main class="maintenance"><div><h1>ICANT</h1><p>${escapeHTML(settings.maintenance.message||'Loja em manutenção.')}</p></div></main>`;return;}
  const params=new URLSearchParams(location.search); const view=params.get('view'); const page=params.get('page');
  let content=page?pageView(page):view==='shop'?shop():view==='drops'?collectionView('drops','DROPS'):view==='outfits'?collectionView('outfits','OUTFITS'):home(settings);
  app.innerHTML=header(settings)+content+footer(settings); updateCounters(); bindShop();
}
function bindShop(){
  const q=document.querySelector('#shopQuery'), category=document.querySelector('#shopCategory'), order=document.querySelector('#shopOrder');
  if(!q) return;
  const refresh=()=>{let list=activeProducts(); const term=q.value.trim().toLowerCase(); if(term) list=list.filter(p=>`${p.name||''} ${p.description||''} ${p.brand||''}`.toLowerCase().includes(term)); if(category.value) list=list.filter(p=>p.categoryId===category.value||(p.categories||[]).includes(category.value)); if(order.value==='low')list.sort((a,b)=>Number(a.price)-Number(b.price)); if(order.value==='high')list.sort((a,b)=>Number(b.price)-Number(a.price)); document.querySelector('#shopGrid').innerHTML=productGrid(list); document.querySelector('#shopCount').textContent=`${list.length} produto(s)`;};
  q.addEventListener('input',refresh); category.addEventListener('change',refresh); order.addEventListener('change',refresh);
}
function overlay(html){ const wrap=document.createElement('div'); wrap.className='modal-backdrop'; wrap.innerHTML=html; wrap.addEventListener('click',e=>{if(e.target===wrap||e.target.closest('[data-close]'))wrap.remove();}); document.body.appendChild(wrap); return wrap; }
function openProduct(id){
  const p=activeProducts().find(item=>item.id===id); if(!p)return; state.selected=p;
  const wrap=overlay(`<div class="modal product-modal"><button class="close modal-close" data-close aria-label="Fechar">×</button><div class="product-gallery"><img src="${escapeHTML(productImage(p))}" alt="${escapeHTML(p.name||'Produto')}"></div><div class="product-detail"><h1>${escapeHTML(p.name||'Produto')}</h1><div class="price">${money(p.price)}${Number(p.oldPrice)>Number(p.price)?`<span class="old-price">${money(p.oldPrice)}</span>`:''}</div><p class="desc">${escapeHTML(p.description||'')}</p><p class="notice">${Number(p.stock||0)>0?`${Number(p.stock)} unidade(s) disponível(is).`:'Produto indisponível.'}</p><button class="btn dark" data-add="${escapeHTML(p.id)}" ${Number(p.stock||0)<=0?'disabled':''}>Adicionar ao carrinho</button></div></div>`);
  wrap.querySelector('[data-add]')?.addEventListener('click',()=>{addCart(p);wrap.remove();});
}
function addCart(product){const existing=state.cart.find(x=>x.productId===product.id);if(existing)existing.qty+=1;else state.cart.push({productId:product.id,name:product.name,price:Number(product.price)||0,image:productImage(product),qty:1});updateCounters();toast('Produto adicionado ao carrinho.');}
function openCart(){
  const lines=state.cart.length?state.cart.map((item,index)=>`<div class="cart-line"><img src="${escapeHTML(item.image)}" alt=""><div><h4>${escapeHTML(item.name)}</h4><p>${money(item.price)}</p><div class="qty"><button data-qty="-1" data-index="${index}">−</button><span>${item.qty}</span><button data-qty="1" data-index="${index}">+</button></div></div><button class="close" data-remove="${index}">×</button></div>`).join(''):'<div class="empty">Seu carrinho está vazio.</div>';
  const wrap=overlay(`<aside class="drawer"><div class="drawer-head"><h2>CARRINHO</h2><button class="close" data-close>×</button></div><div class="drawer-body">${lines}</div><div class="drawer-foot"><div class="totals"><div class="total-row main"><span>Total</span><strong>${money(cartTotal())}</strong></div></div><button class="btn dark" data-checkout ${state.cart.length?'':'disabled'}>Finalizar pedido</button></div></aside>`);
  wrap.querySelectorAll('[data-qty]').forEach(btn=>btn.addEventListener('click',()=>{const item=state.cart[Number(btn.dataset.index)]; if(item){item.qty=Math.max(1,item.qty+Number(btn.dataset.qty));wrap.remove();openCart();updateCounters();}}));
  wrap.querySelectorAll('[data-remove]').forEach(btn=>btn.addEventListener('click',()=>{state.cart.splice(Number(btn.dataset.remove),1);wrap.remove();openCart();updateCounters();}));
  wrap.querySelector('[data-checkout]')?.addEventListener('click',()=>{wrap.remove();openCheckout();});
}
function openCheckout(){
  const wrap=overlay(`<div class="modal checkout-modal"><button class="close modal-close" data-close>×</button><h2>FINALIZAR PEDIDO</h2><div class="notice">O estoque e os preços serão validados novamente pelo servidor.</div><form id="checkoutForm" class="form-grid"><div class="field full"><label>Nome completo</label><input name="name" required minlength="3"></div><div class="field"><label>CPF</label><input name="cpf" required inputmode="numeric"></div><div class="field"><label>Telefone</label><input name="phone" required inputmode="tel"></div><div class="field full"><label>E-mail</label><input name="email" type="email"></div><div class="field"><label>CEP</label><input name="cep" required inputmode="numeric"></div><div class="field"><label>Estado</label><input name="state" maxlength="2"></div><div class="field full"><label>Rua</label><input name="street" required></div><div class="field"><label>Número</label><input name="number" required></div><div class="field"><label>Bairro</label><input name="district" required></div><div class="field"><label>Cidade</label><input name="city" required></div><div class="field full"><label>Complemento</label><input name="complement"></div><div class="field full"><label>Observação</label><textarea name="notes"></textarea></div><div class="field full"><div class="checkout-summary">Total dos produtos: <strong>${money(cartTotal())}</strong><br><small>Frete calculado no servidor conforme configuração da loja.</small></div><button class="btn dark" type="submit">Criar pedido</button></div></form></div>`);
  wrap.querySelector('#checkoutForm').addEventListener('submit',async e=>{e.preventDefault();const form=new FormData(e.currentTarget);const button=e.currentTarget.querySelector('button[type=submit]');button.disabled=true;try{const payload=await api('/api/orders',{method:'POST',body:JSON.stringify({customer:{name:form.get('name'),cpf:form.get('cpf'),phone:form.get('phone'),email:form.get('email')},shipping:{cep:form.get('cep'),state:form.get('state'),street:form.get('street'),number:form.get('number'),district:form.get('district'),city:form.get('city'),complement:form.get('complement')},notes:form.get('notes'),items:state.cart.map(i=>({productId:i.productId,qty:i.qty}))})});state.cart=[];updateCounters();wrap.remove();toast(`Pedido ${payload.order.number} criado.`);if(payload.whatsappUrl)window.open(payload.whatsappUrl,'_blank','noopener');}catch(err){toast(err.message);button.disabled=false;}});
}
function openSearch(){
  const wrap=document.createElement('div');wrap.className='search-panel';wrap.innerHTML=`<div class="search-top"><input autofocus type="search" placeholder="Buscar na ICANT"><button class="close" data-close>×</button></div><div class="search-results">${productGrid(activeProducts())}</div>`;document.body.appendChild(wrap);const input=wrap.querySelector('input');const refresh=()=>{const term=input.value.toLowerCase();wrap.querySelector('.search-results').innerHTML=productGrid(activeProducts().filter(p=>`${p.name||''} ${p.brand||''}`.toLowerCase().includes(term)));};input.addEventListener('input',refresh);wrap.querySelector('[data-close]').addEventListener('click',()=>wrap.remove());wrap.addEventListener('click',e=>{const card=e.target.closest('[data-product]');if(card){wrap.remove();openProduct(card.dataset.product);}});input.focus();
}
function openMenu(){const s=state.data.settings;const wrap=overlay(`<aside class="drawer"><div class="drawer-head"><h2>MENU</h2><button class="close" data-close>×</button></div><div class="drawer-body">${(s.navigation||[]).map(n=>`<a class="btn dark" style="display:flex;margin-bottom:10px" href="${escapeHTML(n.url||'/')}">${escapeHTML(n.label||'')}</a>`).join('')}</div></aside>`);return wrap;}
function openProfile(){overlay(`<div class="modal checkout-modal"><button class="close modal-close" data-close>×</button><h2>PERFIL</h2><div class="notice">A área completa do cliente será conectada em uma fase posterior. Pedidos atuais são acompanhados pelo atendimento.</div><a class="btn dark" target="_blank" rel="noopener" href="https://wa.me/${digits(state.data.settings.contact?.whatsapp)}">Falar com atendimento</a></div>`);}

document.addEventListener('click',e=>{
  const card=e.target.closest('[data-product]'); if(card&&!e.target.closest('[data-action]')){openProduct(card.dataset.product);return;}
  const action=e.target.closest('[data-action]')?.dataset.action; if(action==='cart')openCart(); if(action==='search')openSearch(); if(action==='menu')openMenu(); if(action==='profile')openProfile();
  if(action==='favorite'){const id=e.target.closest('[data-id]').dataset.id; state.favorites.has(id)?state.favorites.delete(id):state.favorites.add(id);toast(state.favorites.has(id)?'Adicionado aos favoritos.':'Removido dos favoritos.');}
});

async function boot(){
  try{const payload=await api('/api/store');state.data=payload;render();}
  catch(error){app.innerHTML=`<main class="maintenance"><div><h1>ICANT</h1><p>Não foi possível carregar a loja.</p><p>${escapeHTML(error.message)}</p><button class="btn" onclick="location.reload()">Tentar novamente</button></div></main>`;}
}
boot();
