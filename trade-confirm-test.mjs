import assert from 'node:assert/strict'
import {create} from './public/cup.mjs'
import {finance,marketAction} from './public/market.mjs'
for(const ai of [false,true]){
 const s=create()
 finance(s)
 s.market={offers:[],moved:[],serial:0,done:[]}
 const a=s.teams.T1,b=s.teams.GEN
 b.style='실리'
 const humans=ai?['T1']:['T1','GEN']
 const act=(id,cmd,n)=>marketAction(s,id,humans,cmd,{id:n})
 const before=JSON.stringify([a,b,s.news])
 const x=a.players[0],y=b.players[0]
 if(ai)Object.assign(x,{ability:y.ability,mastery:y.mastery,age:y.age,potential:y.potential})
 const initial=ai?JSON.stringify([a,b,s.news]):before
 for(const n of [1,2,3]){
 marketAction(s,'T1',humans,'offer',{to:'GEN',slots:[0],cash:20})
 if(!ai){
 assert.throws(()=>act('T1','finalize',n))
 act('GEN','accept',n)
 }
 assert.equal(s.market.offers[0].status,'최종 확인 대기')
 assert.throws(()=>act('GEN','finalize',n))
 if(n===1)act('T1','cancel',n)
 assert.equal(JSON.stringify([a,b,s.news]),initial)
 }
 assert.throws(()=>act('T1','finalize',1))
 act('T1','finalize',2)
 assert.equal(a.cash,0)
 assert.equal(b.cash,40)
 assert.equal(a.players[0],y)
 assert.equal(s.news.length,1)
 for(const n of [2,3])assert.throws(()=>act('T1','finalize',n))
}
console.log('20억 거래 확인 테스트 통과')
