import assert from 'node:assert/strict'
import {create,advance,action} from './public/cup.mjs'
import {awards,renew,finishFA,condition,settle,signAgent,taunt} from './public/career.mjs'
import {transition} from './public/season.mjs'
import {manage} from './public/manager.mjs'
import {gzipSync} from 'node:zlib'
let s=create()
const p=s.teams.T1.players[0]
p.traits=['라인전의 신'];p.form=2
assert.equal(condition(p,{id:'A',sets:[],score:[0,0]},0,'라인전',0,0).condition,1)
s.turn={ap:{T1:1},logs:{}}
p.form=-2;assert.throws(()=>manage(s,'T1','멘탈|0'))
assert.equal(p.form,-2);delete s.turn
for(let y=2027;y<=2029;y++){
 advance(s,[],[],70)
 assert(s.champion)
 s=transition(s)
 advance(s,[],[],160)
 assert(s.champion)
 assert.deepEqual(Object.keys(s.bestRounds),['1','2','3'])
 for(const a of Object.values(s.bestRounds)){
  const matches=s.history.filter(m=>m.type==='RS'&&m.round===a.round)
  assert.equal(a.coach.w,Math.max(...s.ids.map(id=>matches.filter(m=>m.win===id).length)))
  assert.equal(a.players.length,5)
  a.players.forEach((p,i)=>{
   const counts={}
   for(const z of matches.flatMap(m=>m.sets))if(z.lanes[i].values.some(v=>v.player===z.pog))counts[z.pog]=(counts[z.pog]||0)+1
   assert.equal(p.pog,Math.max(0,...Object.values(counts)))
  })
 }
 const a=awards(s)
 assert.equal(a.year,y);assert.equal(a.rows.length,50)
 assert(a.all.flat().every(n=>n!=='해당 없음'))
 assert(s.history.every(m=>m.sets.every(z=>z.pog)))
 console.log(y,s.champion,a.medals['파이널 MVP'],gzipSync(JSON.stringify(s)).length)
 s=renew(s,create)
 assert.equal(s.year,y+1)
 const f=s.fa.agents[0]
 if(f)signAgent(s,f.from,f.p.name+'|2')
 finishFA(s,[])
 assert.equal(new Set(s.ids.flatMap(id=>s.teams[id].players.map(p=>p.name))).size,50)
 assert.equal(s.archive.length,y-2026)
}
const m=s.live={id:'A',pair:['T1','GEN'],score:[2,0],win:'T1',sets:[]}
s.ready={pending:['T1']}
taunt(s,'T1',2)
assert.throws(()=>taunt(s,'T1',1))
const cash=s.teams.T1.cash
settle(s,m);settle(s,m)
assert.equal(s.teams.T1.cash,cash+1)
