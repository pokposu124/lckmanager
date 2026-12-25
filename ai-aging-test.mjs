import assert from 'node:assert/strict'
import {create,action,step} from './public/cup.mjs'
import {ageDecline,renew} from './public/career.mjs'
import {openDay,synergyTargets} from './public/manager.mjs'
import {pairProgress,addPair} from './public/duos.mjs'
import {transition} from './public/season.mjs'
function setup(){
 const s=create(),t=s.teams.T1
 for(const p of t.players)p.mastery={}
 t.players[0].mastery.가렌=2
 t.players[2].mastery.아리=3
 t.players[1].mastery.바이=3
 t.duos=[];addPair(t,[2,1,'아리','바이']);assert.deepEqual(synergyTargets(t),[0])
 s.live={id:'test',pair:['T1','GEN'],first:0,score:[0,0],sets:[],draws:[],bans:[],picks:[],bySide:[Array(5).fill(null),Array(5).fill(null)],bo:3,started:true}
 openDay(s,s.ids.filter(id=>id!=='T1'),()=>.99)
 assert(pairProgress(t,0))
 assert(s.turn.logs.T1[0].includes('바이'))
 assert(!synergyTargets(t).includes(0))
 s.turn.patch=[[],[],[],[],[]]
 return s
}
for(const interrupt of [false,true]){
 const s=setup(),m=s.live
 s.teams.GEN.players[1].mastery.바이=5
 s.teams.GEN.players[2].mastery.아리=5
 const duo=['바이','아리']
 while(m.bans.length<6){
 const a=action(s)
 step(s,a.side?a.options.find(c=>!duo.includes(c)):undefined)
 }
 assert(!m.bans.some(c=>duo.includes(c)))
 step(s)
 assert(duo.includes(m.picks[0]))
 const partner=duo.find(c=>c!==m.picks[0])
 step(s,interrupt?partner:action(s).options.find(c=>c!==partner))
 step(s,action(s).options.find(c=>c!==partner))
 step(s)
 assert.equal(m.picks[3]===partner,!interrupt)
}
const s=create()
s.champion='GEN'
const league=transition(s)
league.champion='T1'
for(const [i,p] of league.teams.T1.players.entries()){
 p.age=24+i;p.until=s.year+2
 for(const k in p.ability)p.ability[k]=4
}
const next=renew(league,create)
for(const p of next.teams.T1.players){
 const values=Object.values(p.ability).sort()
 assert.deepEqual(values,p.age<26?[4,4,4,4]:[3,3,4,4])
}
const low={age:30,ability:{a:1,b:1,c:1,d:2}}
assert.deepEqual(ageDecline(low),['d'])
assert.deepEqual(ageDecline(low),[])
console.log('AI training, protected bans, opening and finishing picks, denial, aging passed')
