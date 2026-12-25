import assert from 'node:assert/strict'
import {create,step,upsetForm} from './public/cup.mjs'
import {resolveSet} from './public/manager.mjs'
import {updateForm,recoverForm} from './public/career.mjs'
const s=create(),pair=['T1','GEN'],teams=pair.map(id=>s.teams[id])
const m=s.live={id:'form',type:'RS',pair,first:0,sets:[],draws:[],score:[0,0],bo:3,bans:Array(10),picks:Array(10),bySide:[Array(5),Array(5)],plans:[Array(5).fill('한타'),Array(4).fill('한타')]}
for(const [i,t] of teams.entries())for(const [j,p] of t.players.entries()){
 p.form=0;p.traits=[];p.recent=Array(6).fill(i)
 p.ability.한타=i?4:[6,2,2,2,4][j]
}
const fixed=(s,m)=>resolveSet(s,m,()=>3)
const forms=()=>teams.map(t=>t.players.map(p=>p.form))
const before=forms()
fixed(s,m)
assert.deepEqual(forms(),before)
step(s,'한타',fixed)
const set=m.sets[0]
assert.equal(set.win,'GEN')
assert.deepEqual(forms(),[[1,-1,-1,-1,0],[-1,1,1,1,0]])
assert.deepEqual(set.lanes[0].values.map(x=>[x.form,x.formAfter]),[[0,1],[0,-1]])
const saved=JSON.parse(JSON.stringify(s))
assert.equal(saved.teams.T1.players[0].form,1)
for(let i=0;i<3;i++)updateForm(s,structuredClone(set))
assert.deepEqual(forms(),[[3,-3,-3,-3,0],[-3,3,3,3,0]])
const capped=forms()
Object.assign(m,{bans:Array(10),picks:Array(10),plans:[Array(5).fill('한타'),Array(4).fill('한타')]})
step(s,'한타',(s,m)=>({...fixed(s,m),side:null}))
assert.deepEqual(forms(),capped)
console.log('Individual form, both sides, bounds, preview, persistence and replay passed')
for(const [gap,side,expected] of [[.45,0,0],[.5,0,1],[.95,0,1],[1,0,2],[1,1,0],[-1,1,2]]){
 const z=structuredClone(set)
 let points=Math.abs(Math.round(gap*20))
 for(const [i,t] of teams.entries())for(const p of t.players){
  p.form=0
  for(const k in p.ability)p.ability[k]=4+(i&&points-->0?Math.sign(gap):0)
 }
 upsetForm(s,z,side)
 assert.equal(z.upset?.bonus??0,expected)
 assert(forms()[side].every(x=>x===expected))
 assert(forms()[1-side].every(x=>x===-expected))
}
const z=structuredClone(set)
const [a,b]=z.lanes[0].values
Object.assign(a,{total:4,condition:-2,trait:0,form:-3})
Object.assign(b,{total:6,condition:1,trait:0,form:1})
z.lanes[0].d=-1
teams[0].players[0].form=-3
teams[1].players[0].form=1
updateForm(s,z)
assert.deepEqual([a.formScore,b.formScore,a.formAfter,b.formAfter,z.lanes[0].d],[6,5,-2,0,-1])
Object.assign(b,{total:7,condition:2,trait:1})
updateForm(s,z)
assert.equal(b.formScore,6)
assert.equal(a.formAfter,-2)
for(const [level,prob] of [[1,.3],[2,.6],[3,.8]])for(const roll of [prob-.001,prob]){
 const match={sets:[structuredClone(z),structuredClone(z)]}
 for(const [i,t] of teams.entries())for(const p of t.players)p.form=i?-level:level
 recoverForm(s,match,()=>roll)
 const n=level-Number(roll<prob)
 assert.deepEqual(forms(),[Array(5).fill(n),Array(5).fill(-n||0)])
 assert.equal(match.sets[0].lanes[0].values[0].recoveredForm,undefined)
 recoverForm(s,JSON.parse(JSON.stringify(match)),()=>assert.fail('repeat recovery'))
}
