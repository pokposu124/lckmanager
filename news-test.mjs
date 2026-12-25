import {coachName} from './public/career.mjs'
import {tiers,rank} from './public/fans.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {create,advance} from './public/cup.mjs'
const page=fs.readFileSync('public/index.html','utf8')
const feed=Function('coachName','tiers','rank','s','btn','chip',page.slice(page.indexOf('function profileText'),page.indexOf('const tabs='))+';return {newsPage,fanReactions,newsBatches,transferSummary}')
const s=create()
const ui=feed(coachName,tiers,rank,s,()=>'',c=>c)
assert(ui.newsPage().includes('첫 턴'))
advance(s,[],[],10)
assert.equal(ui.newsBatches(s)[0].rows.length,10)
assert.equal(ui.newsPage().split('<article>').length,11)
const lanes=Array.from({length:5},()=>({values:[{player:'A',total:8,boost:2,synergy:0},{player:'B',total:5,boost:0,synergy:0}]}))
const m={pair:['GEN','KT'],coaches:['김명장','이감독'],side:0,sets:[{side:0,lanes},{side:0,lanes}],win:'GEN',lose:'KT',score:[2,0]}
let comments=ui.fanReactions(m)
assert(comments.includes('김명장')&&comments.includes('이감독'))
assert(comments.includes('메타 챔 10픽')&&comments.includes('메타 픽 0')&&comments.includes('fanReply')&&comments===ui.fanReactions(m))
lanes[0].values[1].boost=2
assert(!ui.fanReactions(m).includes('메타 픽 0'))
s.news=[{from:'GEN',to:'KT',names:[['A'],['B']],window:'test',status:'성사',cash:-3}]
assert(ui.transferSummary('test').includes('KT → GEN　B + 3억'))
assert(ui.transferSummary('empty').includes('0건'))
console.log('news passed')


