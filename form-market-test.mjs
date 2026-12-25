import assert from 'node:assert/strict'
import {create} from './public/cup.mjs'
import {value} from './public/market.mjs'
import {salaryDemand,offerTerms,extendContract} from './public/career.mjs'
import {resolveSet} from './public/manager.mjs'
for(const [form,rate] of [[-3,-10],[-2,-5],[-1,0],[0,0],[1,0],[2,5],[3,10]]){
 const s=create(),t=s.teams.T1,p=t.players[0]
 const m={id:'form',pair:['T1','GEN'],sets:[],score:[0,0],plans:[Array(5).fill('라인전'),Array(5).fill('한타')],bySide:[Array(5).fill('가렌'),Array(5).fill('제이스')]}
 p.traits=['라인전의 신']
 p.form=0;p.salary=2.5
 const lane=()=>resolveSet(s,m,()=>5).lanes[0].values[0]
 const before=lane(),v=value(p),ask=salaryDemand(p).salary
 p.form=form
 assert.equal(lane().total,before.total)
 assert.equal(lane().condition,1)
 assert.equal(lane().daily,1)
 assert.equal(value(p),v*(100+5*form)/100)
 const q=salaryDemand(p)
 assert.equal(q.salary,ask*(100+rate)/100)
 assert(offerTerms(s,'T1',p,q.salary).valid)
 assert(offerTerms(s,'T1',p,Number((q.salary-.5).toFixed(3))).valid)
 assert(extendContract(s,'T1',[p.name,2,q.salary,p.until].join('|')))
 assert.equal(p.extension.salary,q.salary)
 assert.equal(p.salary,2.5)
}
