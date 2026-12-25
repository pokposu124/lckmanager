import assert from 'node:assert/strict'
import {create,advance} from './public/cup.mjs'
import {positions} from './public/roster.mjs'
import {roles} from './public/data.mjs'
let total=0,fifth=0
for(let t=0;t<4;t++){
 const s=create()
 advance(s,[],[],60)
 for(const match of s.history){
 const locked=new Set()
 for(const [index,set] of match.sets.entries()){
 if(index===4)fifth++
 for(const row of set.bySide)row.forEach((c,i)=>{
 assert(positions[c].includes(roles[i]),c+' '+roles[i])
 assert(!locked.has(c)&&!set.bans.includes(c))
 locked.add(c);total++
 })
 }
 }
}
assert(total>500&&fifth)
console.log({total,fifth})
