import assert from 'node:assert/strict'
import {sponsor,fanMatch,podium,recruit,price,rates,income} from './public/fans.mjs'
for(const [fans,n] of rates)assert.equal(income({fans}),n)
const t={fans:1000,cash:0},s={teams:{A:t,B:{fans:0}},turn:{n:1},year:2027}
sponsor(s);sponsor(s);assert.equal(t.cash,2)
assert.equal(price(t,{salary:4}),3)
for(const win of 'BBAAA'){
const m={pair:['A','B'],win,sets:[]}
fanMatch(s,m);fanMatch(s,m)
}
assert.equal(t.fans,1410)
for(let i=0;i<5;i++)fanMatch(s,{pair:['A','B'],win:'B',sets:[]})
assert.equal(t.fans,1160)
const p={name:'star',seasonPog:3}
recruit(t,p);recruit(t,p);assert.equal(t.fans,1360)
s.champion='A';podium(s);podium(s);assert.equal(t.fans,1860)
console.log('fans passed')
