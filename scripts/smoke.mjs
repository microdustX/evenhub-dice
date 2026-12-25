// Start a fresh simulator at the default D6 root page; do not interact during test.
import assert from 'node:assert/strict'
const base='http://127.0.0.1:9898'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function get(path){const r=await fetch(base+path,{signal:AbortSignal.timeout(8000)});assert.ok(r.ok,path+': '+r.status);return r}
async function input(action){const r=await fetch(base+'/api/input',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})});assert.ok(r.ok,action);await sleep(180)}
async function screenshot(){const b=Buffer.from(await (await get('/api/screenshot/glasses')).arrayBuffer());assert.equal(b.readUInt32BE(16),576);assert.equal(b.readUInt32BE(20),288);return b}
async function logs(){return (await (await get('/api/console')).json()).entries}
async function waitFor(fn,ms=12000){const end=Date.now()+ms;while(Date.now()<end){const v=await fn();if(v)return v;await sleep(250)}throw Error('Timed out waiting for simulator state')}
await waitFor(async()=>{try{return /pong/.test(await(await get('/api/ping')).text())}catch{return false}})
await waitFor(async()=> (await logs()).some(e=>e.message.includes('Orbit Dice page ready')))
await sleep(1200)
let index=5
const cases=[{idx:5,mode:'6',size:1,max:6},{idx:2,mode:'6',size:4,max:6},{idx:6,mode:'4',size:1,max:4},{idx:7,mode:'6n',size:1,max:6},{idx:8,mode:'8',size:1,max:8},{idx:9,mode:'10',size:1,max:10},{idx:10,mode:'12',size:1,max:12},{idx:11,mode:'20',size:1,max:20},{idx:12,mode:'100',size:1,max:100}]
for(const c of cases){
 if(c.idx!==index){await input('click');const action=c.idx>index?'down':'up';for(let i=0;i<Math.abs(c.idx-index);i++)await input(action);await input('click');index=c.idx;await sleep(500)}
 const before=await screenshot()
 const since=(await logs()).at(-1)?.id??-1
 await input('down')
 const settled=await waitFor(async()=> (await logs()).find(e=>e.id>since&&e.message.startsWith('Orbit Dice settled')))
 const parts=settled.message.match(/^Orbit Dice settled (\S+) (.+)$/)
 assert.ok(parts,settled.message);assert.equal(parts[1],c.mode)
 const faces=parts[2].split(',').map(Number);assert.equal(faces.length,c.size);assert.ok(faces.every(x=>Number.isInteger(x)&&x>=1&&x<=c.max))
 await sleep(950)
 const after=await screenshot();assert.ok(!before.equals(after),'screen must show result')
 console.log('PASS',c.mode,'×',c.size,faces.join(','))
}
const bad=(await logs()).filter(e=>e.level==='error'||e.message.includes('HUD frame:')||e.message.includes('HUD update failed'))
assert.deepEqual(bad,[])
console.log('PASS: 9 default dice mode/count paths, real simulator input, result draw, no rendering errors')
