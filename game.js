'use strict';
const $=id=>document.getElementById(id), canvas=$('game'),ctx=canvas.getContext('2d');
const {manifest:M,credits:C}=window.SS14_ASSETS,images={},icons={};
const names={crowbar:'Лом',wrench:'Гаечный ключ',welder:'Сварочный аппарат',screwdriver:'Отвёртка',cable:'Моток кабеля',flashlight:'Фонарик'};
const itemStates={screwdriver:'screwdriver',cable:'coil-30',flashlight:'flashlight'};
const W=43,H=31,map=Array.from({length:H},()=>Array(W).fill(' ')),doors=[],objects=[];
const rooms=[{x:2,y:2,w:17,h:11,name:'Инженерный отсек',color:'#d1a14b'},{x:24,y:2,w:17,h:11,name:'Медицинский отсек',color:'#75bdb7'},{x:2,y:18,w:17,h:11,name:'Зона отдыха',color:'#96a975'},{x:24,y:18,w:17,h:11,name:'Командный отсек',color:'#7496cb'}];
function rect(x,y,w,h){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)map[j][i]=(i===x||j===y||i===x+w-1||j===y+h-1)?'#':'.';}
rect(18,8,7,16);rect(7,12,29,7);rooms.forEach(r=>rect(r.x,r.y,r.w,r.h));
function door(x,y){map[y][x]='.';doors.push({type:'door',name:'Шлюз',x:x+.5,y:y+.5,open:false,timer:0});}
door(10,12);door(32,12);door(10,18);door(32,18);
doors[0].open=true;
function obj(type,x,y,key,state,name){const o={id:objects.length,type,x:x+.5,y:y+.5,key,state,name};objects.push(o);return o;}
for(const [key,x,y] of [['crowbar',8,6],['screwdriver',10,6],['cable',12,6],['welder',14,6],['wrench',7,8],['flashlight',15,8]])obj('item',x,y,key,itemStates[key]||'icon',names[key]);
const apc=obj('apc',5,3,'computer','computer','Контроллер питания');
const breach=obj('breach',38,6,'wall','full','Пробоина в обшивке');map[6][38]='.';
const evac=obj('evac',37,24,'computer','computer','Консоль эвакуации');
obj('med',28,4,'computer','computer','Медицинская консоль');
obj('npc',5,23,'body','full','Алексей · инженер');obj('npc',34,7,'body','full','Ева · врач');
for(const [x,y] of [[5,5],[6,5],[11,5],[12,5],[28,5],[29,5],[7,22],[8,22],[9,22],[35,22],[36,22]])obj('furniture',x,y,'table','full','Стол');
for(const [x,y] of [[5,6],[11,6],[28,6],[7,23],[9,23],[35,23]])obj('furniture',x,y,'chair','chair','Стул');
for(const [x,y] of [[3,3],[17,3],[25,3],[39,3],[3,27],[17,27],[25,27],[39,27]])obj('plant',x,y,'plant','plant-01','Растение');
let S={x:21.5,y:15.5,dir:0,hp:100,oxygen:100,hand:null,bag:Array(6).fill(null),picked:[],dropped:[],powerStage:0,sealed:false,evac:false,time:0,light:false,logs:[]};
let scale=2,keys=new Set(),last=0,camera={x:S.x,y:S.y},hover=null,loaded=false,stars=[],lastUI=-1;
for(let i=0;i<350;i++)stars.push([Math.random()*4000-2000,Math.random()*3000-1500,Math.random()*.6+.15]);
function log(text){S.logs.push({t:S.time,text});S.logs=S.logs.slice(-35);updateUI();}
function clock(t){return `${Math.floor(t/60).toString().padStart(2,'0')}:${Math.floor(t%60).toString().padStart(2,'0')}`;}
function modal(html){$('modalContent').innerHTML=html;$('modal').showModal();keys.clear();}
function currentRoom(){return rooms.find(r=>S.x>r.x&&S.x<r.x+r.w&&S.y>r.y&&S.y<r.y+r.h);}
function activeObjects(){return objects.filter(o=>o.type!=='item'||!S.picked.includes(o.id)).concat(S.dropped);}
function near(){return activeObjects().concat(doors).filter(o=>Math.hypot(o.x-S.x,o.y-S.y)<1.65&&o.type!=='furniture'&&o.type!=='plant').sort((a,b)=>Math.hypot(a.x-S.x,a.y-S.y)-Math.hypot(b.x-S.x,b.y-S.y))[0];}
function blocked(x,y){for(const dx of [-.23,.23])for(const dy of [-.23,.23]){let tile=map[Math.floor(y+dy)]?.[Math.floor(x+dx)];if(!tile||tile===' '||tile==='#')return true;}
 return doors.some(d=>!d.open&&Math.abs(d.x-x)<.68&&Math.abs(d.y-y)<.68)||objects.some(o=>o.type==='furniture'&&o.key==='table'&&Math.abs(o.x-x)<.62&&Math.abs(o.y-y)<.62);}
function stash(){if(!S.hand)return;let i=S.bag.indexOf(null);if(i<0)return log('В рюкзаке нет свободного места.');S.bag[i]=S.hand;S.hand=null;updateUI();}
function equip(i){if(i<0||i>5)return;[S.bag[i],S.hand]=[S.hand,S.bag[i]];updateUI();}
function drop(){if(!S.hand)return;const offsets=[[0,.7],[0,-.7],[.7,0],[-.7,0]],d=offsets[S.dir];S.dropped.push({id:'drop-'+Date.now(),type:'item',x:S.x+d[0],y:S.y+d[1],key:S.hand,state:itemStates[S.hand]||'icon',name:names[S.hand]});log('На полу: '+names[S.hand]);S.hand=null;updateUI();}
function interact(target=near()){
 if(!target)return log('Рядом нет доступного объекта.');const o=target;if(o.type==='item'&&!activeObjects().includes(o)){hover=null;return;}if(Math.hypot(o.x-S.x,o.y-S.y)>1.7)return log('Подойди ближе к объекту.');
 if(o.type==='door'){if(o.open&&Math.hypot(o.x-S.x,o.y-S.y)<.8)return log('Отойди от шлюза, прежде чем закрыть его.');if(S.powerStage<2&&S.hand!=='crowbar')return log('Нет питания. Возьми лом, чтобы открыть шлюз вручную.');o.open=!o.open;o.timer=4;log(o.open?'Шлюз открыт.':'Шлюз закрыт.');}
 if(o.type==='item'){if(S.hand){let i=S.bag.indexOf(null);if(i<0)return log('Руки и рюкзак заняты.');S.bag[i]=S.hand;}S.hand=o.key;if(typeof o.id==='number')S.picked.push(o.id);else S.dropped=S.dropped.filter(d=>d.id!==o.id);log('В руке: '+o.name+'. X — убрать, Q — бросить.');}
 if(o.type==='apc'){if(S.powerStage===0){if(S.hand!=='screwdriver')return log('Панель закрыта: нужна отвёртка.');S.powerStage=1;log('Панель контроллера открыта. Требуется заменить кабель.');}else if(S.powerStage===1){if(S.hand!=='cable')return log('Нужен моток кабеля. Он лежит в инженерном отсеке.');S.hand=null;S.powerStage=2;log('Кабель заменён. Основное питание восстановлено!');}else log('Контроллер работает. Напряжение в норме.');}
 if(o.type==='breach'){if(S.sealed)return log('Обшивка герметична.');if(S.hand!=='welder')return log('Для ремонта обшивки нужен сварочный аппарат.');S.sealed=true;log('Пробоина заварена. Давление в медицинском отсеке восстанавливается.');}
 if(o.type==='evac'){if(S.powerStage<2||!S.sealed)return log('Эвакуация заблокирована: восстанови питание и герметичность.');if(!S.evac){S.evac=true;log('Эвакуационный шаттл вызван. Смена завершена.');modal('<h2>Станция снова в строю.</h2><p>Питание восстановлено, пробоина заварена, экипаж готов к эвакуации.</p><p class="success">Смена завершена за '+clock(S.time)+'.</p><p>Можно продолжить исследовать сектор или начать новую смену.</p>');}else log('Шаттл уже вызван. Смена завершена.');}
 if(o.type==='med'){S.hp=100;S.oxygen=100;log('Медицинская консоль: оказана первая помощь.');}
 if(o.type==='npc')log(o.name+': '+(o.name.startsWith('Ева')?'В обшивке дыра. Возьми сварку у инженеров. Медицинская консоль восстановит здоровье.':'Начни с инструментов на полу. Отвёрткой открой контроллер у северной стены, затем вставь кабель. Без питания шлюзы открываются ломом.'));
 updateUI();
}
function updateUI(){
 $('inventory').replaceChildren(...S.bag.map((key,i)=>{const b=document.createElement('button');b.className='slot';b.title=key?names[key]:'Пустая ячейка';b.innerHTML='<span>'+(i+1)+'</span>';if(key&&icons[key]){let img=new Image();img.src=icons[key];b.append(img);}b.onclick=()=>equip(i);return b;}));
 $('hand').textContent=S.hand?names[S.hand]:'Пустая рука';
 $('objectives').innerHTML=[[S.powerStage===2,'Восстановить питание'],[S.sealed,'Заварить пробоину'],[S.evac,'Вызвать эвакуацию']].map(([done,text])=>'<div class="objective '+(done?'done':'')+'"><span>'+(done?'✓':'○')+'</span>'+text+'</div>').join('');
 $('log').replaceChildren(...S.logs.map(l=>{const p=document.createElement('p'),t=document.createElement('time');t.textContent=clock(l.t)+' / ';p.append(t,document.createTextNode(l.text));return p;}));$('log').scrollTop=$('log').scrollHeight;
 $('power').textContent=S.powerStage===2?'ПИТАНИЕ: В НОРМЕ':'ПИТАНИЕ: АВАРИЙНОЕ';
}
function sprite(key,state,x,y,dir=0,time=0,tint=null){const a=M[key];if(!a||!images[key])return;let frames=a.states[state];if(!frames)frames=a.states[Object.keys(a.states)[0]];frames=frames[dir%frames.length];let total=frames.reduce((v,f)=>v+f[2],0),t=time%total,frame=frames[0];for(const f of frames){frame=f;t-=f[2];if(t<0)break;}const [sx,sy]=frame;ctx.drawImage(images[key],sx,sy,a.w,a.h,x-a.w/2,y-a.h/2,a.w,a.h);}
function person(x,y,dir,walking=false,npc=false){ctx.save();ctx.translate(x,y);if(walking)ctx.translate(0,Math.sin(S.time*15)*.7);for(const part of ['l_leg','r_leg','l_foot','r_foot','torso_m','l_arm','r_arm','l_hand','r_hand','head_m'])sprite('body',part,0,0,dir);sprite('uniform','equipped-INNERCLOTHING',0,0,dir);sprite('boots','equipped-FEET',0,0,dir);sprite('hair','bedhead',0,0,dir);if(!npc&&S.hand)sprite(S.hand,'inhand-right',0,0,dir);ctx.restore();}
function render(dt){
 const dpr=Math.min(devicePixelRatio||1,2),bw=Math.round(canvas.clientWidth*dpr),bh=Math.round(canvas.clientHeight*dpr);if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#050b12';ctx.fillRect(0,0,bw/dpr,bh/dpr);ctx.imageSmoothingEnabled=false;
 const cw=bw/dpr,ch=bh/dpr;camera.x+=(S.x-camera.x)*Math.min(1,dt*8);camera.y+=(S.y-camera.y)*Math.min(1,dt*8);
 for(const [sx,sy,a]of stars){ctx.fillStyle=`rgba(160,191,217,${a})`;ctx.fillRect(((sx-camera.x*8)%cw+cw)%cw,((sy-camera.y*8)%ch+ch)%ch,1,1);}
 ctx.save();ctx.translate(cw/2-camera.x*32*scale,ch/2-camera.y*32*scale);ctx.scale(scale,scale);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let t=map[y][x];if(t===' ')continue;let px=x*32,py=y*32;
 if(t==='#'){ctx.fillStyle='#242c35';ctx.fillRect(px,py,32,32);sprite('wall','full',px+16,py+16);}else{ctx.drawImage(images.floor,0,0,32,32,px,py,32,32);if((x+y)%2===0){ctx.fillStyle='#050b1310';ctx.fillRect(px,py,32,32);}}
 }
 // Department guide stripes are new graphics drawn over the original floor.
 for(const r of rooms){ctx.fillStyle=r.color+'66';ctx.fillRect((r.x+1)*32,(r.y+r.h-2)*32+28,(r.w-2)*32,3);ctx.fillStyle=r.color;ctx.font='5px monospace';ctx.fillText(r.name.toUpperCase(),(r.x+2)*32,(r.y+r.h-2)*32+22);}
 for(const d of doors)sprite('door',d.open?'open':'closed',d.x*32,d.y*32,0,S.time);
 const visible=activeObjects().slice().sort((a,b)=>a.y-b.y);
 for(const o of visible){let x=o.x*32,y=o.y*32;if(o.type==='npc')person(x,y,0,false,true);else if(o.type==='breach'&&!S.sealed){ctx.fillStyle='#02050b';ctx.fillRect(x-16,y-16,32,32);ctx.strokeStyle='#ec704b';ctx.strokeRect(x-13,y-13,26,26);ctx.fillStyle='#f89065';ctx.font='15px monospace';ctx.fillText('!',x-4,y+5);}else sprite(o.key,o.state,x,y,0,S.time);
 if(['apc','evac','med'].includes(o.type)){ctx.fillStyle=o.type==='apc'&&S.powerStage<2?'#fa9858':'#68e6bd';ctx.fillRect(x-8,y-10,15,9);ctx.fillStyle='#152c36';ctx.fillRect(x-6,y-8,9,1);}}
 ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(S.x*32,S.y*32+12,9,3,0,0,Math.PI*2);ctx.fill();person(S.x*32,S.y*32,S.dir,keys.size>0);
 let n=near();if(n){ctx.strokeStyle='#efbd72';ctx.lineWidth=1/scale;ctx.strokeRect(n.x*32-16,n.y*32-16,32,32);}
 if(hover){ctx.strokeStyle='#a1d6ee';ctx.lineWidth=1/scale;ctx.strokeRect(hover.x*32-16,hover.y*32-16,32,32);}
 ctx.restore();
 const r=currentRoom();if(S.powerStage<2){ctx.fillStyle='#02071355';ctx.fillRect(0,0,cw,ch);if(S.light){let g=ctx.createRadialGradient(cw/2,ch/2,10,cw/2,ch/2,200);g.addColorStop(0,'#fdf2be20');g.addColorStop(1,'#fdf2be00');ctx.fillStyle=g;ctx.fillRect(0,0,cw,ch);}}
 $('area').textContent=r?r.name:'Центральный коридор';$('health').textContent=Math.ceil(S.hp);$('oxygen').textContent=Math.ceil(S.oxygen)+'%';$('clock').textContent=clock(S.time);
 $('prompt').style.display=n?'block':'none';if(n)$('prompt').textContent='[ E ] '+n.name+(n.type==='item'?' · взять':n.type==='door'?' · открыть / закрыть':' · взаимодействовать');
}
function step(dt){if(!loaded||$('modal').open)return;S.time+=dt;
 let dx=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),dy=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);
 if(dx||dy){let l=Math.hypot(dx,dy),speed=keys.has('ShiftLeft')?4.5:3;dx=dx/l*speed*dt;dy=dy/l*speed*dt;S.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?2:3):(dy>0?0:1);if(!blocked(S.x+dx,S.y))S.x+=dx;if(!blocked(S.x,S.y+dy))S.y+=dy;}
 for(const d of doors)if(d.open&&S.powerStage===2){d.timer-=dt;if(d.timer<=0&&Math.hypot(d.x-S.x,d.y-S.y)>1.3)d.open=false;}
 const r=currentRoom(),danger=r?.name==='Медицинский отсек'&&!S.sealed;
 S.oxygen=Math.max(0,Math.min(100,S.oxygen+(danger?-5:12)*dt));if(S.oxygen<15)S.hp=Math.max(0,S.hp-dt*3);
 if(S.hp<=0){S.x=21.5;S.y=15.5;S.hp=65;S.oxygen=100;log('Аварийный дрон доставил тебя в коридор. Нужна медицинская помощь.');}
 if(Math.floor(S.time/30)>lastUI){lastUI=Math.floor(S.time/30);save(true);}
}
function save(auto=false){try{localStorage.setItem('ss14-browser-v1',JSON.stringify({version:1,state:S,doors:doors.map(d=>d.open)}));$('saveStatus').textContent=(auto?'Автосохранение':'Сохранено')+' · '+clock(S.time);}catch{$('saveStatus').textContent='Сохранение недоступно в этом браузере';}}
function restore(){try{const data=JSON.parse(localStorage.getItem('ss14-browser-v1'));if(data?.version!==1)return;const q=data.state;if(!Number.isFinite(q.x)||!Number.isFinite(q.y)||!Array.isArray(q.bag)||q.bag.length!==6||!Array.isArray(q.logs)||!Array.isArray(q.picked)||!Array.isArray(q.dropped))return;const valid=k=>k===null||Object.hasOwn(names,k);if(!valid(q.hand)||!q.bag.every(valid))return;S={...S,...q};doors.forEach((d,i)=>{d.open=!!data.doors?.[i];d.timer=4;});camera={x:S.x,y:S.y};}catch{}}
document.addEventListener('keydown',e=>{if($('modal').open)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Tab'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.repeat)return;if(e.code==='KeyE')interact(hover&&Math.hypot(hover.x-S.x,hover.y-S.y)<1.7?hover:near());if(e.code==='KeyQ')drop();if(e.code==='KeyX')stash();if(/^Digit[1-6]$/.test(e.code))equip(Number(e.code.slice(-1))-1);if(e.code==='KeyF'){let n=hover||near();log(n?n.name+(n.type==='item'?' — инструмент. Подойди и нажми E.':n.type==='breach'?' — повреждённая обшивка. Нужна сварка.':' — объект станции.'):'Рядом ничего интересного.');}if(e.code==='KeyL'&&[S.hand,...S.bag].includes('flashlight')){S.light=!S.light;log(S.light?'Фонарик включён.':'Фонарик выключен.');}});
document.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
canvas.addEventListener('click',e=>{canvas.focus();const b=canvas.getBoundingClientRect(),x=((e.clientX-b.left-b.width/2)/scale+camera.x*32)/32,y=((e.clientY-b.top-b.height/2)/scale+camera.y*32)/32;hover=activeObjects().concat(doors).find(o=>Math.hypot(o.x-x,o.y-y)<.7)||null;if(hover)log(hover.name+' · подойди и нажми E.');});
$('hand').onclick=stash;$('save').onclick=()=>save();$('reset').onclick=()=>modal('<h2>Начать новую смену?</h2><p>Текущее сохранение будет заменено.</p><button id="confirmReset">Начать заново</button>');
$('modal').addEventListener('click',e=>{if(e.target.id==='confirmReset'){try{localStorage.removeItem('ss14-browser-v1');}catch{}location.reload();}});
$('closeModal').onclick=()=>$('modal').close();$('zoomIn').onclick=()=>{scale=Math.min(3,scale+.25);$('zoomValue').textContent=Math.round(scale*100)+'%';};$('zoomOut').onclick=()=>{scale=Math.max(1,scale-.25);$('zoomValue').textContent=Math.round(scale*100)+'%';};
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function licenseURL(id){return id==='CC0-1.0'?'https://creativecommons.org/publicdomain/zero/1.0/':'https://creativecommons.org/licenses/'+id.replace('CC-','').replace(/-(\d)/,'/$1').toLowerCase()+'/';}
$('creditsButton').onclick=()=>modal('<h2>Авторы и лицензии</h2><p>Неофициальная самостоятельная адаптация. Space Wizards и авторы ресурсов не заявляли о поддержке этого проекта. Код браузерной версии — MIT. Каждый оригинальный ресурс сохраняет собственную лицензию.</p><p>Атласы преобразованы из RSIC в PNG; оригиналы и метаданные приложены. Изменённая графика сохраняет исходную лицензию ShareAlike. Полные сведения: <a href="assets/credits.json">credits.json</a> · <a href="LICENSES.md">LICENSES.md</a>.</p>'+C.assets.map(a=>'<div class="credit"><b>'+escapeHTML(a.asset)+' · '+escapeHTML(a.path)+'</b><p>'+escapeHTML(a.copyright)+'</p><a target="_blank" rel="noopener" href="'+licenseURL(a.license)+'">'+escapeHTML(a.license)+'</a><p>'+escapeHTML(a.source)+'</p><p>Изменения: '+escapeHTML(a.changes)+'</p></div>').join(''));
async function boot(){await Promise.all(Object.entries(M).map(async([k,a])=>{images[k]=await load(a.url);}));images.floor=await load(window.SS14_ASSETS.floor);for(const key of Object.keys(names)){const a=M[key],f=(a.states[itemStates[key]||'icon']||Object.values(a.states)[0])[0][0],c=document.createElement('canvas');c.width=a.w;c.height=a.h;c.getContext('2d').drawImage(images[key],f[0],f[1],a.w,a.h,0,0,a.w,a.h);icons[key]=c.toDataURL();}restore();loaded=true;if(!S.logs.length)log('Добро пожаловать на смену. Инженерный отсек — сверху слева. Найди лом и инструменты на полу.');updateUI();requestAnimationFrame(loop);}
function load(url){return new Promise((resolve,reject)=>{let im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('Не удалось загрузить '+url));im.src=url;});}
function loop(t){let dt=Math.min((t-last)/1000||0,.05);last=t;step(dt);render(dt);requestAnimationFrame(loop);}
window.SS14_DEBUG={get state(){return S;},map,doors,objects,interact,blocked,equip,step,save,restore,render};
boot().catch(e=>{modal('<h2>Ошибка загрузки</h2><p>'+escapeHTML(e.message)+'</p><p>Запусти START.bat или открой игру через локальный сервер.</p>');console.error(e);});
