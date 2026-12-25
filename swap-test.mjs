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
while(s.live.picks.length<9)step(s)
finance(s);s.windows=['컵 개막 전']
const m=s.live
m.started=true
s.turn={key:'batch-1',n:1,ap:{},logs:{}}
const [x,y]=m.pair
db.prepare('UPDATE league SET data=?').run(gzipSync(JSON.stringify({s,users:{[a]:x,[b]:y},manual:[x,y],version:0,gameStarted:true})))
const send=async(session,cmd,value,phase,v=0)=>worker.fetch(new Request('https://game/api',{method:'POST',body:JSON.stringify({session,cmd,value,phase,v})}),{DB})
const turn=action(s)
let r=await send(turn.owner===x?a:b,'choose',turn.options[0])
assert.equal(r.status,200)
let d=await r.json()
assert(d.clock.swap)
const key=d.clock.key,orig=d.s.live.bySide
assert.equal(d.clock.end-now,20000)
now+=12000
assert.equal((await send(a,'swap','0:4',key,1)).status,200)
assert.equal((await send(b,'swap','1:2',key,1)).status,200)
assert.equal((await send(a,'swap','1:8',key)).status,409)
assert.equal((await send(a,'editPlan','라인전',key,3)).status,409)
d=await (await request(b)).json()
assert.equal(d.clock.end-now,8000)
assert.equal(d.s.live.bySide[0][4],orig[0][0])
assert.equal(d.s.live.bySide[1][1],orig[1][2])
now+=8000
d=await (await request(a)).json()
assert(d.clock.shared)
assert.equal(d.clock.end-now,120000)
assert.equal((await send(a,'swap','0:4',key)).status,409)
assert.equal(d.s.live.bySide[0][4],orig[0][0])
console.log('swap timing, both sides and phase guards passed')
