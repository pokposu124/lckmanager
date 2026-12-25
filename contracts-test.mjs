import assert from 'node:assert/strict'
import {create} from './public/cup.mjs'
import {transition} from './public/season.mjs'
import {extendContract,renew,renewBots,salaryDemand,offerTerms} from './public/career.mjs'
const s=create(),t=s.teams.T1,p=t.players[0]
Object.assign(p,{age:20,salary:3,until:s.year,recent:[1,1,1,1],ability:{a:4,b:4,c:4,d:4}})
assert.equal(salaryDemand(p).salary,3)
p.seasonPog=3
assert.equal(salaryDemand(p).salary,4)
p.recent=[1,1,1,0,0]
assert.equal(salaryDemand(p).salary,5)
p.recent=[1,1,1,1,0]
assert.equal(salaryDemand(p).salary,6)
t.cash=100
s.turn={ap:{T1:2}}
s.market={offers:[{status:'대기',names:[[p.name],['other']]}]}
const input=[p.name,2,6,s.year].join('|')
const weak=structuredClone(s),unhappy=weak.teams.T1.players[0]
weak.history=Array.from({length:5},(_,i)=>i?{win:'GEN',lose:'T1'}:{win:'T1',lose:'GEN'})
const chance=v=>offerTerms(weak,'T1',unhappy,v).chance
assert.equal(chance(6),80)
weak.history[1]={win:'T1',lose:'GEN'}
assert.equal(chance(6),100)
unhappy.request=true
assert.equal(chance(6),70)
weak.history[1]={win:'GEN',lose:'T1'}
assert.equal(chance(6),50)
assert.equal(chance(6.5),60)
assert.equal(extendContract(weak,'T1',input,()=>.8),false)
assert.throws(()=>extendContract(weak,'T1',input,()=>0))
assert.equal(extendContract(weak,'T1',input+'|8.5',()=>.99),true)
assert.equal(unhappy.extension.salary,8.5)
const negotiation=structuredClone(s),player=negotiation.teams.T1.players[0]
assert.equal(offerTerms(negotiation,'T1',player,6).chance,100)
assert(offerTerms(negotiation,'T1',player,5).chance<offerTerms(negotiation,'T1',player,5.5).chance)
for(const invalid of [0,-1,1.25,7])assert.throws(()=>extendContract(negotiation,'T1',input+'|'+invalid))
assert.equal(extendContract(negotiation,'T1',input+'|5',()=>.999),false)
assert.equal(player.until,s.year)
assert.equal(player.salary,3)
assert.equal(negotiation.market.offers[0].status,'대기')
assert.throws(()=>extendContract(negotiation,'T1',input+'|5',()=>0))
assert.equal(extendContract(negotiation,'T1',input+'|5.5',()=>0),true)
assert.equal(player.extension.salary,5.5)
assert.equal(negotiation.extensions[0].salary,5.5)
assert.equal(negotiation.turn.ap.T1,2)
assert(!player.refusal)
assert.throws(()=>extendContract(s,'GEN',input))
assert.throws(()=>extendContract(s,'T1',[p.name,2,3,s.year].join('|')))
extendContract(s,'T1',input)
assert.throws(()=>extendContract(s,'T1',input))
assert.equal(s.market.offers[0].status,'만료')
assert.equal(t.cash,100)
assert.equal(s.turn.ap.T1,2)
assert.equal(p.salary,3)
s.champion='GEN'
const league=transition(s)
assert.equal(league.extensions.length,1)
league.champion='T1'
const next=renew(league,create),team=next.teams.T1
assert.equal(team.players[0].name,p.name)
assert.equal(team.players[0].salary,6)
assert.equal(team.players[0].until,2029)
assert(!team.players[0].extension)
assert(!next.fa.agents.some(a=>a.p.name===p.name))
assert.equal(team.cash,100+team.ledger[0].n-team.players.reduce((n,p)=>n+p.salary,0))
league.history=Array(90).fill({})
delete league.champion
for(const id of league.ids){
 league.teams[id].cash=100
 Object.assign(league.teams[id].players[2],{until:s.year,seasonPog:20})
}
renewBots(league,['T1'])
assert(!league.teams.T1.players[2].extension)
assert(league.teams.GEN.players[2].extension)
console.log('salary quotes, trade expiry, AP, FA, payroll and AI extensions passed')
