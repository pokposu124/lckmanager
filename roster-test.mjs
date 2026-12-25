import {sample,roles,pool} from './public/data.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const teams=sample(),players=teams.flatMap(t=>t.players)
assert.equal(teams.length,10)
assert.equal(new Set(players.map(p=>p.name)).size,50)
for(const team of teams){
 assert.deepEqual(team.players.map(p=>p.role),roles)
 assert(fs.existsSync('public/logos/'+team.id+(team.id==='DNS'?'.webp':'.png')))
 for(const p of team.players){
 assert(p.realName&&p.age===2026-Number(p.birth.slice(0,4)))
 assert.equal(p.potential,Math.max(0,30-p.age))
 assert.equal(Object.keys(p.mastery).length,3)
 assert(Object.keys(p.mastery).every(c=>pool.includes(c)))
 assert(['.webp','.png'].some(x=>fs.existsSync('public/players/'+p.name+x)))
 }
}
console.log('50 player profiles and assets passed')
