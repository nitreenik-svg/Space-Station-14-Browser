// Deterministic gameplay checks with a lightweight DOM adapter; no browser required.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),elements=new Map(),storage=new Map(),events={};
function element(){return {textContent:'',innerHTML:'',style:{},open:false,clientWidth:1000,clientHeight:700,scrollTop:0,scrollHeight:0,append(){},replaceChildren(){},addEventListener(){},getContext(){return new Proxy({createRadialGradient(){return {addColorStop(){}};}},{get:(obj,key)=>obj[key]||(()=>{})});},toDataURL(){return 'data:';},showModal(){this.open=true;},close(){this.open=false;}};}
const document={getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id);},createElement:element,createTextNode:t=>t,addEventListener:(t,f)=>events[t]=f};
class Image{set src(v){this._src=v;queueMicrotask(()=>this.onload?.());}get src(){return this._src;}}
const sandbox={document,Image,window:{addEventListener(){}},devicePixelRatio:1,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},requestAnimationFrame(){},console,location:{reload(){}},queueMicrotask};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(root,'assets/bundle.js'),'utf8'),sandbox);vm.runInContext(fs.readFileSync(path.join(root,'game.js'),'utf8'),sandbox);
setImmediate(()=>{const D=sandbox.window.SS14_DEBUG,S=D.state,find=type=>D.objects.find(o=>o.type===type),item=key=>D.objects.find(o=>o.type==='item'&&o.key===key);
function position(o){S.x=o.x;S.y=o.y+1;}
// Check path connectivity using actual collision detection, including circular player clearance.
function reachable(tx,ty){const start=[Math.floor(S.x),Math.floor(S.y)],q=[start],seen=new Set([start.join(',')]);for(let i=0;i<q.length;i++){const [x,y]=q[i];if(x===tx&&y===ty)return true;for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const nx=x+dx,ny=y+dy,k=nx+','+ny;if(!seen.has(k)&&!D.blocked(nx+.5,ny+.5)){seen.add(k);q.push([nx,ny]);}}}return false;}
assert(reachable(8,7),'initial engineering room must be accessible without tools');
assert(D.blocked(2.5,2.5),'walls must block movement');
position(item('screwdriver'));D.interact(item('screwdriver'));assert.equal(S.hand,'screwdriver');
D.interact(item('screwdriver'));assert.equal(S.bag.filter(Boolean).length,0,'picked items cannot be duplicated');
D.equip(0);assert.equal(S.hand,null);assert.equal(S.bag[0],'screwdriver');D.equip(0);
position(find('apc'));D.interact(find('apc'));assert.equal(S.powerStage,1);
position(item('cable'));D.interact(item('cable'));assert.equal(S.hand,'cable');assert.equal(S.bag[0],'screwdriver');
position(find('apc'));D.interact(find('apc'));assert.equal(S.powerStage,2);assert.equal(S.hand,null);
const medicalDoor=D.doors[1];position(medicalDoor);D.interact(medicalDoor);assert(medicalDoor.open);
assert(reachable(38,7),'medical breach must be reachable after door opened');
S.x=34.5;S.y=7.5;const oxy=S.oxygen;D.step(1);assert(S.oxygen<oxy,'damaged medical room consumes oxygen');
position(item('welder'));D.interact(item('welder'));position(find('breach'));D.interact(find('breach'));assert(S.sealed);
D.step(1);assert(S.oxygen>=oxy,'sealed room restores oxygen');
const commandDoor=D.doors[3];position(commandDoor);D.interact(commandDoor);assert(commandDoor.open);assert(reachable(37,25),'evacuation console must be reachable');
position(find('evac'));D.interact(find('evac'));assert(S.evac);assert(elements.get('modal').open);
D.save();const saved=JSON.parse(storage.get('ss14-browser-v1'));assert(saved.state.evac);assert(saved.state.sealed);assert.equal(saved.state.powerStage,2);
// Validate every frame lies inside its PNG atlas and every asset has explicit attribution.
const manifest=JSON.parse(fs.readFileSync(path.join(root,'assets/manifest.json'))),credits=JSON.parse(fs.readFileSync(path.join(root,'assets/credits.json')));assert.equal(credits.assets.length,17);
for(const [key,a]of Object.entries(manifest)){const png=fs.readFileSync(path.join(root,a.url)),w=png.readUInt32BE(16),h=png.readUInt32BE(20);for(const dirs of Object.values(a.states))for(const frames of dirs)for(const [x,y]of frames){assert(x>=0&&y>=0&&x+a.w<=w&&y+a.h<=h,key+' atlas bounds');}const c=credits.assets.find(c=>c.asset===key);assert(c?.copyright&&c?.license&&c?.source);assert(!c.license.includes('NC'));}
D.render(.016);assert.equal(elements.get('clock').textContent,'00:02');
console.log('PASS: accessibility, collision, inventory, no item duplication, power repair, doors, oxygen, welding, evacuation, save, render pipeline, frame bounds, attribution (17 assets).');});
