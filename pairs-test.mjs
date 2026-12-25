import assert from 'node:assert/strict'
import {create} from './public/cup.mjs'
import {manage} from './public/manager.mjs'
import {bonuses,migratePairs} from './public/patch.mjs'
import {combos,editPair,fillPairs,doubleSig,pairProgress,countPairs,syncPairs} from './public/duos.mjs'
const s=create(),t=s.teams.T1
for(const club of Object.values(s.teams)){
 assert.equal(club.duos.length,3)
 fillPairs(club,2)
 assert.equal(club.duos.length,6)
 assert(combos(club).filter(p=>doubleSig(club,p)).length<=1)
}
t.duos=[]
const edit=v=>editPair(s,'T1',v)
const pair='0|1|제이스|리 신'
edit('add|'+pair)
assert.throws(()=>edit('add|2|1|아지르|리 신'))
assert.throws(()=>edit('add|3|4|제리|바드'))
assert.throws(()=>edit('add|0|1|가렌|리 신'))
assert.throws(()=>edit('add|'+pair))
edit('add|0|1|나르|리 신')
assert.throws(()=>edit('add|2|1|라이즈|리 신'))
assert.throws(()=>edit('add|0|1|나르|녹턴'))
s.turn={ap:{T1:3},logs:{}}
const m={pair:['T1','GEN'],sets:[],score:[0,0],bySide:[['제이스','리 신'],[]]}
const train=()=>manage(s,'T1','시너지|v2|'+pair)
assert.equal(bonuses(s,m,0,0).synergy,0)
train()
assert.throws(train)
assert.equal(s.turn.ap.T1,2)
for(let n=0;n<30;n++){
 for(const j of [0,1])assert.equal(bonuses(s,m,0,j).synergy,Math.min(3,1+Math.floor(n/7)))
 countPairs(s,m)
}
assert.deepEqual(pairProgress(t,0),{bonus:3,games:30})
s.turn.incidents={T1:{link:1}}
for(const j of [0,1])assert.equal(bonuses(s,m,0,j).synergy,4)
delete s.turn.incidents
t.players[0].name='replacement'
syncPairs(t);syncPairs(t)
assert.deepEqual(pairProgress(t,0),{bonus:2,games:30})
delete t.players[0].mastery.제이스
assert.equal(pairProgress(t,0),null)
t.players[0].mastery.제이스=1
for(let i=0;i<7;i++){
 assert.equal(pairProgress(t,0).bonus,2)
 countPairs(s,m)
}
assert.deepEqual(pairProgress(t,0),{bonus:3,games:37})
edit('drop|'+pair)
edit('add|'+pair)
assert.equal(pairProgress(t,1),null)
s.live={...m,started:true}
assert.throws(()=>edit('drop|'+pair))
const old=create(),team=old.teams.T1,q=team.players[1]
delete team.duos
old.pairVersion=1
team.players[0].bonds={[JSON.stringify([pair,q.name,q.birth||q.debut||''])]:{games:19}}
migratePairs(old);migratePairs(old)
assert.deepEqual(pairProgress(team,0),{bonus:3,games:19})
assert.equal(team.duos.length,3)
