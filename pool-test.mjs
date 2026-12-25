import assert from 'node:assert/strict'
import {create} from './public/cup.mjs'
import {manage,forgetChampion,teamEvent,refreshPool} from './public/manager.mjs'
import {addPair} from './public/duos.mjs'
import {transition} from './public/season.mjs'
const s=create(),team=s.teams.T1,p=team.players[0]
const fill=x=>x.mastery={아리:1,가렌:2,바이:3,애쉬:4}
team.players.forEach(fill)
s.turn={n:1,ap:{T1:2},logs:{}}
const remove=c=>forgetChampion(s,'T1','0|'+c+'|'+p.name)
assert.throws(()=>remove('아리'))
manage(s,'T1','훈련|0|룰루')
assert.equal(p.mastery.룰루,1)
fill(p)
s.poolLimit=4
assert.throws(()=>manage(s,'T1','훈련|0|룰루'))
assert.equal(s.turn.ap.T1,1)
manage(s,'T1','훈련|0|아리')
assert.equal(p.mastery.아리,2)
assert.equal(s.turn.ap.T1,0)
remove('가렌')
assert.equal(s.turn.ap.T1,0)
assert.equal(p.mastery.가렌,undefined)
assert.throws(()=>remove('아리'))
s.turn.ap.T1=1
manage(s,'T1','훈련|0|룰루')
assert.equal(Object.keys(p.mastery).length,4)
for(let i=0;i<30;i++){
 team.players.forEach(fill)
 s.turn.incidents={}
 const rng=[0,i/30]
 teamEvent(s,'T1',true,()=>rng.shift()??0)
 assert(![1,8].includes(s.turn.incidents.T1.kind))
}
delete team.players[4].mastery.아리
s.turn.incidents={}
const rng=[0,.15]
teamEvent(s,'T1',true,()=>rng.shift()??0)
assert.equal(s.turn.incidents.T1.player,team.players[4].name)
assert.equal(Object.keys(team.players[4].mastery).length,4)
s.champion='T1'
assert.equal(transition(s).poolLimit,4)
console.log('legacy, four slots, zero AP removal, event eligibility and transition passed')
const bot=create(),mid=bot.teams.GEN.players[2]
mid.signature="아지르"
bot.turn={ap:{GEN:3},logs:{},patch:[[],['바이'],['아리'],[],[]]}
mid.mastery={아지르:5,오리아나:4,라이즈:1,신드라:2}
assert.equal(refreshPool(bot,'GEN',2),false)
bot.poolLimit=4
bot.teams.GEN.duos=[];bot.teams.GEN.players[1].mastery['리 신']=1;addPair(bot.teams.GEN,[2,1,'라이즈','리 신'],0)
assert(refreshPool(bot,'GEN',2))
assert.deepEqual(mid.mastery,{아지르:5,오리아나:4,라이즈:1,아리:1})
assert.equal(bot.turn.ap.GEN,2)
assert(!refreshPool(bot,'GEN',2))
assert.equal(bot.turn.ap.GEN,2)
bot.turn.patch[2].push('신드라')
assert(!refreshPool(bot,'GEN',2))
mid.mastery={아지르:3,오리아나:4,라이즈:1,아리:1}
assert(!refreshPool(bot,'GEN',2))
bot.turn.ap.GEN=0
mid.mastery.아지르=1
assert(!refreshPool(bot,'GEN',2))
console.log('AI role, meta, synergy protection, upgrade and action cost passed')
mid.signature='사일러스'
mid.mastery={아지르:5,오리아나:4,라이즈:1,신드라:2}
bot.turn.patch[2]=['아리']
bot.turn.ap.GEN=3
mid.potential=0
assert(refreshPool(bot,'GEN',2))
assert.equal(mid.mastery.사일러스,1)
assert(!refreshPool(bot,'GEN',2))
assert.equal(mid.mastery.사일러스,1)
