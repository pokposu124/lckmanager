import assert from 'node:assert/strict'
import {create,step} from './public/cup.mjs'
import {manage,capAbilities,resolveSet} from './public/manager.mjs'
import {repeatPenalty} from './public/patch.mjs'
const s=create(),p=s.teams.T1.players[0]
s.turn={ap:{T1:3},logs:{}}
p.ability={라인전:7,한타:2,운영:2,변수창출:2}
p.potential=5
manage(s,'T1','코칭|0|라인전',()=>6)
assert.equal(p.ability.라인전,8)
assert.throws(()=>manage(s,'T1','코칭|0|라인전',()=>6),/stat cap/)
assert.equal(p.potential,4)
assert.equal(s.turn.ap.T1,2)
p.ability.라인전=12
assert(capAbilities(s))
assert.equal(p.ability.라인전,8)
p.traits=[]
p.mastery={가렌:3}
const m=s.live={id:'test',first:0,bo:5,pair:['T1','GEN'],draws:[],score:[0,0],sets:[],bans:Array(10),picks:Array(10),bySide:[['가렌'],['제이스']],plans:[Array(5).fill('라인전'),Array(5).fill('운영')]}
for(let n=0;n<5;n++){
 const z=resolveSet(s,m,()=>3)
 const v=z.lanes[0].values[0]
 assert.equal(v.repeat,n)
 assert.equal(v.total,11-n)
 assert.equal(repeatPenalty(m,0,0,'한타'),0)
 if(n<4)m.sets.push({pair:m.pair,plans:structuredClone(m.plans),lanes:z.lanes,picks:[]})
}
m.sets.at(-1).plans[0][0]='운영'
assert.equal(repeatPenalty(m,0,0,'라인전'),0)
assert.equal(repeatPenalty(m,0,1,'라인전'),4)
assert.equal(repeatPenalty(m,1,0,'운영'),4)
m.sets.at(-1).plans[0][0]='라인전'
m.plans=[[],[]]
p.ability.한타=7
step(s)
assert.equal(m.plans[0][0],'한타')
assert.equal(repeatPenalty({...m,sets:[]},0,0,'라인전'),0)
console.log('cap, AP, potential, streaks, resets, AI and bonus totals passed')
