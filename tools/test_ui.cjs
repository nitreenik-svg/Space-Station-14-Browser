const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
// DOM adapter used only to test the compatibility layer, not a screenshot substitute.
class E{
 constructor(tag){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.attributes={};this.className='';this.disabled=false;this.hidden=false;this._text='';this.classList={add:(...cs)=>{this.className=[...new Set([...this.className.split(' ').filter(Boolean),...cs])].join(' ');},contains:c=>this.className.split(' ').includes(c),toggle:(c,v)=>{const yes=v??!this.classList.contains(c);this.className=this.className.split(' ').filter(x=>x!==c).join(' ');if(yes)this.classList.add(c);return yes;}};}
 append(...ns){for(let n of ns){if(typeof n==='string'){const e=new E('#text');e._text=n;n=e;}n.parentElement=this;this.children.push(n);}}
 replaceChildren(...ns){this.children=[];this.append(...ns);}
 set textContent(v){this._text=String(v);this.children=[];}get textContent(){return this._text+this.children.map(n=>n.textContent).join('');}
 setAttribute(k,v){this.attributes[k]=v;}getAttribute(k){return this.attributes[k];}
 matches(s){if(s.startsWith('.'))return this.classList.contains(s.slice(1));const m=s.match(/^\[data-([\w-]+)="([^"]+)"\]$/);if(m){let key=m[1].replace(/-([a-z])/g,(_,x)=>x.toUpperCase());return this.dataset[key]===m[2];}return this.tagName===s;}
 querySelectorAll(s){const out=[];for(const c of this.children){if(c.matches(s))out.push(c);out.push(...c.querySelectorAll(s));}return out;}
 querySelector(s){return this.querySelectorAll(s)[0]||null;}get lastElementChild(){return this.children.at(-1);}
 remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(c=>c!==this);}
}
const root=new E('main'),layer=new E('div'),head=new E('head'),body=new E('body');body.append(root,layer);
const document={head,body,documentElement:new E('html'),getElementById:id=>id==='ss14-root'?root:layer,createElement:t=>new E(t),createTextNode:t=>{const e=new E('#text');e.textContent=t;return e;},addEventListener(){}};
const context={window:{},document,location:{search:''},URLSearchParams,innerWidth:1920,innerHeight:1080,console};vm.createContext(context);
const base=path.resolve(__dirname,'..');for(const name of ['assets/ui/bundle.js','assets/ui/locale.js','assets/ui/layouts.js','ui-color.js','ui-port.js'])vm.runInContext(fs.readFileSync(path.join(base,name),'utf8'),context);
const api=context.window.SS14_UI_PORT,named=(p,n)=>p.querySelector(`[data-name="${n}"]`);
assert(root.querySelector('.main-menu'));assert.equal(named(root,'Logo').src,context.window.SS14_UI_ASSETS.logo);
assert.equal(named(root,'UsernameBox').value,'','no invented player identity');assert(named(root,'DirectConnectButton').disabled,'do not fake an implemented transport');
assert.deepEqual(Array.from(root.querySelectorAll('button'),b=>b.textContent),['Direct Connect','Changelog','Options','Quit']);
assert(!root.textContent.includes('Mykyta'));assert(!root.textContent.includes('Вернуть станцию'));assert(!root.querySelector('aside'));
named(root,'OptionsButton').onclick();assert.equal(named(layer,'CloseButton').querySelector('img').src,context.window.SS14_UI_ASSETS['nano-cross.svg.png']);assert.equal(named(layer,'WindowTitle').textContent,'Game Options');const tabs=layer.querySelector('.tab-strip');assert.equal(tabs.children.length,6);
assert.deepEqual(Array.from(tabs.children,b=>b.textContent),['General','Graphics','Controls','Audio','Accessibility','Admin']);
tabs.children[1].onclick();assert.equal(named(layer,'FullscreenCheckBox').querySelector('input').disabled,false);
assert(named(layer,'VSyncCheckBox').querySelector('input').disabled,'native renderer setting must not pretend to work');
tabs.children[4].onclick();assert.equal(named(layer,'ReducedMotionCheckBox').querySelector('input').disabled,false);
api.showHUD();assert(root.querySelector('.game-screen'));assert(!root.querySelector('.main-menu'));assert.equal(named(root,'HandContainer').children.length,2);
const original=context.window.SS14_INVENTORY_TEMPLATE;for(const g of ['MainHotbar','SecondHotbar'])assert.equal(root.querySelector(`[data-slot-group="${g}"]`).children.length,original.slots.filter(s=>s.slotGroup===g).length);
assert.equal(root.querySelector('.inventory-hotbar').children.length,9);assert(root.querySelector('.inventory-hotbar').hidden);
const toggle=root.querySelector('[data-slot="inventory"]');toggle.onclick();assert(!root.querySelector('.inventory-hotbar').hidden);
assert(root.querySelector('.chat-input-row').querySelector('input').disabled);assert.equal(root.querySelector('.chat-output').textContent,'');
assert.deepEqual(Array.from(api.unsupportedControls),[]);
const credits=JSON.parse(fs.readFileSync(path.join(base,'assets/ui/credits.json'),'utf8'));assert(credits.length>=49);assert(credits.every(c=>c.copyright&&c.license&&c.source&&c.sha256));assert(credits.some(c=>c.license.includes('-NC-')));assert(credits.filter(c=>c.key.startsWith('nano-')).every(c=>c.historicalGitBlob));
const {createHash}=require('node:crypto');
const assets=context.window.SS14_UI_ASSETS;
assert.deepEqual(credits.map(c=>c.key).sort(),Object.keys(assets).sort(),'each embedded asset must have exactly one credit');
for(const credit of credits){
 const url=assets[credit.key];
 assert.match(url,/^data:[^,]+;base64,/);
 const bytes=Buffer.from(url.slice(url.indexOf(',')+1),'base64');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),credit.sha256,credit.key);
 if(credit.key.startsWith('nano-')){
   const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
   assert.equal(hash,credit.historicalGitBlob,credit.key);
 }
}
const P=context.window.SS14_PALETTE;for(const h of ['#4f5376','#545562','#3c854a','#b62124','#a88b5e']){const rgb=P.fromHex(h),back=P.fromLab(P.toLab(rgb));back.forEach((v,i)=>assert(Math.abs(v-rgb[i])<1e-6,'original color space round trip'));}
assert(P.navy.element.every(x=>x>=0&&x<=1));assert(P.navy.background.every(x=>x>=0&&x<=1));
assert(root.querySelector('[data-name="EscapeButton"]').querySelector('img'),'original menu icon must be rendered');
console.log('PASS: original XAML controls/order, labels, tabs, implementation boundaries, inventory groups, no custom scenario/identity, HUD toggle, historical asset hashes, original palette math.');
