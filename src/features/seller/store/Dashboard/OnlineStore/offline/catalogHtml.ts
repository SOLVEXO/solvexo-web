/**
 * Builds the seller's "offline catalog": ONE self-contained HTML file (data, pictures, styles and scripts inside it)
 * that opens without internet in any browser, so the seller can show the store to a customer where there is no signal.
 *
 * What it can do offline: browse, search, filter by category, open a product (photos, price, options), fill a cart and
 * turn it into an order request (WhatsApp message, or text to copy). What it cannot do: card payments, live stock/prices.
 * Everything the seller typed is put on the page with textContent (never as HTML), and the data is embedded as JSON with
 * "<" escaped, so a product name can never run code.
 */
export interface CatalogProduct {
  id: string;
  name: string;
  price: number | null;
  compareAt: number | null;
  inStock: boolean;
  vendor?: string;
  category?: string;
  tags: string[];
  /** Pictures as data addresses (already shrunk). */
  images: string[];
  options: { name: string; values: string[] }[];
  /** Live page of the product (opens when the customer has internet). */
  url: string;
}

export interface CatalogInput {
  id: string;
  storeName: string;
  tagline?: string;
  logo?: string | null;
  accent: string;
  currency: string;
  /** Digits only, with country code. Empty = the order can only be copied. */
  whatsapp: string;
  rtl: boolean;
  lang: 'en' | 'ur';
  createdAt: string;
  storeUrl: string;
  products: CatalogProduct[];
}

const BACKSLASH = String.fromCharCode(92);

const STRINGS = {
  en: {
    search: 'Search products', all: 'All', inStock: 'In stock only', cart: 'Cart', add: 'Add to cart', added: 'Added', empty: 'Your cart is empty',
    total: 'Total', name: 'Your name', phone: 'Your phone', address: 'Address / notes', send: 'Send order on WhatsApp', copy: 'Copy order text', copied: 'Copied',
    outOfStock: 'Out of stock', noResults: 'No products found', updated: 'Catalog saved on', notice: 'Prices and stock may have changed since then.',
    print: 'Save as PDF', open: 'Open live store', qty: 'Quantity', remove: 'Remove', order: 'New order request', close: 'Close', products: 'products',
    from: 'From', noPhone: 'This catalog has no WhatsApp number. Copy the order text and send it yourself.', item: 'item',
  },
  ur: {
    search: 'پروڈکٹ تلاش کریں', all: 'سب', inStock: 'صرف دستیاب', cart: 'کارٹ', add: 'کارٹ میں ڈالیں', added: 'ڈل گیا', empty: 'آپ کا کارٹ خالی ہے',
    total: 'کل', name: 'آپ کا نام', phone: 'آپ کا فون', address: 'پتہ / نوٹ', send: 'واٹس ایپ پر آرڈر بھیجیں', copy: 'آرڈر کا متن کاپی کریں', copied: 'کاپی ہو گیا',
    outOfStock: 'اسٹاک ختم', noResults: 'کوئی پروڈکٹ نہیں ملی', updated: 'کیٹلاگ محفوظ ہوا', notice: 'اس کے بعد قیمتیں اور اسٹاک بدل سکتے ہیں۔',
    print: 'PDF محفوظ کریں', open: 'آن لائن اسٹور کھولیں', qty: 'تعداد', remove: 'ہٹائیں', order: 'نیا آرڈر', close: 'بند کریں', products: 'پروڈکٹس',
    from: 'سے', noPhone: 'اس کیٹلاگ میں واٹس ایپ نمبر نہیں ہے۔ آرڈر کا متن کاپی کر کے خود بھیجیں۔', item: 'آئٹم',
  },
} as const;

export function safeJson(value: unknown): string {
  return JSON.stringify(value).split('<').join(BACKSLASH + 'u003c').split('>').join(BACKSLASH + 'u003e').split('&').join(BACKSLASH + 'u0026');
}

function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const HEX = /^#[0-9a-f]{3,8}$/i;

const CSS = String.raw`
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Nastaliq Urdu","Noto Sans Arabic",sans-serif;background:#f6f6f6;color:#1a1a1a}
button,input,select{font:inherit}
header.top{position:sticky;top:0;z-index:5;background:#fff;border-bottom:1px solid #e5e5e5;padding:10px 14px;display:flex;align-items:center;gap:12px}
.brand{display:flex;align-items:center;gap:10px;min-width:0;flex:1}
.brand img{height:38px;width:38px;object-fit:contain;border-radius:8px;flex:none}
.brand b{font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.brand small{display:block;color:#777;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.btn{border:0;border-radius:999px;padding:9px 16px;background:var(--a);color:var(--ac);cursor:pointer;font-weight:600;min-height:40px}
.btn.alt{background:#fff;color:#1a1a1a;border:1px solid #d8d8d8}
.bar{padding:10px 14px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;background:#fff;border-bottom:1px solid #eee}
.bar input[type=search]{flex:1 1 220px;border:1px solid #d8d8d8;border-radius:999px;padding:9px 14px;min-height:40px}
.chips{display:flex;gap:6px;overflow-x:auto;padding:8px 14px;background:#fff;scrollbar-width:none}
.chips button{flex:none;border:1px solid #d8d8d8;background:#fff;border-radius:999px;padding:6px 14px;cursor:pointer;min-height:36px}
.chips button.on{background:var(--a);color:var(--ac);border-color:var(--a)}
.note{margin:0;padding:8px 14px;background:#fff8e1;color:#7a5b00;font-size:12.5px}
.count{padding:10px 14px 0;color:#777;font-size:13px}
main{padding:10px 14px 90px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}
.card{background:#fff;border-radius:14px;overflow:hidden;cursor:pointer;display:flex;flex-direction:column;content-visibility:auto;contain-intrinsic-size:260px;border:1px solid #eee}
.card .ph{aspect-ratio:1/1;background:#efefef;display:flex;align-items:center;justify-content:center;color:#aaa;font-size:12px}
.card .ph img{width:100%;height:100%;object-fit:cover;display:block}
.card .in{padding:9px 10px 11px;display:flex;flex-direction:column;gap:3px}
.card .nm{font-weight:600;font-size:14px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.price{font-weight:700}.was{color:#999;text-decoration:line-through;font-weight:400;font-size:12.5px;margin-inline-start:6px}
.oos{color:#b42318;font-size:12px}
.empty{padding:40px 10px;text-align:center;color:#777}
.fab{position:fixed;inset-inline-end:16px;bottom:16px;z-index:6;box-shadow:0 6px 20px rgba(0,0,0,.25)}
.fab span{background:#fff;color:#111;border-radius:999px;padding:1px 8px;margin-inline-start:8px;font-size:12px}
.layer{position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:20;display:none;align-items:flex-end;justify-content:center}
.layer.on{display:flex}
.sheet{background:#fff;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:14px 16px 20px}
@media(min-width:700px){.layer{align-items:center}.sheet{border-radius:18px}}
.sheet h2{margin:0 0 8px;font-size:18px}
.x{float:inline-end;border:0;background:#eee;border-radius:999px;width:36px;height:36px;font-size:18px;cursor:pointer}
.big{aspect-ratio:1/1;background:#efefef;border-radius:12px;overflow:hidden;margin:10px 0}
.big img{width:100%;height:100%;object-fit:contain;display:block}
.thumbs{display:flex;gap:6px;overflow-x:auto;margin-bottom:10px}
.thumbs img{height:54px;width:54px;object-fit:cover;border-radius:8px;border:2px solid transparent;cursor:pointer;flex:none}
.thumbs img.on{border-color:var(--a)}
label.f{display:block;margin:10px 0 4px;font-size:13px;color:#555}
select,.sheet input[type=text],.sheet input[type=tel],.sheet textarea{width:100%;border:1px solid #d8d8d8;border-radius:10px;padding:9px 11px;min-height:42px;background:#fff}
.qty{display:flex;align-items:center;gap:10px}
.qty button{width:34px;height:34px;border-radius:999px;border:1px solid #d8d8d8;background:#fff;font-size:18px;cursor:pointer}
.line{display:flex;gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid #eee}
.line img{width:46px;height:46px;object-fit:cover;border-radius:8px;background:#efefef;flex:none}
.line .t{flex:1;min-width:0}.line .t b{display:block;font-size:14px}.line .t small{display:block;color:#777}
.tot{display:flex;justify-content:space-between;font-weight:700;padding:12px 0;font-size:16px}
.row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.warn{background:#fff8e1;color:#7a5b00;padding:8px 10px;border-radius:10px;font-size:13px;margin-top:10px}
footer{padding:16px 14px 30px;text-align:center;color:#888;font-size:12.5px}
footer a{color:inherit}
@media print{
  header.top .btn,.bar,.chips,.fab,.layer,.note,footer a{display:none!important}
  body{background:#fff}header.top{position:static;border:0}
  .grid{grid-template-columns:repeat(3,1fr);gap:8px}.card{break-inside:avoid;content-visibility:visible}main{padding:6px 0}
}
`;

// The page script: plain old JavaScript so any phone browser runs it. No backticks / template placeholders on purpose.
const SCRIPT = String.raw`
(function(){
var D=JSON.parse(document.getElementById('d').textContent);var T=D.t;var P=D.products;
var KEY='sx-offline-cart-'+D.id;var mem=null;
function load(){try{var r=localStorage.getItem(KEY);return r?JSON.parse(r):[]}catch(e){return mem||[]}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(cart))}catch(e){mem=cart}}
var cart=load();var S={q:'',cat:'',stock:false};
function $(id){return document.getElementById(id)}
function h(tag,props,kids){var e=document.createElement(tag);if(props){for(var k in props){if(k==='text')e.textContent=props[k];else if(k==='on')for(var ev in props.on)e.addEventListener(ev,props.on[ev]);else if(k==='cls')e.className=props[k];else e.setAttribute(k,props[k])}}
if(kids)for(var i=0;i<kids.length;i++){if(kids[i])e.appendChild(kids[i])}return e}
var fmt;try{fmt=new Intl.NumberFormat(D.lang==='ur'?'ur-PK':undefined,{style:'currency',currency:D.currency,maximumFractionDigits:2})}catch(e){fmt=null}
function money(n){if(n==null)return '';if(fmt)return fmt.format(n);return D.currency+' '+Math.round(n*100)/100}
function norm(s){return String(s||'').toLowerCase()}
function match(p){
 if(S.cat&&p.category!==S.cat)return false;if(S.stock&&!p.inStock)return false;
 if(!S.q)return true;var q=norm(S.q);
 return norm(p.name).indexOf(q)>-1||norm(p.vendor).indexOf(q)>-1||norm(p.category).indexOf(q)>-1||norm(p.tags.join(' ')).indexOf(q)>-1}
function priceNode(p){var w=h('span',{cls:'price',text:(p.options.length&&p.price!=null?T.from+' ':'')+money(p.price)});
 if(p.compareAt&&p.price!=null&&p.compareAt>p.price)w.appendChild(h('span',{cls:'was',text:money(p.compareAt)}));return w}
function card(p){
 var ph=h('div',{cls:'ph'});if(p.images[0])ph.appendChild(h('img',{src:p.images[0],alt:p.name,loading:'lazy'}));else ph.textContent='-';
 var inn=h('div',{cls:'in'},[h('div',{cls:'nm',text:p.name}),h('div',null,[priceNode(p)]),p.inStock?null:h('div',{cls:'oos',text:T.outOfStock})]);
 return h('div',{cls:'card',role:'button',tabindex:'0',on:{click:function(){openProduct(p)},keydown:function(e){if(e.key==='Enter')openProduct(p)}}},[ph,inn])}
function render(){
 var list=P.filter(match);var g=$('grid');g.textContent='';
 $('count').textContent=list.length+' '+T.products;
 if(!list.length){g.appendChild(h('div',{cls:'empty',text:T.noResults}));return}
 for(var i=0;i<list.length;i++)g.appendChild(card(list[i]))}
function cats(){var seen={};var out=[];for(var i=0;i<P.length;i++){var c=P[i].category;if(c&&!seen[c]){seen[c]=1;out.push(c)}}return out}
function chips(){var box=$('chips');box.textContent='';var all=[''].concat(cats());
 all.forEach(function(c){box.appendChild(h('button',{cls:S.cat===c?'on':'',type:'button',text:c||T.all,on:{click:function(){S.cat=c;chips();render()}}}))})}
function layer(id,on){$(id).classList.toggle('on',on)}
var cur=null,sel={},qty=1,img=0;
function openProduct(p){cur=p;sel={};qty=1;img=0;paintProduct();layer('pl',true)}
function paintProduct(){
 var p=cur;var s=$('ps');s.textContent='';
 s.appendChild(h('button',{cls:'x',type:'button',text:'x','aria-label':T.close,on:{click:function(){layer('pl',false)}}}));
 s.appendChild(h('h2',{text:p.name}));
 var big=h('div',{cls:'big'});if(p.images[img])big.appendChild(h('img',{src:p.images[img],alt:p.name}));s.appendChild(big);
 if(p.images.length>1){var th=h('div',{cls:'thumbs'});p.images.forEach(function(src,i){th.appendChild(h('img',{src:src,alt:'',cls:i===img?'on':'',on:{click:function(){img=i;paintProduct()}}}))});s.appendChild(th)}
 s.appendChild(h('div',null,[priceNode(p)]));
 var meta=[p.vendor,p.category].filter(Boolean).join(' / ');if(meta)s.appendChild(h('div',{text:meta,style:'color:#777;font-size:13px;margin-top:4px'}));
 if(!p.inStock)s.appendChild(h('div',{cls:'oos',text:T.outOfStock}));
 p.options.forEach(function(o){
  s.appendChild(h('label',{cls:'f',text:o.name}));
  var se=h('select',{on:{change:function(e){sel[o.name]=e.target.value}}});
  o.values.forEach(function(v,i){se.appendChild(h('option',{value:v,text:v}));if(i===0&&sel[o.name]==null)sel[o.name]=v});
  se.value=sel[o.name];s.appendChild(se)});
 s.appendChild(h('label',{cls:'f',text:T.qty}));
 var q=h('div',{cls:'qty'},[h('button',{type:'button',text:'-',on:{click:function(){qty=Math.max(1,qty-1);qv.textContent=qty}}})]);
 var qv=h('b',{text:String(qty)});q.appendChild(qv);
 q.appendChild(h('button',{type:'button',text:'+',on:{click:function(){qty=Math.min(999,qty+1);qv.textContent=qty}}}));s.appendChild(q);
 var add=h('button',{cls:'btn',type:'button',style:'margin-top:14px;width:100%',text:T.add,on:{click:function(){addToCart(p);add.textContent=T.added;setTimeout(function(){layer('pl',false)},500)}}});
 s.appendChild(add);
 s.appendChild(h('div',{style:'margin-top:10px;text-align:center'},[h('a',{href:p.url,target:'_blank',rel:'noopener',text:T.open,style:'color:#777;font-size:12.5px'})]))}
function variantText(o){var k=Object.keys(o);return k.map(function(n){return n+': '+o[n]}).join(', ')}
function addToCart(p){var vt=variantText(sel);
 for(var i=0;i<cart.length;i++){if(cart[i].id===p.id&&cart[i].v===vt){cart[i].q+=qty;save();paintCartBadge();return}}
 cart.push({id:p.id,v:vt,q:qty});save();paintCartBadge()}
function prod(id){for(var i=0;i<P.length;i++)if(P[i].id===id)return P[i];return null}
function paintCartBadge(){var n=0;cart.forEach(function(c){n+=c.q});$('cn').textContent=String(n);$('fab').style.display=n?'':'none'}
function total(){var t=0;cart.forEach(function(c){var p=prod(c.id);if(p&&p.price!=null)t+=p.price*c.q});return t}
function orderText(){
 var f=$('cf');var lines=[T.order+' - '+D.storeName,''];
 cart.forEach(function(c,i){var p=prod(c.id);if(!p)return;lines.push((i+1)+'. '+p.name+(c.v?' ('+c.v+')':'')+' x '+c.q+' = '+money(p.price!=null?p.price*c.q:null))});
 lines.push('',T.total+': '+money(total()));
 var n=$('cname').value,ph=$('cphone').value,ad=$('caddr').value;
 if(n||ph||ad){lines.push('');if(n)lines.push(T.name+': '+n);if(ph)lines.push(T.phone+': '+ph);if(ad)lines.push(T.address+': '+ad)}
 lines.push('',T.updated+' '+new Date(D.createdAt).toLocaleDateString());return lines.join(String.fromCharCode(10))}
function paintCart(){
 var s=$('cs');s.textContent='';
 s.appendChild(h('button',{cls:'x',type:'button',text:'x','aria-label':T.close,on:{click:function(){layer('cl',false)}}}));
 s.appendChild(h('h2',{text:T.cart}));
 if(!cart.length){s.appendChild(h('div',{cls:'empty',text:T.empty}));return}
 cart.forEach(function(c,idx){var p=prod(c.id);if(!p)return;
  var ln=h('div',{cls:'line'});if(p.images[0])ln.appendChild(h('img',{src:p.images[0],alt:''}));
  ln.appendChild(h('div',{cls:'t'},[h('b',{text:p.name}),c.v?h('small',{text:c.v}):null,h('small',{text:money(p.price)})]));
  var q=h('div',{cls:'qty'},[h('button',{type:'button',text:'-',on:{click:function(){c.q=Math.max(1,c.q-1);save();paintCart();paintCartBadge()}}}),h('b',{text:String(c.q)}),h('button',{type:'button',text:'+',on:{click:function(){c.q=Math.min(999,c.q+1);save();paintCart();paintCartBadge()}}})]);
  ln.appendChild(q);
  ln.appendChild(h('button',{type:'button',cls:'x',text:'x','aria-label':T.remove,style:'float:none',on:{click:function(){cart.splice(idx,1);save();paintCart();paintCartBadge()}}}));
  s.appendChild(ln)});
 s.appendChild(h('div',{cls:'tot'},[h('span',{text:T.total}),h('span',{text:money(total())})]));
 s.appendChild(h('label',{cls:'f',text:T.name}));s.appendChild(h('input',{id:'cname',type:'text',autocomplete:'name'}));
 s.appendChild(h('label',{cls:'f',text:T.phone}));s.appendChild(h('input',{id:'cphone',type:'tel',autocomplete:'tel'}));
 s.appendChild(h('label',{cls:'f',text:T.address}));s.appendChild(h('input',{id:'caddr',type:'text'}));
 var row=h('div',{cls:'row'});
 if(D.whatsapp)row.appendChild(h('button',{cls:'btn',type:'button',text:T.send,on:{click:function(){(window.top||window).location.href='https://wa.me/'+D.whatsapp+'?text='+encodeURIComponent(orderText())}}}));
 var cp=h('button',{cls:'btn alt',type:'button',text:T.copy,on:{click:function(){copy(orderText(),cp)}}});row.appendChild(cp);s.appendChild(row);
 if(!D.whatsapp)s.appendChild(h('div',{cls:'warn',text:T.noPhone}))}
function copy(text,btn){
 function done(){var o=btn.textContent;btn.textContent=T.copied;setTimeout(function(){btn.textContent=o},1500)}
 if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(text).then(done,fallback)}else fallback();
 function fallback(){var t=document.createElement('textarea');t.value=text;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(e){}document.body.removeChild(t);done()}}
$('q').addEventListener('input',function(e){S.q=e.target.value;render()});
$('st').addEventListener('change',function(e){S.stock=e.target.checked;render()});
$('fab').addEventListener('click',function(){paintCart();layer('cl',true)});
$('pr').addEventListener('click',function(){window.print()});
['pl','cl'].forEach(function(id){$(id).addEventListener('click',function(e){if(e.target===$(id))layer(id,false)})});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){layer('pl',false);layer('cl',false)}});
chips();render();paintCartBadge();
})();
`;

/** The whole file as text. */
export function buildCatalogHtml(input: CatalogInput): string {
  const accent = HEX.test(input.accent) ? input.accent : '#111111';
  const t = STRINGS[input.lang];
  const data = {
    id: input.id,
    storeName: input.storeName,
    currency: input.currency,
    whatsapp: input.whatsapp.replace(/\D/g, ''),
    lang: input.lang,
    createdAt: input.createdAt,
    t,
    products: input.products,
  };
  const dir = input.rtl ? 'rtl' : 'ltr';
  const logo = input.logo && /^data:image\//.test(input.logo) ? `<img src="${esc(input.logo)}" alt="">` : '';
  const live = /^https:\/\//.test(input.storeUrl) ? `<a href="${esc(input.storeUrl)}" target="_blank" rel="noopener">${esc(t.open)}</a>` : '';
  const when = new Date(input.createdAt).toLocaleDateString('en-GB', inStoreZone(input.createdAt, { day: 'numeric', month: 'short', year: 'numeric' }));
  return `<!doctype html>
<html lang="${input.lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(input.storeName)}</title>
<style>:root{--a:${accent};--ac:${luminanceIsDark(accent) ? '#ffffff' : '#111111'}}${CSS}</style>
</head>
<body>
<header class="top">
  <div class="brand">${logo}<div style="min-width:0"><b>${esc(input.storeName)}</b>${input.tagline ? `<small>${esc(input.tagline)}</small>` : ''}</div></div>
  <button class="btn alt" id="pr" type="button">${esc(t.print)}</button>
</header>
<p class="note">${esc(t.updated)} ${esc(when)}. ${esc(t.notice)}</p>
<div class="bar"><input id="q" type="search" placeholder="${esc(t.search)}" aria-label="${esc(t.search)}"><label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input id="st" type="checkbox"> ${esc(t.inStock)}</label></div>
<div class="chips" id="chips"></div>
<div class="count" id="count"></div>
<main><div class="grid" id="grid"></div></main>
<footer>${live}</footer>
<button class="btn fab" id="fab" type="button" style="display:none">${esc(t.cart)}<span id="cn">0</span></button>
<div class="layer" id="pl"><div class="sheet" id="ps"></div></div>
<div class="layer" id="cl"><div class="sheet" id="cs"></div></div>
<script type="application/json" id="d">${safeJson(data)}</script>
<script>${SCRIPT}</script>
</body>
</html>`;
}

function luminanceIsDark(hex: string): boolean {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return true;
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b < 150;
}import { inStoreZone } from '@/utils/storeTimeZone';

