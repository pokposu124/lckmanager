import assert from 'node:assert/strict'
import {create} from './public/cup.mjs'
import {openDay,manage,patchNumber} from './public/manager.mjs'
import {transition} from './public/season.mjs'
import {bonuses} from './public/patch.mjs'
let s=create()
const picks=['가렌','바이','아리','애쉬','룰루']
s.turn={patch:picks.map(c=>[c])}
const m={pair:['T1','GEN'],bySide:[picks.slice(),picks.slice()],sets:[],score:[0,0],bo:3}
for(let i=0;i<2;i++)for(let j=0;j<5;j++){
 for(let k=0;k<5;k++){
 m.bySide[i][j]=picks[k]
 assert.equal(bonuses(s,m,i,j,'라인전').boost,j===k?2:0)
 }
 m.bySide[i][j]=picks[j]
}
s=create()
function at(n){
 s.history.length=n
 s.live={started:true}
 openDay(s,s.ids,()=>1)
}
at(0)
const initial=s.turn.patch,next=s.future
manage(s,'T1','분석|0',()=>6)
const seen=s.turn.scouts.T1[0]
at(9);assert.equal(s.turn.ap.T1,2)
at(10);assert.equal(s.turn.ap.T1,3)
assert.equal(s.turn.patch,initial);assert.equal(s.future,next)
assert.equal(s.turn.scouts.T1[0],seen)
at(19);assert.equal(s.turn.patch,initial)
at(20);assert.equal(s.turn.patch,next);assert.deepEqual(s.turn.scouts,{})
assert(s.turn.patch.flat().includes(seen))
const expected=s.future
at(30);assert.equal(s.turn.patch,next)
at(40);assert.equal(s.turn.patch,expected)
manage(s,'T1','분석|0',()=>6)
const after=s.future
s.history.length=41;s.champion='T1';s=transition(s)
at(0);assert.equal(s.turn.patch,expected);assert.equal(s.turn.scouts.T1.length,1)
at(18);assert.equal(s.turn.patch,expected)
manage(s,'T1','분석|0',()=>6)
at(19);assert.equal(s.turn.patch,after);assert.equal(s.turn.ap.T1,2);assert.equal(patchNumber(s),4)
console.log('20-match patch cycle passed')
