import worker from './dist/server/index.js'
import {DatabaseSync} from 'node:sqlite'
const db=new DatabaseSync(':memory:')
const DB={prepare(q){let args=[];return {bind(...a){args=a.map(x=>x instanceof ArrayBuffer?new Uint8Array(x):x);return this},async first(){return db.prepare(q).get(...args)},async run(){return {meta:db.prepare(q).run(...args)}}}}}
function request(session,cmd='read',value){return worker.fetch(new Request('https://game/api',{method:'POST',body:JSON.stringify({session,cmd,value,v:cmd==='read'?-1:0})}),{DB})}
let a=crypto.randomUUID(),b=crypto.randomUUID()
import assert from 'node:assert/strict'
let now=Date.now()
Date.now=()=>now
import {create,step,action} from './public/cup.mjs'
import {finance} from './public/market.mjs'
import {gzipSync} from 'node:zlib'
await request(a)
const s=create()
while(!s.live){if(!action(s).side&&!s.live)step(s)}
import {schedule} from './public/cup.mjs'
const [g,h,j]=schedule(s)
const c=crypto.randomUUID(),e=crypto.randomUUID()
const [x,y]=g.pair,z=h.pair[0],w=j.pair[1]
finance(s);s.windows=['컵 개막 전']
s.turn={key:'batch-1',n:1,ap:{},logs:{}}
s.ready={key:'G1',pending:[x,y]}
const users={[a]:x,[b]:y,[c]:z,[e]:w}
db.prepare('UPDATE league SET data=?').run(gzipSync(JSON.stringify({s,users,manual:[x,y,z],version:0,gameStarted:true})))
const send=async(session,cmd,value,extra={})=>{
 const r=await worker.fetch(new Request('https://game/api',{method:'POST',body:JSON.stringify({session,cmd,value,v:-1,...extra})}),{DB})
 assert.equal(r.status,200,cmd)
 return r.json()
}
const first=await send(a,'ready','G1')
assert.equal(first.simultaneous,3)
const second=await send(c,'read'),third=await send(e,'read')
assert.equal(second.s.live.id,h.id)
assert.equal(third.s.live.id,j.id)
const [A,B]=await Promise.all([send(b,'ready','G1'),send(c,'ready',second.s.ready.key)])
assert(A.clock&&B.clock)
const pick=await send(A.clock.owner===x?a:b,'choose',action(A.s).options[0],{draftKey:A.clock.key})
assert.deepEqual((await send(c,'read')).clock,B.clock)
let t=await send(e,'ready',third.s.ready.key)
while(t.s.review&&t.s.live.id===j.id)t=await send(e,'setAck',t.s.review.key)
assert.equal(t.s.history[0].id,j.id)
assert.deepEqual((await send(a,'read')).clock,pick.clock)
assert.deepEqual((await send(c,'read')).clock,B.clock)
now+=31000
for(let i=0;i<3;i++)await send(c,'read')
assert.notEqual((await send(a,'read')).clock.key,pick.clock.key)
assert.notEqual((await send(c,'read')).clock.key,B.clock.key)
console.log('parallel OK')
