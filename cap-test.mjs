import assert from 'node:assert/strict'
import {create} from './public/cup.mjs'
import {capTotal,luxuryTax,withinCap,tradeLimit,settleCaps} from './public/cap.mjs'
import {extendContract,salaryDemand,signAgent} from './public/career.mjs'
import {marketAction,finance} from './public/market.mjs'
import {resolveSet} from './public/manager.mjs'
assert.deepEqual([19,20,21,23,24,25].map(luxuryTax),[0,0,1,3,5,7])
assert.equal(capTotal([1,2,3,4,5].map(tenure=>({salary:10,tenure}))),42)
const s=create()
finance(s)
const t=s.teams.T1,g=s.teams.GEN
for(const p of t.players)p.salary=5
assert(withinCap(t.players))
const p=t.players[0]
p.recent=Array(10).fill(1)
assert.throws(()=>extendContract(s,'T1',[p.name,1,salaryDemand(p).salary,p.until].join('|')),/salary cap/)
assert(!p.extension)
s.market={serial:0,offers:[],done:[],moved:[]}
const q=g.players[0]
q.salary=6;q.tenure=5
assert.equal(tradeLimit(t,g,[0]),'T1')
const offer=()=>marketAction(s,'T1',['T1','GEN'],'offer',{to:'GEN',slots:[0],cash:0})
assert.throws(offer,/salary cap/)
q.salary=5
offer()
marketAction(s,'GEN',['T1','GEN'],'accept',{id:1})
marketAction(s,'T1',['T1','GEN'],'finalize',{id:1})
assert.equal(t.players[0].tenure,1)
const free={...q,name:'FA1',salary:6,tenure:5}
s.fa={agents:[{p:free,from:'GEN'}],done:[]}
s.events=[];s.signings=[]
q.debut=s.year
assert.throws(()=>signAgent(s,'T1','FA1|1'),/salary cap/)
free.salary=5
signAgent(s,'T1','FA1|1')
assert.equal(t.players[0].tenure,1)
for(const player of g.players)player.salary=4
const teams=Object.values(s.teams)
for(const u of teams)u.cash=50
settleCaps(s,teams)
assert.equal(t.capReceipt.tax,7)
assert.equal(teams.at(-1).capReceipt.share,2.45)
assert(Math.abs(teams.reduce((v,u)=>v+u.cash,0)-500)<1e-6)
const match={id:'check',pair:['T1','GEN'],score:[0,0],sets:[],bySide:[[],[]],plans:[Array(5).fill('라인전'),Array(5).fill('한타')]}
let n=0
const z=resolveSet(s,match,()=>1+n++%6)
assert.equal(n,10)
const values=z.lanes.flatMap(l=>l.values)
assert.deepEqual(values.map(x=>x.daily),[-2,-1,0,0,1,2,-2,-1,0,0])
for(const x of values)assert.equal(x.total,x.base+x.extra+x.advantage+x.daily)
console.log('Cap, transfers, taxes and D6 passed')
