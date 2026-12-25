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
while(!s.review)step(s,undefined,undefined,undefined,[x,y])
const key=s.review.key
const ack=async(session,direct)=>worker.fetch(new Request('https://game/api',{method:'POST',body:JSON.stringify({session,cmd:'setAck',value:key,v:0,direct})}),{DB})
for(const [first,second] of [[false,true],[true,false],[false,false],[true,true]]){
 db.prepare('UPDATE league SET data=?').run(gzipSync(JSON.stringify({s,users:{[a]:x,[b]:y},manual:[x],version:0,gameStarted:true})))
 const partial=await (await ack(a,first)).json()
 assert.deepEqual(partial.s.review.pending,[y])
 assert.equal(partial.manual.includes(x),first)
 assert.equal((await ack(a,!first)).status,409)
 const result=await (await ack(b,second)).json()
 assert.equal(result.manual.includes(y),second)
 assert.equal(result.manual.includes(x),first)
 if(first||second)assert(result.manual.includes(result.clock.owner))
 else assert(result.s.history.length||result.s.review)
}
console.log('all four draft combinations passed')
