import test from 'node:test'
import assert from 'node:assert/strict'
import { Motion } from '../src/motion.ts'
test('calibrates without assuming IMU units, and maps horizontal and vertical motion',()=>{
 const m=new Motion();let t=1000
 const feed=(v,rolling=false,sensitivity=0,rx=false,ry=false)=>m.feed(v,t+=100,rolling,sensitivity,rx,ry)
 const base=[10,20,30]
 m.begin();for(let i=0;i<6;i++)feed(base);assert.ok(m.confirm())
 for(const v of [base,[11,20,30],[12,20,30],base])feed(v);assert.ok(m.confirm())
 for(const v of [base,[10,23,30],[10,24,30],base])feed(v);assert.ok(m.confirm());assert.equal(m.phase,0)
 for(let i=0;i<6;i++)feed(base)
 const right=feed([11.5,20,30]);assert.ok(right);assert.equal(right.x,1)
 for(let i=0;i<6;i++)feed(base)
 const down=feed([10,24,30],false,0,false,true);assert.ok(down);assert.equal(down.y,-1)
 assert.equal(feed([10,24,30]),undefined,'must settle before another throw')
 const nudge=feed([11.8,20,30],true);assert.ok(nudge?.nudge)
})
test('uncalibrated or identical samples cannot trigger',()=>{
 const m=new Motion();assert.equal(m.feed([99,0,0],1000,false,0,false,false),undefined)
 m.begin();for(let i=0;i<6;i++)m.feed([1,1,1],1100+i*100,false,0,false,false)
 assert.ok(m.confirm());for(let i=0;i<6;i++)m.feed([1,1,1],1800+i*100,false,0,false,false)
 assert.equal(m.confirm(),false);assert.equal(m.phase,2)
})
