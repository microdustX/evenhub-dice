import {
  waitForEvenAppBridge, TextContainerProperty, ImageContainerProperty, ImageRawDataUpdate,
  CreateStartUpPageContainer, RebuildPageContainer, TextContainerUpgrade, MenuContainerProperty, MenuItemProperty,
  OsEventTypeList, ImuReportPace,
} from '@evenrealities/even_hub_sdk'
import { Canvas } from './canvas.ts'
import { Tray } from './core/physics.ts'
import type { Mode } from './core/cube.ts'
import { draw, corners, Frame, menuOptions } from './core/draw.ts'
import {maxDiceCount,countOptions} from './core/menu.ts'
import { rollDie } from './dice.ts'
import { quantizeAndHash } from './frame-encoding.ts'
import { Motion, type Vec } from './motion.ts'

type Lang='en'|'zh'|'ja'
const strings={
 en:{title:'Orbit Dice',ready:'Swipe to roll · tap for dice',rolling:'Rolling…',roll:'Roll dice',history:'Recent rolls',type:'Dice type',count:'Dice count',settings:'Settings',more:'More dice (6 pip / 4 others)',full:'Always show full numerals',front:'Show front numerals only',lang:'Language',cal:'Calibrate head motion',cancel:'Cancel calibration',rx:'Reverse left / right',ry:'Reverse up / down',sens:'Motion sensitivity',low:'High',medium:'Medium',high:'Low',reconnect:'Connect / retry IMU',phone:'Phone mode · ready',connected:'Glasses connected',imu:'Head motion ready',noimu:'Use touch; IMU not ready',neutral:'Look straight; hold still, then tap',right:'Turn right ~15° and back; tap',down:'Nod down ~15° and back; tap',collect:'Move / wait for more samples, then tap',saved:'Calibration saved',choose:'Swipe to select · tap to confirm',sum:'Total',result:'Result',none:'No rolls yet',motion:'Motion requires calibration',historyMenu:'History',diceMenu:'Choose dice',rollMenu:'Roll',settingsMenu:'Settings',confirm:'Confirm step',exit:'Double-tap to exit',nodata:'Waiting for IMU samples'},
 zh:{title:'随动掷骰子',ready:'滑动投骰 · 轻点选骰',rolling:'滚动中…',roll:'投骰子',history:'最近点数',type:'选择骰型',count:'骰子颗数',settings:'设置',more:'更多骰子（普通6颗 / 多面4颗）',full:'全程显示完整字形',front:'仅显示正面数字',lang:'语言',cal:'校准头动',cancel:'取消校准',rx:'左右方向反转',ry:'上下方向反转',sens:'起投灵敏度',low:'高',medium:'中',high:'低',reconnect:'连接 / 重试头动',phone:'手机模式 · 就绪',connected:'眼镜已连接',imu:'头动已校准',noimu:'头动未就绪，可触控投骰',neutral:'平视静止片刻，再轻点',right:'向右转约15°并回正，再轻点',down:'低头约15°并回正，再轻点',collect:'等待或再做动作，然后轻点',saved:'方向已校准',choose:'滑动切换 · 轻点确认',sum:'总点',result:'点数',none:'暂无记录',motion:'请先校准头动',historyMenu:'最近记录',diceMenu:'选择骰型',rollMenu:'投骰',settingsMenu:'设置',confirm:'确认此步',exit:'双击退出',nodata:'等待头动数据'},
 ja:{title:'体感ダイス',ready:'スワイプで振る・タップで選択',rolling:'回転中…',roll:'ダイスを振る',history:'最近の結果',type:'ダイスの種類',count:'個数',settings:'設定',more:'ダイス追加（点6 / 他4個）',full:'数字を常に完全表示',front:'正面の数字のみ',lang:'言語',cal:'頭の動きを調整',cancel:'調整を中止',rx:'左右を反転',ry:'上下を反転',sens:'感度',low:'高',medium:'中',high:'低',reconnect:'接続・IMU再試行',phone:'スマホモード',connected:'グラス接続済み',imu:'頭の動き調整済み',noimu:'タッチ操作を使用',neutral:'正面を向いて静止後タップ',right:'右に約15°向き戻してタップ',down:'約15°下を向き戻してタップ',collect:'動作または待機後タップ',saved:'調整完了',choose:'スワイプで選択・タップで確定',sum:'合計',result:'結果',none:'履歴なし',motion:'頭の動きを調整してください',historyMenu:'履歴',diceMenu:'ダイス選択',rollMenu:'振る',settingsMenu:'設定',confirm:'確定',exit:'ダブルタップで終了',nodata:'IMUデータ待ち'}
} as const
type Key=keyof typeof strings.en
type Settings={lang:Lang;more:boolean;full:boolean;front:boolean;rx:boolean;ry:boolean;sensitivity:number;profile?:Motion['profile']}
const defaults:Settings={lang:navigator.language.startsWith('zh')?'zh':navigator.language.startsWith('ja')?'ja':'en',more:false,full:false,front:false,rx:false,ry:false,sensitivity:0}
let settings={...defaults}
try {const raw=JSON.parse(localStorage.getItem('orbit-dice-settings')??'null');if(raw&&typeof raw==='object'){settings={...defaults,...raw};if(!(settings.lang in strings))settings.lang=defaults.lang;if(![0,1,2].includes(settings.sensitivity))settings.sensitivity=0}} catch {}
const txt=(k:Key)=>strings[settings.lang][k]
const motion=new Motion()
if(settings.profile&&[settings.profile.base,settings.profile.right,settings.profile.down].every(v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)))motion.profile=settings.profile
function persist(){settings.profile=motion.profile;try{localStorage.setItem('orbit-dice-settings',JSON.stringify(settings))}catch{}}
const modes:Mode[]=[6,4,'6n',8,10,12,20,100]
const modeName=(m:Mode)=>m===6?(settings.lang==='zh'?'普通骰 D6':settings.lang==='ja'?'6面ダイス D6':'D6 Pips'):m==='6n'?'D6':'D'+m
const maxCount=(m:Mode)=>maxDiceCount(m,settings.more)
const getSides=(m:Mode)=>m===100?10:m==='6n'?6:m
const makeTray=(m:Mode,n:number)=>new Tray(n,()=>rollDie(getSides(m)),()=>{status=txt('noimu')},m)
let calibrationError=false
let status=txt('phone'), tray=makeTray(6,1), recent:number[]=[]
const sessions=new Map<string,{tray:Tray,recent:number[]}>()
const key=(m:Mode,n:number)=>String(m)+'_'+n
let selectIndex=-1, historyOpen=false, settingsOpen=false, settingsIndex=0
let serial=0, timer:ReturnType<typeof setInterval>|undefined
let bridge:Awaited<ReturnType<typeof waitForEvenAppBridge>>|undefined
let initializing=false
let hudReady=false, imuActive=false, closed=false
let lastHud=0, lastPhonePaint=0
let languageOpen=false
const languageLabels:Record<Lang,string>={en:'English',zh:'中文',ja:'日本語'}
const app=document.querySelector<HTMLDivElement>('#app')!
app.innerHTML='<main><header><div class="heading"><h1 id="title"></h1><p id="status"></p></div><details id="phone-settings"><summary id="settings"></summary><section id="options"></section></details></header><canvas id="board" width="540" height="220"></canvas><section class="result"><b id="result"></b><small id="history"></small></section><label id="typeLabel"></label><div id="types" class="grid"></div><label id="countLabel"></label><div id="counts" class="row"></div><button id="roll" class="primary"></button></main>'
const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const canvas=el<HTMLCanvasElement>('board')
const phoneCtx=canvas.getContext('2d')!
const hud=document.createElement('canvas');hud.width=576;hud.height=240
const hudCtx=hud.getContext('2d')!
const tileHashes=new Map<number,number>()
const tiles=Array.from({length:4},(_,i)=>{
 const canvas=document.createElement('canvas');canvas.width=288;canvas.height=120
 return {id:3+i,x:(i%2)*288,y:Math.floor(i/2)*120,name:'dice'+i,canvas,ctx:canvas.getContext('2d',{willReadFrequently:true})!}
})
function pose(menu=false){return new Frame(tray.dice,menu?selectIndex+1:0,selectIndex,++serial,settings.full,settings.more?0:2,settings.front,menuOptions(settings.more))}
function paint(ctx:CanvasRenderingContext2D, f:Frame,glasses:boolean,w:number,h:number){
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle=glasses?'#000000':'#16161b';ctx.fillRect(0,0,w,h)
  const k=Math.min(w/540,h/220);ctx.translate((w-540*k)/2,(h-220*k)/2);ctx.scale(k,k)
  const c=new Canvas(ctx,glasses)
  draw(c,f,glasses)
  if(glasses&&!f.selection)corners({canvas:c,rect:{x:0,y:0,width:540,height:220}})
}
function resultText(){
 if(tray.rolling)return txt('rolling')
 if(!tray.count)return txt('none')
 if(tray.sides===100){const a=tray.percentile;return String(a.tens*10).padStart(2,'0')+' + '+a.ones+' = '+a.value}
 const fs=tray.faces
 return fs.length===1?String(fs[0]):fs.join(' + ')+' = '+fs.reduce((a,b)=>a+b,0)
}
function calibrationPrompt(){return motion.phase===1?txt('neutral'):motion.phase===2?txt('right'):motion.phase===3?txt('down'):''}
const settingsActions: {label:Key,run:()=>void}[]=[
 {label:'cal',run:()=>void toggleCalibration()},
 {label:'sens',run:()=>changeSensitivity()},
 {label:'rx',run:()=>toggle('rx')},{label:'ry',run:()=>toggle('ry')},
 {label:'full',run:()=>toggle('full')},{label:'front',run:()=>toggle('front')},
 {label:'more',run:()=>toggle('more')},{label:'reconnect',run:()=>void connectIMU()},
]
function settingsLabel(i:number){const key=settingsActions[i].label;return txt(key)+(key==='sens'?' · '+txt((['low','medium','high'] as const)[settings.sensitivity]):key==='rx'||key==='ry'||key==='full'||key==='front'||key==='more'?' · '+(settings[key]?'✓':'—'):'')}
function hudText(){
 if(motion.phase)return calibrationError?txt('collect'):calibrationPrompt()
 if(historyOpen)return txt('history')+': '+(recent.join(' · ')||txt('none'))
 if(settingsOpen)return txt('settings')+' · '+settingsLabel(settingsIndex)
 if(selectIndex>=0){const m=menuOptions(settings.more)[selectIndex];return modeName(m.sides)+' × '+m.size+' · '+txt('choose')}
 if(tray.rolling)return txt('rolling')
 return modeName(tray.sides)+' × '+tray.dice.length+'   '+(tray.count?resultText():txt('ready'))
}
function updatePhone(){
 const now=performance.now()
 if(!tray.rolling||now-lastPhonePaint>=30){lastPhonePaint=now;paint(phoneCtx,pose(),false,540,220)}
 const setText=(id:string,text:string)=>{const node=el(id);if(node.textContent!==text)node.textContent=text}
 setText('result',resultText());setText('history',txt('history')+': '+(recent.join(' · ')||'—'))
 setText('status',motion.phase?calibrationPrompt():status)
 el<HTMLButtonElement>('roll').disabled=tray.rolling||!!motion.phase
}
function btn(text:string,cb:()=>void,active=false,disabled=false){const b=document.createElement('button');b.textContent=text;b.className=active?'active':'';b.disabled=disabled;b.onclick=cb;return b}
function rebuildPhone(){
 document.documentElement.lang=settings.lang
 el('title').textContent='Orbit Dice';el('typeLabel').textContent=txt('type');el('countLabel').textContent=txt('count');el('roll').textContent=txt('roll');el('settings').textContent=txt('settings')
 const types=el('types');types.replaceChildren(...modes.map(m=>{
  const b=btn(modeName(m),()=>choose(m,1),tray.sides===m,tray.rolling||!!motion.phase)
  const im=document.createElement('img');im.src='dice/d'+String(m)+'.png';im.alt='';im.width=42;im.height=42
  b.prepend(im);return b
 }))
 const counts=el('counts')
 const countMode=countOptions(tray.sides,settings.more)
 counts.replaceChildren(...Array.from({length:countMode.length},(_,i)=>btn(String(i+1),()=>choose(tray.sides,i+1),countMode.enabled&&i+1===tray.dice.length,!countMode.enabled||tray.rolling||!!motion.phase)))
 counts.classList.toggle('locked-counts',!countMode.enabled)
 const options=el('options')
 const langGroup=document.createElement('div');langGroup.className='language-group'
 const label=document.createElement('label');label.textContent=txt('lang')
 const langButton=btn(languageLabels[settings.lang]+(languageOpen?'  ▴':'  ▾'),()=>{languageOpen=!languageOpen;rebuildPhone()},false,tray.rolling||!!motion.phase)
 langButton.classList.add('language-toggle');langButton.setAttribute('aria-expanded',String(languageOpen))
 langGroup.append(label,langButton)
 if(languageOpen){
  const languages=document.createElement('div');languages.className='language-options'
  for(const l of ['en','zh','ja'] as const){
   const b=btn(languageLabels[l],()=>{settings.lang=l;languageOpen=false;persist();status=hudReady?txt('connected'):txt('phone');rebuildPhone();void rebuildHUD()},settings.lang===l,tray.rolling||!!motion.phase)
   b.setAttribute('aria-pressed',String(settings.lang===l));languages.append(b)
  }
  langGroup.append(languages)
 }
 options.replaceChildren(langGroup,...settingsActions.map((a,i)=>btn(a.label==='cal'&&motion.phase?txt('cancel'):settingsLabel(i),a.run,false,tray.rolling)))
 if(motion.phase)options.append(btn(txt('confirm'),confirmCalibration))
 el<HTMLButtonElement>('roll').onclick=()=>roll()
 updatePhone()
}
let latest:{frame:Frame,text:string}|undefined, sending=false,lastText=''
function scheduleHUD(force=false){
 if(!hudReady||!bridge||closed)return
 const now=performance.now();if(!force&&now-lastHud<120)return;lastHud=now
 latest={frame:pose(selectIndex>=0),text:hudText()};void flush()
}
async function png(canvas:HTMLCanvasElement){const data=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG encode failed')),'image/png'));return new Uint8Array(await data.arrayBuffer())}
async function flush(){
 if(sending||!bridge||closed)return;sending=true
 try{
  while(latest&&!closed){
   const f=latest;latest=undefined
   paint(hudCtx,f.frame,true,576,240)
   // Even's per-image limit is 288×144. Update only changed 288×120 tiles,
   // serially, and coalesce intermediate frames; never queue stale animation poses.
   // Encode only visibly changed four-bit grey tiles. prepare all PNGs in
   // parallel, but keep the actual SDK transfers strictly serial.
   const updates=[]
   for(const a of tiles){
    a.ctx.drawImage(hud,a.x,a.y,288,120,0,0,288,120)
    const pixels=a.ctx.getImageData(0,0,288,120)
    const hash=quantizeAndHash(pixels.data)
    if(tileHashes.get(a.id)===hash)continue
    a.ctx.putImageData(pixels,0,0)
    updates.push({a,hash,bytes:png(a.canvas)})
   }
   const prepared=await Promise.all(updates.map(async update=>({...update,data:await update.bytes})))
   for(const update of prepared){
    const data=update.data
    if(closed)break
    const r=await bridge.updateImageRawData(new ImageRawDataUpdate({containerID:update.a.id,containerName:update.a.name,imageData:data}))
    if(r==='success')tileHashes.set(update.a.id,update.hash);else console.warn('HUD frame:',r)
   }
   if(f.text!==lastText&&!closed){lastText=f.text;await bridge.textContainerUpgrade(new TextContainerUpgrade({containerID:2,containerName:'caption',content:f.text}))}
  }
 }catch(err){console.warn('HUD update failed',String(err))}finally{sending=false;if(latest&&!closed)void flush()}
}
function choose(m:Mode,n:number){
 if(tray.rolling||motion.phase)return
 n=m===100?2:Math.min(maxCount(m),Math.max(1,n))
 const k=key(m,n);sessions.set(key(tray.sides,tray.dice.length),{tray,recent:recent.slice()})
 const saved=sessions.get(k);tray=saved?.tray??makeTray(m,n);recent=saved?.recent.slice()??[]
 selectIndex=-1;historyOpen=settingsOpen=false;motion.reset();rebuildPhone();scheduleHUD(true)
}
function menuIndex(){const i=menuOptions(settings.more).findIndex(m=>m.sides===tray.sides&&m.size===tray.dice.length);return i<0?5:i}
function openDice(){if(tray.rolling||motion.phase)return;historyOpen=settingsOpen=false;selectIndex=Math.max(settings.more?0:2,menuIndex());scheduleHUD(true)}
function onTap(){
 if(motion.phase){confirmCalibration();return}
 if(tray.rolling)return
 if(settingsOpen){settingsActions[settingsIndex].run();return}
 if(historyOpen){historyOpen=false;scheduleHUD(true);return}
 if(selectIndex>=0){const m=menuOptions(settings.more)[selectIndex];choose(m.sides,m.size);return}
 openDice()
}
function onSwipe(step:number){
 if(motion.phase)return
 if(settingsOpen){settingsIndex=(settingsIndex+step+settingsActions.length)%settingsActions.length;scheduleHUD(true);return}
 if(historyOpen){historyOpen=false;scheduleHUD(true);return}
 if(selectIndex>=0){selectIndex=Math.max(settings.more?0:2,Math.min(menuOptions(settings.more).length-1,selectIndex+step));scheduleHUD(true);return}
 roll()
}
let driveRoll:(()=>void)|undefined
function animate(){
 if(timer)return
 let last=performance.now();rebuildPhone();scheduleHUD(true)
 driveRoll=()=>{
   const now=performance.now();if(now-last<16)return;tray.advance(Math.min(0.16,Math.max(0,(now-last)/1000)),true);last=now
   if(tray.ready){tray.commit();recent.unshift(tray.faces.reduce((a,b)=>a+b,0));recent.length=Math.min(recent.length,8);clearInterval(timer);timer=undefined;driveRoll=undefined;motion.reset();rebuildPhone();scheduleHUD(true);console.log('Orbit Dice settled',tray.sides,tray.faces.join(','));return}
   updatePhone();scheduleHUD()
 }
 timer=setInterval(()=>driveRoll?.(),20)
}
function roll(dx=0,dy=0){
 if(tray.rolling||motion.phase)return
 selectIndex=-1;settingsOpen=historyOpen=false
 if(tray.launch(dx,dy)){console.log('Orbit Dice roll:',tray.sides,tray.dice.length);animate()}
}
function toggle(k:'rx'|'ry'|'full'|'front'|'more'){
 if(tray.rolling||motion.phase)return
 settings[k]=!settings[k];if(k==='more')selectIndex=-1;persist();motion.reset()
 if(k==='more'&&!settings.more&&tray.dice.length>maxCount(tray.sides))choose(tray.sides,maxCount(tray.sides));else{rebuildPhone();scheduleHUD(true)}
}
function changeSensitivity(){if(tray.rolling||motion.phase)return;settings.sensitivity=(settings.sensitivity+1)%3;persist();motion.reset();rebuildPhone();scheduleHUD(true)}
async function connectIMU(){
 if(!bridge||!hudReady){status=txt('phone');updatePhone();if(!initializing)void initialize();return false}
 try{imuActive=await bridge.imuControl(true,ImuReportPace.P100);status=imuActive?(motion.profile?txt('imu'):txt('motion')):txt('noimu')}
 catch{imuActive=false;status=txt('noimu')}
 updatePhone();return imuActive
}
async function toggleCalibration(){
 if(tray.rolling)return
 if(motion.phase){motion.cancel();status=imuActive?txt('motion'):txt('noimu');rebuildPhone();scheduleHUD(true);return}
 if(!imuActive&&!(await connectIMU()))return
 settingsOpen=historyOpen=false;selectIndex=-1;calibrationError=false;motion.begin();rebuildPhone();scheduleHUD(true)
}
function confirmCalibration(){
 if(!motion.confirm()){calibrationError=true;status=txt('collect');el('status').textContent=status;scheduleHUD(true);return}
 calibrationError=false
 if(!motion.phase){persist();status=txt('saved')}
 rebuildPhone();scheduleHUD(true)
}
function handleImu(v:Vec){
 if(closed||!imuActive)return
 driveRoll?.()
 const action=motion.feed(v,performance.now(),tray.rolling,settings.sensitivity,settings.rx,settings.ry)
 if(motion.phase||selectIndex>=0||settingsOpen||historyOpen||!action)return
 if(action.nudge)tray.nudge({x:action.y*3,y:-action.x*3,z:0,timestampUs:performance.now()*1000,clockId:1},0.12,true)
 else roll(action.x,action.y)
}
let unsubscribe:(()=>void)|undefined
function cleanup(){closed=true;hudReady=false;latest=undefined;motion.cancel();unsubscribe?.();if(imuActive)void bridge?.imuControl(false).catch(()=>{});if(timer){clearInterval(timer);timer=undefined};driveRoll=undefined}
function pageModel(){
 const menuLabels=['rollMenu','diceMenu','historyMenu','settingsMenu','cal'] as const
 return {
  containerTotalNum:6,
  textObject:[
   new TextContainerProperty({xPosition:0,yPosition:0,width:576,height:288,containerID:1,containerName:'events',content:' ',isEventCapture:1}),
   new TextContainerProperty({xPosition:10,yPosition:240,width:556,height:48,containerID:2,containerName:'caption',content:hudText(),paddingLength:4,isEventCapture:0})
  ],
  imageObject:tiles.map(a=>new ImageContainerProperty({xPosition:a.x,yPosition:a.y,width:288,height:120,containerID:a.id,containerName:a.name})),
  menuObject:new MenuContainerProperty({menuItems:menuLabels.map((k,i)=>new MenuItemProperty({itemName:txt(k),itemID:i+1}))})
 }
}
async function rebuildHUD(){
 if(!bridge||!hudReady||closed)return
 hudReady=false;latest=undefined
 const end=performance.now()+5000
 while(sending&&performance.now()<end)await new Promise(r=>setTimeout(r,100))
 if(sending||closed){hudReady=!closed;return}
 try{const ok=await bridge.rebuildPageContainer(new RebuildPageContainer(pageModel()));if(ok){tileHashes.clear();lastText=''}}
 catch(e){console.warn('Page refresh failed',String(e))}
 hudReady=true;scheduleHUD(true)
}
async function initialize(){
 if(initializing||closed)return;initializing=true
 try{
  bridge=await waitForEvenAppBridge()
  if(closed)return
  const model=pageModel()
  const created=await bridge.createStartUpPageContainer(new CreateStartUpPageContainer(model))
  if(created!==0){const rebuilt=await bridge.rebuildPageContainer(new RebuildPageContainer(model));if(!rebuilt)throw Error('Even page creation failed: '+created)}
  hudReady=true;console.log('Orbit Dice page ready');status=txt('connected')
  unsubscribe=bridge.onEvenHubEvent(e=>{
   if(e.menuItemClickEvent){const id=e.menuItemClickEvent.itemID;if(id===1)roll();if(id===2)openDice();if(id===3){selectIndex=-1;settingsOpen=false;historyOpen=true;scheduleHUD(true)}if(id===4){selectIndex=-1;historyOpen=false;settingsOpen=true;settingsIndex=0;scheduleHUD(true)}if(id===5)void toggleCalibration();return}
   const sys=e.sysEvent;const type=sys?(sys.eventType??OsEventTypeList.CLICK_EVENT):e.textEvent?.eventType
   if(type===OsEventTypeList.IMU_DATA_REPORT&&sys?.imuData){const {x,y,z}=sys.imuData;if(x!==undefined&&y!==undefined&&z!==undefined)handleImu([x,y,z]);return}
   if(type===OsEventTypeList.DOUBLE_CLICK_EVENT){if(motion.phase){motion.cancel();rebuildPhone();scheduleHUD(true);return}if(selectIndex>=0||historyOpen||settingsOpen){selectIndex=-1;historyOpen=settingsOpen=false;scheduleHUD(true);return}void bridge?.shutDownPageContainer(1);return}
   if(type===OsEventTypeList.CLICK_EVENT){onTap();return}
   if(type===OsEventTypeList.SCROLL_TOP_EVENT){onSwipe(-1);return}
   if(type===OsEventTypeList.SCROLL_BOTTOM_EVENT){onSwipe(1);return}
   if(type===OsEventTypeList.SYSTEM_EXIT_EVENT||type===OsEventTypeList.ABNORMAL_EXIT_EVENT)cleanup()
  })
  scheduleHUD(true);updatePhone();void connectIMU()
 }catch(err){console.warn('Glasses unavailable',String(err));status=txt('phone');updatePhone()}finally{initializing=false}
}
const phoneSettings=el<HTMLDetailsElement>('phone-settings')
function dismissPhoneSettings(){
 if(!phoneSettings.open)return
 phoneSettings.open=false
 if(languageOpen){languageOpen=false;rebuildPhone()}
}
document.addEventListener('click',e=>{
 if(phoneSettings.open&&e.target instanceof Node&&!phoneSettings.contains(e.target))dismissPhoneSettings()
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')dismissPhoneSettings()})
phoneSettings.addEventListener('toggle',()=>{
 if(!phoneSettings.open&&languageOpen){languageOpen=false;rebuildPhone()}
})
window.addEventListener('beforeunload',cleanup)
rebuildPhone()
void initialize()
