import {condition} from './career.mjs'
import {positions} from './roster.mjs'
import {roles,pool} from './data.mjs'
import {penalty} from './market.mjs'
import {combos,pairProgress,fillPairs,syncPairs,addPair,pairError} from './duos.mjs'
// Read-only map for old saves.
const legacyPairs=[
 [0,1,'럼블','자르반 4세'],[0,1,'크산테','자르반 4세'],
 [0,1,'암베사','바이'],[0,1,'럼블','바이'],
 [0,1,'나르','자르반 4세'],[0,1,'올라프','리 신'],
 [0,1,'제이스','신 짜오'],[0,1,'제이스','리 신'],
 [2,1,'라이즈','리 신'],[2,1,'아리','바이'],
 [2,1,'오리아나','자르반 4세'],[2,1,'빅토르','자르반 4세'],
 [2,1,'라이즈','자르반 4세'],[2,1,'애니','리 신'],
 [2,1,'라이즈','판테온'],[2,1,'빅토르','판테온'],
 [3,4,'유나라','룰루'],[3,4,'루시안','밀리오'],
 [3,4,'애쉬','세라핀'],[3,4,'칼리스타','레나타 글라스크'],
 [3,4,'이즈리얼','카르마'],[3,4,'자야','라칸'],
 [3,4,'케이틀린','바드'],[3,4,'이즈리얼','니코']
]
const pairIds=legacyPairs.map(pair=>pair.join('|'))
export function patch(){
 const used=new Set()
 return roles.map(role=>[0,1].map(()=>{
 const a=pool.filter(c=>positions[c].includes(role)&&!used.has(c))
 const c=a[Math.floor(Math.random()*a.length)]
 used.add(c)
 return c
 }))
}
export function migratePairs(s){
 if(!s.pairVersion){
 // Pre-2026 saves keyed records by list index, including former teammates.
 const legacy={1:'0|1|제이스|리 신',2:'2|1|아리|바이',4:'3|4|애쉬|세라핀',5:'3|4|유나라|룰루'}
 const teams=Object.values(s.teams)
 for(const p of [...teams.flatMap(t=>t.players),...(s.fa?.agents||[]).map(a=>a.p)]){
 for(const [key,record] of Object.entries(p.bonds||{})){
 const [n,...partner]=JSON.parse(key)
 if(typeof n!=='number')continue
 if(legacy[n])p.bonds[JSON.stringify([legacy[n],...partner])]=record
 delete p.bonds[key]
 }
 }
 for(const t of teams)t.links=(t.links||[]).map(n=>pairIds.indexOf(legacy[n])).filter(n=>n>=0)
 s.pairVersion=1
 }

 for(const t of Object.values(s.teams)){
 if(t.duos){syncPairs(t);continue}
 t.duos=[]
 const old=[]
 legacyPairs.forEach((pair,n)=>{
  const [a,b]=pair,p=t.players[a],q=t.players[b]
  const record=p.bonds?.[JSON.stringify([pairIds[n],q.name,q.birth||q.debut||''])]
  if(record||t.links?.includes(n))old.push({pair,games:record?.games||0})
 })
 if(old.length)t.previousPairs=old
 for(const {pair,games} of old.sort((a,b)=>b.games-a.games)){
  if(!pairError(t,pair,true))addPair(t,pair,games,true)
 }
 t.links=[]
 fillPairs(t,1)
 }
 s.pairVersion=2
}
export function pickWeights(s,t,p,c){
 const event=s.turn?.incidents?.[t.id]
 const mastery=c?(p.mastery[c]||-1):0,boost=s.turn?.patch?.[roles.indexOf(p.role)]?.includes(c)?(event?.kind===7&&event.player===p.name?1:2):0
 return {mastery,boost}
}
export function repeatPenalty(m,i,j,key){
 if(!key)return 0
 let count=0
 for(let n=m.sets.length-1;n>=0;n--){
 const set=m.sets[n],side=set.pair?set.pair.indexOf(m.pair[i]):i
 if(side<0)continue
 const previous=set.plans?.[side]?.[j]??set.lanes?.[j]?.values?.[side]?.key
 if(previous!==key)break
 count++
 }
 return count
}
export function bonuses(s,m,i,j,key){
 const t=s.teams[m.pair[i]],p=t.players[j],picks=m.bySide[i],c=picks[j]
 const event=s.turn?.incidents?.[t.id]
 const {mastery,boost}=pickWeights(s,t,p,c)
 const n=combos(t).findIndex(([a,b,x,y],k)=>(a===j||b===j)&&picks[a]===x&&picks[b]===y&&pairProgress(t,k))
 const synergy=n<0?0:pairProgress(t,n).bonus+(event?.link||0)
 const loss=penalty(p),mods=condition(p,m,i,key,boost,mastery)
 const repeat=repeatPenalty(m,i,j,key)
 return {...mods,mastery,boost,synergy,loss,repeat,extra:mastery+boost+synergy-loss-repeat+mods.condition}
}
