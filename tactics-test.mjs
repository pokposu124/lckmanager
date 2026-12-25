import assert from 'node:assert/strict'
import {create} from './public/cup.mjs'
import {attrs,matchup,recentPlans,resolveSet} from './public/manager.mjs'
const s=create(),p=s.teams.T1.players[0]
for(const [i,key] of ['라인전','한타','운영','변수창출'].entries()){
 const cycle=['라인전','한타','운영','변수창출']
 for(let n=0;n<4;n++)assert.equal(matchup(key,cycle[(i+n)%4]),[0,4,0,-1][n])
}
const m={id:'stats',pair:['T1','GEN'],sets:[],score:[0,0],plans:[Array(5).fill('라인전'),Array(5).fill('한타')],bySide:[Array(5).fill('가렌'),Array(5).fill('제이스')]}
p.mastery={}
const z=resolveSet(s,m,()=>3)
assert.equal(z.lanes[0].values[0].mastery,-1)
assert.deepEqual(z.lanes[0].values.map(x=>x.advantage),[4,-1])
assert.equal(recentPlans(s,m,p.name).n,0)
s.cup={history:[{sets:Array(15).fill(z)}]}
m.plans[0].fill('운영')
m.sets.push(resolveSet(s,m,()=>3))
m.plans[0].fill('변수창출')
assert.deepEqual(recentPlans(s,m,p.name),{n:10,counts:{라인전:9,한타:0,운영:1,변수창출:0}})
