(async () => {
  if (window.SHUK_PRODUCTS_READY) await window.SHUK_PRODUCTS_READY;
  const products = Array.isArray(window.SHUK_PRODUCTS) ? window.SHUK_PRODUCTS : [];
  const $ = (s) => document.querySelector(s);
  const money = (n) => new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN",maximumFractionDigits:0}).format(n);
  let cart = []; try { const saved = JSON.parse(localStorage.getItem("shuk-cart") || "[]"); cart = Array.isArray(saved) ? saved : []; } catch (_) { cart = []; }
  let activeCategory = "all";
  let searchTerm = "";
  let toastTimer;

  const grid = $("#product-grid");
  const featuredIds = ["airpods-pro2","apple-watch-series-10","airpods-4-con-cancelacion-activa-de-ruido-menudeo","audifonos-inalambricos-over-ear-con-cancelacion-activa-de-ruido"];

  function getUnitPrice(product, qty=1, vip=false) {
    if (vip && Number.isFinite(product.prices?.vip)) return product.prices.vip;
    const tiers = product.prices?.tiers || {};
    const thresholds = Object.keys(tiers).map(Number).filter(n => n <= qty && Number.isFinite(tiers[n])).sort((a,b)=>b-a);
    if (thresholds.length) return tiers[thresholds[0]];
    return product.prices?.retail ?? null;
  }
  function escapeHTML(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function productTile(p, featured=false){
    return `<button class="showcase-tile ${featured?"featured-tile":""}" type="button" data-details="${escapeHTML(p.id)}" aria-label="Ver ${escapeHTML(p.name)}">
      <span class="tile-image">${p.image?`<img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}" loading="lazy">`:`<span class="image-placeholder">SHUK.</span>`}</span>
      <span class="tile-title">${escapeHTML(p.name)}</span>
      ${featured?`<span class="tile-spark">✳</span>`:""}
    </button>`;
  }
  function renderCategories(){}
  function renderProducts(){
    const countLabel=$("#catalog-count");
    if(countLabel)countLabel.textContent=products.length+" productos";
    const list=products.filter(p=>(p.name+" "+p.description+" "+p.category).toLowerCase().includes(searchTerm));
    if(!list.length){grid.innerHTML='<div class="empty-state">No encontramos productos con esa búsqueda.</div>';return;}
    const featured=featuredIds.map(id=>products.find(p=>p.id===id)).filter(p=>p && list.includes(p));
    const groups=[...new Set(list.map(p=>p.category||"Otros"))];
    const spotlight=searchTerm?"":`<section class="bestsellers-block"><div class="bestsellers-heading"><div><span class="section-kicker">LOS FAVORITOS DE SHUK</span><h2>Más vendidos<span>.*</span></h2><p>Una selección destacada para empezar a explorar.</p></div><span class="explosion-mark">✳</span></div><div class="bestsellers-grid">${featured.map(p=>productTile(p,true)).join("")}</div></section>`;
    const categoryMarkup=groups.map(category=>{
      const items=list.filter(p=>(p.category||"Otros")===category);
      return `<section class="category-showcase"><div class="category-showcase-heading"><h2>${escapeHTML(category)}</h2><span>${items.length} ${items.length===1?"PRODUCTO":"PRODUCTOS"}</span></div><div class="category-showcase-grid">${items.map(p=>productTile(p)).join("")}</div></section>`;
    }).join("");
    grid.innerHTML=spotlight+categoryMarkup;
    $("#catalog-note").textContent="Toca cualquier producto para ver su descripción, calidad, precio y opciones de compra.";
  }
  function saveCart(){localStorage.setItem("shuk-cart",JSON.stringify(cart));renderCart();}
  function addToCart(id){const p=products.find(x=>x.id===id);if(!p)return;const row=cart.find(x=>x.id===id);if(row)row.qty++;else cart.push({id,qty:1});saveCart();showToast("Producto agregado al carrito");}
  function changeQty(id,delta){const row=cart.find(x=>x.id===id);if(!row)return;row.qty=Math.max(1,row.qty+delta);saveCart();}
  function removeItem(id){cart=cart.filter(x=>x.id!==id);saveCart();}
  function shippingFor(subtotal){return subtotal>=1500?0:subtotal>=750?99:199;}
  function renderCart(){
    const count=cart.reduce((s,x)=>s+x.qty,0);$("#cart-count").textContent=count;$("#drawer-count").textContent=`(${count})`;
    const rows=cart.map(item=>{const p=products.find(x=>x.id===item.id);if(!p)return "";const unit=getUnitPrice(p,item.qty);return `<div class="cart-row"><div class="cart-thumb">SHUK</div><div><h4>${escapeHTML(p.name)}</h4><small>${unit==null?"Precio por confirmar":money(unit)+" / unidad"}</small><div class="quantity-control"><button data-qty="${p.id}" data-delta="-1">−</button><span>${item.qty}</span><button data-qty="${p.id}" data-delta="1">+</button><button data-remove="${p.id}" aria-label="Eliminar">×</button></div></div><b>${unit==null?"—":money(unit*item.qty)}</b></div>`}).join("");
    $("#cart-items").innerHTML=rows||'<div class="empty-state">Tu carrito está vacío.<br>Explora el catálogo para agregar productos.</div>';
    const subtotal=cart.reduce((s,item)=>{const p=products.find(x=>x.id===item.id);const price=p?getUnitPrice(p,item.qty):null;return s+(price==null?0:price*item.qty)},0);
    const shipping=cart.length?shippingFor(subtotal):0;
    $("#cart-subtotal").textContent=money(subtotal);$("#cart-shipping").textContent=shipping===0&&cart.length?"Gratis":money(shipping);$("#cart-total").textContent=money(subtotal+shipping);
    const remaining=subtotal<750?750-subtotal:subtotal<1500?1500-subtotal:0;
    $("#shipping-message").textContent=!cart.length?"Agrega productos para calcular tu envío.":remaining?`Te faltan ${money(remaining)} para ${subtotal<750?"obtener envío de $99":"obtener envío gratis"}.`:"¡Tu envío es gratis!";
    $("#shipping-progress-bar").style.width=Math.min(100,subtotal/1500*100)+"%";
  }
  function openCart(open=true){$("#cart-overlay").classList.toggle("open",open);$("#cart-overlay").setAttribute("aria-hidden",String(!open));}
  function showToast(message){const t=$("#toast");t.textContent=message;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2200);}
  function checkout(){
    if(!cart.length){showToast("Agrega al menos un producto.");return;}
    const lines=cart.map(item=>{const p=products.find(x=>x.id===item.id);const unit=p?getUnitPrice(p,item.qty):null;return p?`${p.name} x${item.qty} — ${unit==null?"precio por confirmar":money(unit*item.qty)}`:"";}).filter(Boolean);
    const subtotal=cart.reduce((s,item)=>{const p=products.find(x=>x.id===item.id);const u=p?getUnitPrice(p,item.qty):null;return s+(u==null?0:u*item.qty)},0);
    const shipping=shippingFor(subtotal);
    const msg=`Hola, quiero realizar este pedido en SHUKCOMMERCE:\n\n${lines.join("\n")}\n\nSubtotal: ${money(subtotal)}\nEnvío: ${shipping===0?"Gratis":money(shipping)}\nTotal: ${money(subtotal+shipping)}\n\n¿Me ayudan a confirmar disponibilidad y datos de pago?`;
    window.open(`https://api.whatsapp.com/send/?phone=525517723823&text=${encodeURIComponent(msg)}`,"_blank","noopener");
  }
  renderProducts();renderCart();$("#year").textContent=new Date().getFullYear();
  if (!products.length) { grid.innerHTML = '<div class="empty-state">No se pudo cargar el catálogo. Recarga la página en unos segundos.</div>'; }
  $("#product-grid").addEventListener("click",e=>{const details=e.target.closest("[data-details]");if(details){const p=products.find(x=>x.id===details.dataset.details);if(p)openProductDetails(p);}});
  function openProductDetails(p){
    const modal=$("#product-modal"),content=$("#modal-content");
    const gallery=(p.images||[p.image]).filter(Boolean);
    content.innerHTML=`${gallery.length?`<img src="${escapeHTML(gallery[0])}" alt="${escapeHTML(p.name)}" class="modal-main-image">`:""}<span class="modal-product-kicker">${escapeHTML(p.category||"SHUK SELECTION")} · CALIDAD ${escapeHTML(p.quality||"POR CONFIRMAR")}</span><h2 class="modal-product-title" id="modal-title">${escapeHTML(p.name)}</h2><p class="modal-product-description">${escapeHTML(p.description||"Consulta disponibilidad y detalles con nuestro equipo.")}</p><div class="modal-product-price">${p.prices?.retail!=null?money(p.prices.retail):"Precio por confirmar"}</div><p class="modal-product-note">${escapeHTML(p.priceNote||"Precio y disponibilidad sujetos a confirmación.")}</p><div class="modal-actions"><button class="button button-dark" id="modal-add" type="button">Agregar al carrito ↗</button><a class="button" style="background:#f0f3eb" href="https://api.whatsapp.com/send/?phone=525517723823&text=${encodeURIComponent("Hola, quiero información sobre "+p.name)}" target="_blank" rel="noopener">Consultar por WhatsApp</a></div>`;
    $("#modal-add").addEventListener("click",()=>{addToCart(p.id);modal.classList.remove("open");modal.setAttribute("aria-hidden","true")});
    modal.classList.add("open");modal.setAttribute("aria-hidden","false");
  }
  document.querySelectorAll("[data-modal-close]").forEach(el=>el.addEventListener("click",()=>{$("#product-modal").classList.remove("open");$("#product-modal").setAttribute("aria-hidden","true")}));
  document.addEventListener("keydown",e=>{if(e.key==="Escape"){openCart(false);$("#product-modal").classList.remove("open");$("#product-modal").setAttribute("aria-hidden","true");$("#search-overlay").classList.remove("open")}});
  const revealObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("is-visible");revealObserver.unobserve(entry.target)}}),{threshold:.12,rootMargin:"0px 0px -7% 0px"});
  document.querySelectorAll(".section:not(#catalogo),.benefit-strip,.wholesale-banner,.vip-section,.contact-band,.bestsellers-block,.category-showcase").forEach(el=>{el.classList.add("reveal");revealObserver.observe(el)});
  const header=$(".site-header");
  const progress=$(".scroll-progress");
  const cursor=$(".shuk-cursor");
  const scrollOrb=$(".scroll-orb");
  let scrollTick=false;
  window.addEventListener("scroll",()=>{
    header.classList.toggle("scrolled",window.scrollY>12);
    if(!scrollTick){requestAnimationFrame(()=>{
      const max=document.documentElement.scrollHeight-window.innerHeight;
      const ratio=max>0?window.scrollY/max:0;
      if(progress)progress.style.transform="scaleX("+ratio+")";
      if(scrollOrb){scrollOrb.style.transform="rotate("+(ratio*720)+"deg) scale("+(1+Math.sin(ratio*Math.PI*8)*.08)+")";scrollOrb.style.background=ratio>.92?"#ff705b":"#d7ff3f";}
      const heroArt=$(".hero-art");
      if(heroArt && window.innerWidth>760){const heroProgress=Math.min(1,window.scrollY/window.innerHeight);heroArt.style.transform="translate3d(0,"+(window.scrollY*.16)+"px,0) rotate("+( -5+heroProgress*18)+"deg) scale("+(1-heroProgress*.18)+")";}
      scrollTick=false;
    });scrollTick=true;}
  },{passive:true});
  if(cursor && window.matchMedia("(pointer:fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches){
    document.body.classList.add("has-custom-cursor");
    window.addEventListener("pointermove",e=>{cursor.style.left=e.clientX+"px";cursor.style.top=e.clientY+"px";},{passive:true});
    document.addEventListener("pointerover",e=>{if(e.target.closest("a,button,[role=button],input"))cursor.classList.add("is-hover");else cursor.classList.remove("is-hover");});
    document.addEventListener("pointerdown",()=>cursor.classList.add("is-down"));
    document.addEventListener("pointerup",()=>cursor.classList.remove("is-down"));
  } else if(cursor) cursor.remove();

  $("#search-input").addEventListener("input",e=>{searchTerm=e.target.value.toLowerCase().trim();renderProducts();});
  $("#cart-items").addEventListener("click",e=>{const q=e.target.closest("[data-qty]");if(q)changeQty(q.dataset.qty,Number(q.dataset.delta));const r=e.target.closest("[data-remove]");if(r)removeItem(r.dataset.remove);});
  $("#cart-open").addEventListener("click",()=>openCart(true));$("#cart-close").addEventListener("click",()=>openCart(false));$("#cart-x").addEventListener("click",()=>openCart(false));$("#checkout-button").addEventListener("click",checkout);
  $("#search-toggle").addEventListener("click",()=>{$("#search-overlay").classList.add("open");$("#search-overlay").setAttribute("aria-hidden","false");$("#overlay-search").focus();});
  $("#search-close").addEventListener("click",()=>$("#search-overlay").classList.remove("open"));
  $("#overlay-search").addEventListener("input",e=>{$("#search-input").value=e.target.value;searchTerm=e.target.value.toLowerCase().trim();renderProducts();});
  $("#menu-toggle").addEventListener("click",()=>{const nav=document.querySelector(".desktop-nav");const open=nav.style.display==="flex";nav.style.display=open?"none":"flex";if(!open){nav.style.position="absolute";nav.style.top="65px";nav.style.left="0";nav.style.right="0";nav.style.padding="20px";nav.style.background="#fff";nav.style.flexDirection="column";nav.style.boxShadow="0 12px 25px #0001";}});
})();