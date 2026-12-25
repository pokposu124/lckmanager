import assert from 'node:assert/strict'
import {create} from './public/cup.mjs'
import {manage,answerEvent,capMastery} from './public/manager.mjs'
const s=create(),t=s.teams.T1,p=t.players[2]
s.turn={ap:{T1:30},logs:{},incidents:{}}
p.potential=3
p.mastery={바이:4}
for(const k in p.ability)p.ability[k]=7
const train=(k,d)=>manage(s,'T1','훈련|2|'+k,()=>{assert(d);return d})
train('아리')
assert.equal(p.potential,3)
train('아리')
assert.equal(p.potential,3)
for(let goal=3;goal<=5;goal++){
 const need=Math.min(goal,6)
 const before=s.turn.ap.T1
 train('아리',need-1)
 assert.equal(s.turn.ap.T1,before-1)
 assert.equal(p.potential,6-goal)
 assert.equal(p.mastery.아리,goal-1)
 train('아리',need)
 assert.equal(p.potential,5-goal)
 assert.equal(p.mastery.아리,goal)
}
const ap=s.turn.ap.T1
train("가렌");train("가렌")
assert.throws(()=>train("가렌",6),/no potential/)
assert.equal(p.mastery.가렌,2)
assert.equal(p.potential,0)
assert.equal(s.turn.ap.T1,ap-2)
assert.throws(()=>train('아리',6),/mastery limit/)
assert.equal(p.mastery.아리,5)
assert.throws(()=>train('바이',6),/mastery limit/)
assert.equal(s.turn.ap.T1,ap-2)
s.turn.incidents.T1={pending:true,player:p.name,champ:'바이'}
assert.throws(()=>answerEvent(s,'T1','fund',()=>6),/mastery limit/)
assert.equal(p.mastery.바이,4)
p.mastery={아리:7,바이:5}
assert(capMastery(s))
assert.deepEqual(p.mastery,{아리:5,바이:4})
assert(!capMastery(s))
console.log('mastery thresholds, AP and event limits passed')
delete s.turn.incidents.T1
delete p.signature
p.mastery={아지르:5,아리:5}
assert(capMastery(s))
assert.equal(p.signature,'아지르')
p.potential=1
train('아지르',4)
assert.equal(p.potential,1)
assert.equal(p.mastery.아지르,5)
train('아지르',5)
assert.equal(p.potential,0)
assert.equal(p.mastery.아지르,6)
assert(!capMastery(s))
assert.equal(p.mastery.아리,5)
assert.throws(()=>train('아지르',6),/mastery limit/)
