'use strict';
/* Browser compatibility layer for the upstream XAML controls retained in upstream-ui/.
   Layout, control order and localization are read from those source files.
   This does not emulate a connected server or claim unported controls work. */
const UI=window.SS14_UI_ASSETS, FT={...window.SS14_LOCALE,...window.SS14_GUIDE?.strings}, SOURCES=window.SS14_UI_SOURCES;
const root=document.getElementById('ss14-root'), windows=document.getElementById('window-layer');
const paths={main:'Content.Client/MainMenu/UI/MainMenuControl.xaml',escape:'Content.Client/Options/UI/EscapeMenu.xaml',options:'Content.Client/Options/UI/OptionsMenu.xaml'};
const fonts=document.createElement('style');fonts.textContent=`@font-face{font-family:NotoSS14;src:url('${UI.font}')}@font-face{font-family:NotoSS14;font-weight:700;src:url('${UI['font-bold']}')}@font-face{font-family:BoxfontSS14;src:url('${UI['font-title']}')}`;document.head.append(fonts);
const themeValues={};
for(const [name,key]of Object.entries({'nt-button':'nano-button.svg.96dpi.png','nt-open-left':'button-open-left','nt-open-right':'button-open-right','nt-open-both':'button-open-both','nt-window-header':'nano-window_header.png','nt-window-background':'nano-window_background.png','nt-lineedit':'nano-lineedit.png','nt-checkbox-on':'nano-checkbox_checked.svg.96dpi.png','nt-checkbox-off':'nano-checkbox_unchecked.svg.96dpi.png','nt-slider-fill':'nano-slider_fill.svg.96dpi.png','nt-slider-outline':'nano-slider_outline.svg.96dpi.png','nt-slider-grabber':'nano-slider_grabber.svg.96dpi.png','nt-tabs':'nano-tabcontainer_panel.png','nt-stripe':'nano-stripeback.svg.96dpi.png'})){if(UI[key])themeValues['--'+name]=`url('${UI[key]}')`;}
const P=window.SS14_PALETTE;
for(const [key,value]of Object.entries({'--element':P.navy.element,'--hover':P.navy.hover,'--pressed':P.green.pressed,'--disabled':P.navy.disabled,'--panel':P.slate.background,'--panel-dark':P.slate.backgroundDark,'--negative':P.red.element,'--negative-hover':P.red.hover,'--negative-pressed':P.red.pressed,'--gold':P.gold.text})){themeValues[key]=P.css(value);}
const textureStyle=document.createElement('style');textureStyle.textContent=':root{'+Object.entries(themeValues).map(([k,v])=>k+':'+v).join(';')+'}';document.head.append(textureStyle);
function loc(value=''){const m=value.match(/^\{Loc\s+'?([\w-]+)'?\s*\}$/);return m?(FT[m[1]]??m[1]):value;}
function lookup(key){return FT[key]??key;}
function xml(path){const data=window.SS14_UI_LAYOUTS[path];if(!data)throw Error('Missing upstream layout: '+path);function wrap(n){return {localName:n.type,getAttribute:key=>n.attributes[key]??null,children:n.children.map(wrap)};}return wrap(data);}
function el(tag,cls){const n=document.createElement(tag);if(cls)n.className=cls;return n;}
function button(text,action){const b=el('button');b.textContent=text;if(action)b.onclick=action;return b;}
const unsupported=new Set();
function renderNode(node,parentOrientation='Vertical'){
 const type=node.localName,a=name=>node.getAttribute(name);let n;
 switch(type){
 case 'Button':n=button(loc(a('Text')||''));break;
 case 'TextureButton':n=button('');if(a('Name')==='CloseButton'){const image=el('img');image.src=UI['nano-cross.svg.png'];image.alt='';n.append(image);n.setAttribute('aria-label','Close');}break;
 case 'ChangelogButton':n=button(lookup('changelog-button'));break;
 case 'CheckBox':n=el('label','x-check');{const i=el('input');i.type='checkbox';i.disabled=true;n.append(i,document.createTextNode(loc(a('Text')||'')));}break;
 case 'LineEdit':n=el('input','x-lineedit');n.value=a('Text')||'';n.placeholder=loc(a('PlaceHolder')||'');n.setAttribute('aria-label',loc(a('PlaceHolder')||a('Name')||''));break;
 case 'Label':n=el('span','x-label');n.textContent=loc(a('Text')||'');break;
 case 'TextureRect':n=el('img');n.alt='';break;
 case 'ParallaxControl':{
   n=el('div','parallax');
   const tile=el('img');
   tile.onload=()=>{
     const width=tile.naturalWidth*Number(a('ScaleX')||1);
     const height=tile.naturalHeight*Number(a('ScaleY')||1);
     n.style.backgroundSize=width+'px '+height+'px';
     // Each axis loops at a whole tile boundary, even at different speeds.
     for(const [axis,size] of [['X',width],['Y',height]]){
       const speed=Number(a('Speed'+axis));
       if(!speed)continue;
       n.style.setProperty('--offset-'+axis.toLowerCase(),Math.sign(speed)*size+'px');
       n.style.setProperty('--duration-'+axis.toLowerCase(),size/Math.abs(speed)+'s');
     }
   };
   tile.src=UI.parallax;
   n.style.backgroundImage=`url('${UI.parallax}')`;
   break;
 }
 case 'FancyTree':n=el('div','guide-tree');break;
 case 'SplitContainer':n=el('div','x-box horizontal guide-split');break;
 case 'GridContainer':n=el('div','x-grid');n.style.gridTemplateColumns=`repeat(${a('Columns')||2},auto)`;break;
 case 'BoxContainer':n=el('div','x-box '+(a('Orientation')==='Vertical'?'vertical':'horizontal'));break;
 case 'PanelContainer':n=el('div','x-panel');break;
 case 'ScrollContainer':n=el('div','x-scroll');break;
 case 'Separator':n=el('div','LowDivider');break;
 case 'OptionDropDown':case 'OptionSlider':case 'OptionIntInput':case 'OptionColorSlider':
 n=el('label','x-option');{const title=el('span');title.textContent=loc(a('Title')||'');n.append(title);const i=el(type==='OptionDropDown'?'select':'input');if(type!=='OptionDropDown')i.type=type==='OptionIntInput'?'number':'range';i.disabled=true;i.setAttribute('aria-label',title.textContent||a('Name')||'');n.append(i);}break;
 case 'OptionsTabControlRow':n=el('div','options-row');for(const key of ['ui-options-default','ui-options-reset-all','ui-options-apply']){const b=button(lookup(key));b.disabled=true;n.append(b);}break;
 case 'VoteCallMenuButton':n=button(lookup('ui-vote-menu-button'));n.disabled=true;break;
 default:n=el('div','x-control');if(!['FancyWindow','Control','GraphicsTab','MiscTab','MainMenuControl','EscapeMenu','DefaultWindow','StripeBack'].includes(type))unsupported.add(type);
 }
 if(a('Name'))n.dataset.name=a('Name');if(a('StyleIdentifier'))n.dataset.styleid=a('StyleIdentifier');
 if(a('StyleClasses'))n.classList.add(...a('StyleClasses').split(/\s+/).filter(Boolean));
 if(a('ToolTip'))n.title=loc(a('ToolTip'));
 const margin=a('Margin');if(margin){const m=margin.trim().split(/\s+/);const css=m.length===4?[m[1],m[2],m[3],m[0]]:m.length===2?[m[1],m[0]]:m;n.style.margin=css.map(v=>v+'px').join(' ');}
 if(a('SeparationOverride'))n.style.gap=a('SeparationOverride')+'px';
 if(a('MinWidth'))n.style.minWidth=a('MinWidth')+'px';if(a('MinHeight'))n.style.minHeight=a('MinHeight')+'px';
 if(a('MaxWidth'))n.style.maxWidth=a('MaxWidth')+'px';if(a('MaxHeight'))n.style.maxHeight=a('MaxHeight')+'px';
 if(a('SetSize')){const [w,h]=a('SetSize').split(/\s+/);n.style.width=w+'px';n.style.height=h+'px';}
 if(a('SetWidth'))n.style.width=a('SetWidth')+'px';if(a('SetHeight'))n.style.height=a('SetHeight')+'px';
 const min=a('MinSize')?.split(' ');if(min){n.style.minWidth=min[0]+'px';n.style.minHeight=min[1]+'px';}
 if(a('Visible')?.toLowerCase()==='false')n.hidden=true;
 if(a('Disabled')?.toLowerCase()==='true')n.disabled=true;
 const horizontal=parentOrientation==='Horizontal';
 if(a(horizontal?'HorizontalExpand':'VerticalExpand')?.toLowerCase()==='true')n.style.flexGrow='1';
 if(a(horizontal?'VerticalExpand':'HorizontalExpand')?.toLowerCase()==='true')n.style.alignSelf='stretch';
 const alignment=a(horizontal?'VerticalAlignment':'HorizontalAlignment');
 if(alignment==='Center')n.style.alignSelf='center';if(alignment==='Left'||alignment==='Top')n.style.alignSelf='flex-start';if(alignment==='Right'||alignment==='Bottom')n.style.alignSelf='flex-end';
 if(!['Button','CheckBox','LineEdit','Label','TextureRect','ParallaxControl','OptionDropDown','OptionSlider','OptionIntInput','OptionColorSlider','OptionsTabControlRow'].includes(type))for(const child of node.children){if(child.localName.includes('.'))continue;n.append(renderNode(child,a('Orientation')||'Horizontal'));}
 return n;
}
function named(container,name){return container.querySelector(`[data-name="${name}"]`);}
function dragWindow(w,header){header.onpointerdown=e=>{if(e.target.closest('button'))return;const r=w.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;w.style.transform='none';w.style.left=r.left+'px';w.style.top=r.top+'px';header.setPointerCapture(e.pointerId);header.onpointermove=ev=>{w.style.left=Math.max(0,Math.min(innerWidth-w.offsetWidth,ev.clientX-dx))+'px';w.style.top=Math.max(0,Math.min(innerHeight-27,ev.clientY-dy))+'px';};header.onpointerup=()=>{header.onpointermove=null;header.releasePointerCapture(e.pointerId);};};}
function openWindow(title,body,cls=''){const w=el('section','nano-window '+cls);w.setAttribute('role','dialog');w.setAttribute('aria-label',title);const frame=renderNode(xml('Content.Client/UserInterface/Controls/FancyWindow.xaml'));frame.classList.add('fancy-window-frame');named(frame,'WindowTitle').textContent=title;named(frame,'CloseButton').onclick=()=>w.remove();const b=named(frame,'ContentsContainer');b.classList.add('window-body');b.append(body);w.append(frame);windows.append(w);dragWindow(w,named(frame,'WindowHeader').parentElement);return w;}
function openGuidebook(){
 const old=windows.querySelector('.guide-window');
 if(old){old.remove();return;}
 const {entries,roots,keys}=window.SS14_GUIDE;
 const layout=xml('Content.Client/Guidebook/Controls/GuidebookWindow.xaml');
 const body=renderNode(layout.children[0]);
 const w=openWindow(loc(layout.getAttribute('Title')),body,'guide-window');
 const [width,height]=layout.getAttribute('SetSize').split(' ');
 w.style.width=width+'px';w.style.height=height+'px';
 const tree=named(body,'Tree'),out=named(body,'EntryContainer'),scroll=named(body,'Scroll');
 const back=named(body,'BackButton'),forward=named(body,'ForwardButton');
 const history=[],nodes=new Map(),targets=new Map();
 let pos=-1;
 const normalize=s=>s.replace(/\s/g,'').toLowerCase();
 for(const id of Object.keys(entries))targets.set(normalize(id),id);
 // The pinned document links to AirVents, while the entry ID is singular.
 if(entries.AirVent&&!entries.AirVents)targets.set('airvents','AirVent');
 function branch(id,parent){
   const entry=entries[id];
   if(!entry||nodes.has(id))return;
   const row=el('div','guide-row'),children=el('div','guide-children');
   const select=button(lookup(entry.name),()=>visit(id));
   select.dataset.guide=id;
   nodes.set(id,select);
   if(entry.children?.length){
     const expand=button('▶',()=>{children.hidden=!children.hidden;expand.textContent=children.hidden?'▶':'▼';});
     expand.setAttribute('aria-label',lookup(entry.name));children.hidden=true;row.append(expand);
   }
   row.append(select);parent.append(row,children);
   for(const child of entry.children||[])branch(child,children);
 }
 for(const id of [...roots].sort((a,b)=>(entries[a].priority??0)-(entries[b].priority??0)||
    lookup(entries[a].name).localeCompare(lookup(entries[b].name),'en')))branch(id,tree);
 function rich(node,text){
   const stack=[node];
   for(const part of text.split(/(\[\/?(?:bolditalic|bold|italic|color|keybind|textlink|protodata)\b[^\]]*\])/gi)){
     const parent=stack.at(-1),tag=part.match(/^\[(\/?)(\w+)(.*)\]$/);
     if(!tag){parent.append(part.replace(/\\([\[\]])/g,'$1'));continue;}
     if(tag[1]){if(stack.length>1)stack.pop();continue;}
     const value=tag[3].match(/^="([^"]*)"/)?.[1];
     if(tag[2]==='keybind'){parent.append(keys[value]||value||'');continue;}
     if(tag[2]==='textlink'){
       const target=targets.get(normalize(tag[3].match(/link="([^"]+)"/)?.[1]||''));
       parent.append(target?button(value,()=>visit(target)):value||'');continue;
     }
     if(tag[2]==='protodata'){unsupported.add('protodata');continue;}
     const span=el('span');
     if(tag[2].includes('bold'))span.style.fontWeight='bold';
     if(tag[2].includes('italic'))span.style.fontStyle='italic';
     if(tag[2]==='color')span.style.color=tag[3].slice(1).replace(/"/g,'');
     parent.append(span);stack.push(span);
   }
 }
 function display(){
   const {id,offset}=history[pos];
   for(const [key,b] of nodes)b.setAttribute('aria-current',String(key===id));
   back.disabled=pos===0;forward.disabled=pos===history.length-1;
   named(body,'Placeholder').hidden=true;out.hidden=false;out.replaceChildren();
   const text=entries[id].markup.replace(/<!--[\s\S]*?-->/g,'').replace(/<\/?([A-Z]\w*)\b[^>]*>/g,(_,type)=>{
     if(!['Document','Box','Table'].includes(type))unsupported.add(type);
     return '\n\n';
   });
   for(const line of text.split(/\n\s*\n|\n(?=\s*(?:#{1,3}|-)\s)|(?<=^#{1,3} .+)\n/m)){
     const s=line.trim().replace(/\s*\n\s*/g,' ');
     if(!s)continue;
     const heading=s.match(/^(#{1,3})\s+/);
     const p=el(heading?'h'+heading[1].length:'p');
     rich(p,s.replace(/^#{1,3}\s+/,'').replace(/^-\s+/,'• '));out.append(p);
   }
   scroll.scrollTop=offset;
 }
 function save(){if(pos>=0)history[pos].offset=scroll.scrollTop;}
 function visit(id){save();history.splice(++pos,Infinity,{id,offset:0});display();}
 back.onclick=()=>{if(pos>0){save();pos--;display();}};
 forward.onclick=()=>{if(pos+1<history.length){save();pos++;display();}};
}
function handleBinding(e){
 const keys=window.SS14_GUIDE?.keys;
 if(!keys||e.repeat||e.isComposing||e.metaKey)return;
 const key=e.code.replace(/^Key([A-Z])$/,'$1').replace(/^Numpad(\d)$/,'NumpadNum$1');
 const chord=[e.ctrlKey&&'Control',e.altKey&&'Alt',e.shiftKey&&'Shift',key].filter(Boolean).join('+');
 if(chord===keys.WindowCloseAll){windows.replaceChildren();e.preventDefault();return;}
 if(chord===keys.CloseModals&&windows.children.length){
   windows.lastElementChild.remove();e.preventDefault();return;
 }
 if(!root.querySelector('.game-screen')||e.target.closest('input,textarea,select,[contenteditable]'))return;
 if(chord===keys.OpenGuidebook)openGuidebook();
 else if(chord===keys.ShowEscapeMenu||chord===keys.CloseModals)openEscape();
 else if(chord===keys.OpenInventoryMenu)root.querySelector('[data-slot="inventory"]').click();
 else if(chord===keys.SwapHands||chord===keys.SwapHandsReverse){
   const hands=[...named(root,'HandContainer').children];
   const from=hands.findIndex(hand=>hand.getAttribute('aria-pressed')==='true');
   const step=chord===keys.SwapHands?1:-1;
   hands[(Math.max(from,0)+step+hands.length)%hands.length]?.click();
 }else return;
 e.preventDefault();
}
function showMainMenu(){windows.replaceChildren();root.replaceChildren();const n=renderNode(xml(paths.main));n.classList.add('main-menu');root.append(n);named(n,'Logo').src=UI.logo;named(n,'UsernameBox').value='';
 named(n,'OptionsButton').onclick=openOptions;named(n,'ChangelogButton').disabled=true;
 // UDP transport and SS14 authentication are not implemented in this browser client.
 // Do not pretend that Direct Connect entered a real game or send credentials anywhere.
 named(n,'DirectConnectButton').disabled=true;named(n,'QuitButton').onclick=()=>{root.replaceChildren();};
 document.title='Space Station 14';
}
function openOptions(){const body=el('div'),strip=el('div','tab-strip'),content=el('div','options-content');body.append(strip,content);
 const layout=xml(paths.options);
 const labels={MiscTab:'misc',GraphicsTab:'graphics',KeyRebindTab:'controls',AudioTab:'audio',AccessibilityTab:'accessibility',AdminOptionsTab:'admin'};
 const configs=layout.children.find(n=>n.getAttribute('Name')==='Tabs').children.map(tab=>[tab.localName,'ui-options-tab-'+labels[tab.localName]]);
 function activate(name,b){for(const other of strip.children)other.setAttribute('aria-selected',String(other===b));const p='Content.Client/Options/UI/Tabs/'+name+'.xaml';content.replaceChildren(renderNode(xml(p)));bindImplementedOptions(content);}
 for(const [name,key]of configs){const b=button(lookup(key),()=>activate(name,b));b.setAttribute('role','tab');strip.append(b);}
 const w=openWindow(loc(layout.getAttribute('Title')),body,'options-window');
 const [width,height]=layout.getAttribute('MinSize').split(/\s+/);
 w.style.width=width+'px';w.style.height=height+'px';
 activate(configs[0][0],strip.children[0]);}
function bindImplementedOptions(container){const fullscreen=named(container,'FullscreenCheckBox')?.querySelector('input');if(fullscreen){fullscreen.disabled=false;fullscreen.checked=!!document.fullscreenElement;fullscreen.onchange=async()=>{try{if(fullscreen.checked)await document.documentElement.requestFullscreen();else await document.exitFullscreen();}catch{fullscreen.checked=!!document.fullscreenElement;}};}
 const motion=named(container,'ReducedMotionCheckBox')?.querySelector('input');if(motion){motion.disabled=false;motion.checked=document.body.classList.contains('no-motion');motion.onchange=()=>document.body.classList.toggle('no-motion',motion.checked);}}
function openEscape(){if(windows.children.length){windows.lastElementChild.remove();return;}const n=renderNode(xml(paths.escape));const w=openWindow(lookup('ui-escape-title'),n);for(const b of n.querySelectorAll('button'))b.disabled=true;
 const options=named(n,'OptionsButton');options.disabled=false;options.onclick=()=>{w.remove();openOptions();};const disconnect=named(n,'DisconnectButton');disconnect.disabled=false;disconnect.onclick=showMainMenu;const quit=named(n,'QuitButton');quit.disabled=false;quit.onclick=()=>{root.replaceChildren();windows.replaceChildren();};}
function slot(texture,name){const b=button('',null);b.className='slot';b.dataset.slot=name;b.setAttribute('aria-label',name);const image=el('img');image.src=UI[texture];image.alt='';b.append(image);return b;}
// Only real hand/equipment state may be supplied by a future game/transport adapter.
// Empty initial controls deliberately do not invent a character, health values or items.
function showHUD(){root.replaceChildren();windows.replaceChildren();const screen=el('div','game-screen'),canvas=el('canvas','game-viewport');canvas.id='MainViewport';screen.append(canvas);
 const top=el('div','top-left'),bar=el('div','top-bar');
 const topDefinition=xml('Content.Client/UserInterface/Systems/MenuBar/Widgets/GameTopMenuBar.xaml');
 const iconKeys={EscapeButton:'icon-hamburger',CharacterButton:'icon-character',CraftingButton:'icon-hammer',ActionButton:'icon-fist',AHelpButton:'icon-info',GuidebookButton:'icon-information',EmotesButton:'icon-emotes'};
 for(const definition of topDefinition.children){const name=definition.getAttribute('Name');if(['AdminButton','SandboxButton'].includes(name))continue;const b=button('');b.dataset.name=name;b.title=loc(definition.getAttribute('ToolTip')||'');b.setAttribute('aria-label',b.title);const texture=UI[iconKeys[name]];if(texture){const image=el('img');image.src=texture;image.alt='';b.append(image);}if(name==='EscapeButton'){b.onclick=openEscape;}else if(name==='GuidebookButton'&&window.SS14_GUIDE){b.onclick=openGuidebook;}else b.disabled=true;bar.append(b);}top.append(bar);screen.append(top);
 const template=window.SS14_INVENTORY_TEMPLATE;
 const inventory=el('div','inventory-gui'),grid=el('div','inventory-hotbar');grid.hidden=true;const toggle=slot('toggle','inventory');toggle.onclick=()=>grid.hidden=!grid.hidden;
 for(const def of template.slots.filter(s=>!s.slotGroup||s.slotGroup==='Default')){const s=slot(def.slotTexture,def.name);s.disabled=true;const [x,y]=String(def.uiWindowPos).split(',').map(Number);s.style.gridColumn=String(x+1);s.style.gridRow=String(4-y);grid.append(s);}inventory.append(grid,toggle);screen.append(inventory);
 const hotbar=el('div','hotbar-gui');
 function slotGroup(group){const n=el('div','hands');n.dataset.slotGroup=group;for(const def of template.slots.filter(s=>s.slotGroup===group)){const s=slot(def.slotTexture,def.name);s.disabled=true;n.append(s);}return n;}
 hotbar.append(slotGroup('SecondHotbar'));
 for(const side of ['right','hands','left']){if(side==='hands'){const hands=el('div','hands');hands.dataset.name='HandContainer';for(const [texture,name]of [['hand_r','right'],['hand_l','left']]){const b=slot(texture,name);b.onclick=()=>{for(const hand of hands.children){hand.classList.toggle('active',hand===b);hand.setAttribute('aria-pressed',String(hand===b));}};hands.append(b);}hotbar.append(hands);}else{const status=el('div','item-status '+side),image=el('img'),text=el('span');image.src=UI['item_status_'+side];image.alt='';text.textContent=lookup('item-status-not-held');status.append(image,text);hotbar.append(status);}}
 hotbar.append(slotGroup('MainHotbar'));screen.append(hotbar);
 const chat=el('section','chat-box');chat.setAttribute('aria-label','Chat');const output=el('div','chat-output');output.setAttribute('role','log');const row=el('div','chat-input-row'),channel=button(''),input=el('input');input.setAttribute('aria-label','Chat input');input.disabled=true;channel.disabled=true;row.append(channel,input);const handle=el('div','chat-resize');chat.append(output,row,handle);screen.append(chat,el('div','alerts'));root.append(screen);
 handle.onpointerdown=e=>{const start=chat.getBoundingClientRect(),sx=e.clientX,sy=e.clientY;handle.setPointerCapture(e.pointerId);handle.onpointermove=ev=>{chat.style.width=Math.max(465,Math.min(innerWidth-500,start.width+sx-ev.clientX))+'px';chat.style.height=Math.max(225,Math.min(innerHeight-255,start.height+ev.clientY-sy))+'px';};handle.onpointerup=()=>{handle.onpointermove=null;handle.releasePointerCapture(e.pointerId);};};
 return screen;
}
document.addEventListener('keydown',handleBinding);
window.SS14_UI_PORT={showMainMenu,showHUD,openOptions,get unsupportedControls(){return [...unsupported];}};
// The HUD route is a developer layout fixture, not a fake connected game.
if(new URLSearchParams(location.search).get('screen')==='hud')showHUD();else showMainMenu();
