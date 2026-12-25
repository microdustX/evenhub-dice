import test from 'node:test'
import assert from 'node:assert/strict'
import { menuOptions,maxDiceCount,countOptions } from '../src/core/menu.ts'
test('default locks non-pip counts; expanded mode enables 1–4, with fixed percentile pair',()=>{
 for(const mode of [4,'6n',8,10,12,20]){
  assert.deepEqual(menuOptions(false).filter(m=>m.sides===mode).map(m=>m.size),[1])
  assert.deepEqual(menuOptions(true).filter(m=>m.sides===mode).map(m=>m.size),[1,2,3,4])
  assert.equal(maxDiceCount(mode,false),1);assert.equal(maxDiceCount(mode,true),4)
  assert.deepEqual(countOptions(mode,false),{enabled:false,length:4})
  assert.deepEqual(countOptions(mode,true),{enabled:true,length:4})
 }
 assert.deepEqual(menuOptions(false).slice(2,6).map(m=>m.size),[4,3,2,1])
 assert.equal(maxDiceCount(6,true),6)
 for(const more of [true,false]){
  assert.deepEqual(menuOptions(more).filter(m=>m.sides===100).map(m=>m.size),[2])
  assert.deepEqual(countOptions(100,more),{enabled:false,length:4})
 }
})
