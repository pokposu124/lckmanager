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
finance(s)
s.windows=['컵 개막 전']
action(s)
s.turn={key:'batch-1',n:1,ap:{T1:3},logs:{}}
s.teams.T1.duos=[]
db.prepare('UPDATE league SET data=?').run(gzipSync(JSON.stringify({s,users:{[a]:'T1'},manual:['T1'],version:0,gameStarted:true})))
const send=(v,cmd,value)=>worker.fetch(new Request('https://game/api',{method:'POST',body:JSON.stringify({session:a,v,cmd,value})}),{DB})
const pair='0|1|제이스|리 신'
const add=await send(0,'pair','add|'+pair)
assert.equal(add.status,200)
assert.equal((await send(1,'pair','add|2|1|아지르|리 신')).status,409)
const train=await send(1,'manage','시너지|v2|'+pair)
assert.equal(train.status,200)
const result=await train.json()
assert.equal(result.s.teams.T1.duos[0].trained,true)
assert.equal(result.s.turn.ap.T1,2)
assert.equal((await send(2,'manage','시너지|v2|'+pair)).status,409)
assert.equal((await send(2,'pair','drop|'+pair)).status,200)
