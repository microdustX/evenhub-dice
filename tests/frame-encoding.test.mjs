import test from 'node:test'
import assert from 'node:assert/strict'
import { quantizeAndHash } from '../src/frame-encoding.ts'
test('hash ignores differences that disappear on the 16 level display',()=>{
 const a=new Uint8ClampedArray([16,16,16,255,34,34,34,255])
 const b=new Uint8ClampedArray([18,18,18,255,35,35,35,255])
 assert.equal(quantizeAndHash(a),quantizeAndHash(b));assert.deepEqual(a,b)
 const c=new Uint8ClampedArray([51,51,51,255,35,35,35,255])
 assert.notEqual(quantizeAndHash(a),quantizeAndHash(c))
})
