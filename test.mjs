import worker from './dist/server/index.js'
import {DatabaseSync} from 'node:sqlite'
const db=new DatabaseSync(':memory:')
const DB={prepare(q){let args=[];return {bind(...a){args=a.map(x=>x instanceof ArrayBuffer?new Uint8Array(x):x);return this},async first(){return db.prepare(q).get(...args)},async run(){return {meta:db.prepare(q).run(...args)}}}}}
function request(session,cmd='read',value){return worker.fetch(new Request('https://game/api',{method:'POST',body:JSON.stringify({session,cmd,value,v:cmd==='read'?-1:0})}),{DB})}
let a=crypto.randomUUID(),b=crypto.randomUUID()
import assert from 'node:assert/strict'
let now=Date.now()
Date.now=()=>now
async function ok(...args){
 const r=await request(...args)
 assert.equal(r.status,200)
 const d=await r.json()
 assert(!JSON.stringify(d).includes(a))
 return d
}
const denied=async(...args)=>assert.equal((await request(...args)).status,409)
assert.equal((await ok(a)).room[0].mine,true)
assert.equal((await ok(b)).room.length,2)
await ok(a,'seat','T1')
await denied(b,'seat','T1')
await ok(b,'seat','GEN')
await denied(a,'roomReady',{name:' '})
await denied(a,'roomReady',{name:'<b>'})
await ok(a,'roomReady',{name:'감독A'})
await denied(a,'seat','KT')
await denied(a,'startGame')
await ok(b,'roomReady',{name:'감독B'})
await denied(b,'startGame')
await ok(b,'roomReady','no')
await ok(b,'seat','KT')
now+=40000
await ok(b)
now+=21000
assert.equal((await ok(b)).room[0].mine,true)
await ok(b,'roomReady',{name:'감독B'})
let result=await ok(b,'startGame')
assert(!result.room)
assert.equal(result.s.poolLimit,4)
assert.equal(result.s.teams.KT.coach,'감독B')
assert(!result.s.teams.T1.coach)
assert.deepEqual(result.humans,['KT'])
const {salaryDemand}=await import('./public/career.mjs')
const starter=result.s.teams.KT.players[0]
const deal=[starter.name,2,salaryDemand(starter).salary,starter.until].join('|')
const sign=()=>worker.fetch(new Request('https://game/api',{method:'POST',body:JSON.stringify({session:b,cmd:'extendContract',value:deal,v:result.version})}),{DB})
result=await (await sign()).json()
assert.equal(result.s.teams.KT.players[0].until,starter.until+2)
assert.equal((await sign()).status,409)
await denied(a,'seat','T1')
console.log('lobby passed')
assert.equal((await ok(b)).room,undefined)
const row=db.prepare('SELECT data FROM league').get()
const {gzipSync,gunzipSync}=await import('node:zlib')
const old=JSON.parse(gunzipSync(row.data))
const savedPlayer=old.s.teams.T1.players[0]
savedPlayer.traits=['슬로우 스타터']
savedPlayer.ability.라인전=1
delete old.gameStarted
old.s.market.serial=1
old.room=null
old.users={[a]:'T1'}
db.prepare('UPDATE league SET data=?').run(gzipSync(JSON.stringify(old)))
const restored=await ok(a)
assert.equal(restored.room[0].mine,true)
assert.equal(restored.room[0].team,'T1')
assert.equal(restored.s.market.serial,1)
assert.deepEqual(restored.s.teams.T1.players[0],savedPlayer)
await ok(a,'roomReady',{name:'감독A'})
await ok(a,'startGame')
assert.equal((await ok(a)).room,undefined)
console.log('legacy save and reload passed')
assert.equal((await ok(a)).isHost,true)
await denied(b,'restart','0')
const fresh=await ok(a,'restart','0')
assert.equal(fresh.room[0].ready,false)
assert.equal(fresh.room[0].team,'T1')
assert.equal(fresh.roundId,1)
const {roster}=await import('./public/roster.mjs')
for(const [id,players] of Object.entries(roster)){
 for(const [i,player] of players.entries()){
  const actual=fresh.s.teams[id].players[i]
  for(const key of Object.keys(player))assert.deepEqual(actual[key],player[key])
 }
}
assert.deepEqual(fresh.s.teams.T1.players[0].traits,['라인전의 신','장인'])
await denied(a,'restart','0')
await ok(b)
await ok(b,'seat','GEN')
await ok(b,'roomReady',{name:'감독B'})
await ok(a,'roomReady',{name:'감독A'})
await ok(a,'startGame')
await denied(b,'restart','1')
assert.equal((await ok(a,'restart','1')).room.length,2)
assert.equal((await ok(b)).isHost,false)
assert.equal((await ok(b)).me,'GEN')
console.log('host-only restart passed')
let state=await ok(a)
await denied(b,'kick',state.version+':0')
await denied(a,'kick',state.version+':0')
await denied(a,'kick',(state.version-1)+':1')
state=await ok(a,'kick',state.version+':1')
assert.equal(state.room.length,1)
assert.equal((await request(b)).status,410)
await ok(a,'restart','2')
await ok(b)
await ok(b,'seat','GEN')
await ok(a,'roomReady',{name:'감독A'})
await ok(b,'roomReady',{name:'감독B'})
state=await ok(a,'startGame')
state=await ok(a,'kick',state.version+':1')
assert.deepEqual(state.humans,['T1'])
assert(!state.manual.includes('GEN'))
assert.equal((await request(b,'restart','3')).status,410)
console.log('kick tests passed')
const legacy=JSON.parse(gunzipSync(db.prepare('SELECT data FROM league').get().data))
legacy.s.teams.DRX=legacy.s.teams.KRX
delete legacy.s.teams.KRX
legacy.users[a]='DRX'
legacy.s.groups=[['DRX'],['GEN']]
legacy.room=[{key:a,ready:true,last:now}]
legacy.gameStarted=false
db.prepare('UPDATE league SET data=?').run(gzipSync(JSON.stringify(legacy)))
const migrated=await ok(a)
assert.equal(migrated.me,'KRX')
assert.equal(migrated.s.groups[0][0],'KRX')
assert.equal(migrated.room[0].ready,false)
assert.equal(migrated.s.teams.KRX.players[3].name,'Viper')
assert.equal(migrated.s.teams.T1.players[0].name,'Zeus')
console.log('2027 migration passed')
import {create,advance} from './public/cup.mjs'
import {transition} from './public/season.mjs'
import {finance} from './public/market.mjs'
let sim=create()
advance(sim,[],[],60)
sim=transition(sim)
advance(sim,[],[],170)
finance(sim)
assert(sim.champion)
const game={s:sim,host:a,gameStarted:true,manual:['T1','GEN'],users:{[a]:'T1',[b]:'GEN'},version:500}
db.prepare('UPDATE league SET data=?').run(gzipSync(JSON.stringify(game)))
let rev=500
async function move(who,cmd,value,status=200){
 const response=await worker.fetch(new Request('https://game/api',{method:'POST',body:JSON.stringify({session:who,v:rev,cmd,value})}),{DB})
 assert.equal(response.status,status,cmd)
 if(status===200){const z=await response.json();rev=z.version;return z}
}
await move(b,'nextSeason','2027',409)
const off=await move(a,'nextSeason','2027')
assert(off.s.fa)
assert.equal(off.s.archive[0].champion,sim.champion)
assert.equal(off.s.year,2028)
const agent=off.s.fa.agents.find(z=>z.from==='T1')
if(agent){
 await move(a,'signFA',agent.p.name+'|2')
 await move(b,'signFA',agent.p.name+'|2',409)
}
await move(a,'finishFA')
const newSeason=await move(b,'finishFA')
assert(!newSeason.s.fa)
assert.equal(newSeason.s.market.name,'컵 개막 전')
console.log('season worker passed',!!agent)
