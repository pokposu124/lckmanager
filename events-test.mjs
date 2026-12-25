import assert from 'node:assert/strict'
import {create} from './public/cup.mjs'
import {teamEvent,answerEvent,manage,openDay} from './public/manager.mjs'
import {patch,bonuses} from './public/patch.mjs'
import {finance,marketAction} from './public/market.mjs'
function setup(i,human=true){
 const s=create();finance(s)
 if(i===8)s.teams.T1.players[2].mastery={아지르:3}
 s.turn={key:'batch-1',n:1,patch:patch(),ap:{T1:3},logs:{}}
 const values=[0,(i+.5)/9]
 teamEvent(s,'T1',human,()=>values.shift()??0)
 const copy=JSON.stringify(s)
 teamEvent(s,'T1',human,()=>0)
 assert.equal(JSON.stringify(s),copy)
 return JSON.parse(copy)
}
for(let i=0;i<=8;i++){
 const s=setup(i),e=s.turn.incidents.T1,t=s.teams.T1,p=t.players[0]
 assert.equal(e.kind,i)
 const m={id:'test',sets:[],score:[0,0],pair:['T1','GEN'],bySide:[['럼블','자르반 4세']]}
 if(i===0)assert.equal(p.potential,31-p.age)
 if(i===1)assert.equal(Object.keys(p.mastery).length,4)
 if(i===2)assert.equal(t.cash,25)
 if(i===3){t.duos[0].trained=true;m.bySide[0]=t.duos[0].pair.slice(2);assert.equal(bonuses(s,m,0,0).synergy,2)}
 if(i===4)assert.equal(p.form,-1)
 if(i===5)assert.equal(t.players.filter(x=>x.adapt===2).length,2)
 if(i===6){
 assert(p.request)
 s.market={offers:[],done:[],moved:[],serial:0}
 marketAction(s,'T1',['T1'],'finish')
 assert(!p.request)
 }
 if(i===7){s.turn.patch[0][0]='럼블';assert.equal(bonuses(s,m,0,0).boost,1)}
 if(i===8){
 assert(e.pending)
 assert.throws(()=>manage(s,'T1','멘탈|0'))
 const potential=t.players[2].potential
 const start=t.players[2].mastery[e.champ]
 answerEvent(s,'T1','fund',()=>4)
 assert.equal(t.players[2].mastery[e.champ],start+1)
 assert.equal(t.players[2].potential,potential)
 assert.throws(()=>answerEvent(s,'T1','fund'))
 assert.equal(t.cash,18);assert.equal(s.turn.ap.T1,3)
 const rest=setup(8);answerEvent(rest,'T1','rest');assert.equal(rest.teams.T1.players[2].form,1)
 const group=setup(8);answerEvent(group,'T1','team');assert.equal(group.turn.incidents.T1.link,1)
 assert(!setup(8,false).turn.incidents.T1.pending)
 const poor=setup(8);poor.teams.T1.cash=1;assert.throws(()=>answerEvent(poor,'T1','fund'))
 }
}
const game=setup(3)
game.live={started:true}
game.history.length=10
openDay(game,game.ids,()=>.99)
assert.equal(game.turn.incidents.T1,null)
assert.equal(game.eventLog[0].T1.link,1)
console.log('nine events, choices, reload, expiry passed')
