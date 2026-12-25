import {podium} from './fans.mjs'
import {updateForm,recoverForm,settle,pog,bestRound,coachName} from './career.mjs'
import {positions} from './roster.mjs'
import {record} from './market.mjs'
import {combos,pairProgress,countPairs} from './duos.mjs'
import {bonuses} from './patch.mjs'
import {init,attrs,rating,draft,resolveSet,random,openDay,blocked} from './manager.mjs'
import {standings} from './season.mjs'
import {seasonNext} from './season.mjs'
import {sample,pool} from './data.mjs'
const sum=a=>a.reduce((x,y)=>x+y,0),avg=a=>sum(a)/a.length
const snake=[0,1,1,0,0,1,1,0]
export function create(data=sample()){
 const ids=data.map(t=>t.id),bag=ids.slice(),draw=()=>bag.splice(Math.floor(Math.random()*bag.length),1)[0]
 return init({coachVersion:1,ids,teams:Object.fromEntries(data.map(t=>[t.id,t])),groups:[[draw()],[draw()]],history:[],out:[],pi:[],po:[],rev:0})
}
export function stats(s){
 const rows=Object.fromEntries(s.ids.map(id=>{
 const g=s.groups.findIndex(a=>a.includes(id))
 return [id,{id,g,seed:g<0?0:s.groups[g].indexOf(id)+1,w:0,l:0,sw:0,sl:0,d:0,p:0,beat:[],times:[],wins:[]}]
 }))
 for(const m of s.history.filter(m=>m.type==='G')){
 for(const id of m.pair){
 const t=rows[id]
 if(m.win===id){t.w++;t.p+=m.bo===5?2:1;t.beat.push(m.lose)}else t.l++
 for(const set of m.sets){
 t.times.push(set.time)
 if(set.win===id){t.sw++;t.wins.push(set.time)}else t.sl++
 }
 t.d=t.sw-t.sl
 }}
 const all=Object.values(rows)
 const rank=(a,t)=>1+a.filter(x=>x.w>t.w||x.w===t.w&&x.d>t.d).length
 for(const t of all){
 t.time=t.wins.length?avg(t.wins):1e9
 for(const k of ['local','global'])t[k]=sum(t.beat.map(id=>5.5-rank(k==='local'?all.filter(x=>x.g===rows[id].g):all,rows[id])/2))
 }
 function sort(ids,k){
 const cmp=(a,b)=>b.w-a.w||b.d-a.d||b[k]-a[k]||a.time-b.time
 const a=ids.map(id=>rows[id]).sort(cmp)
 a.forEach((t,i)=>t[k+'Rank']=i&& !cmp(t,a[i-1])?a[i-1][k+'Rank']:i+1)
 return a
 }
 const groups=s.groups.map(a=>sort(a,'local')),points=groups.map(a=>sum(a.map(t=>t.p))),diff=groups.map(a=>sum(a.map(t=>t.d)))
 return {groups,points,diff,combined:sort(s.ids,'global')}
}
export function schedule(s){
 const [a,b]=s.groups
 return [1,2,3,4,0].flatMap((n,i)=>a.map((id,j)=>({id:'G'+(5*i+j+1),type:'G',week:1+Math.floor(i/2),bo:n?3:5,pair:[id,b[(j+n)%5]]})))
}
const pick=(owner,options,label)=>({owner,options,label})
function next(s){
 const [a,b]=s.groups
 if(s.first==null)return pick(a[0],['선지명','후지명'],'지명 순서 선택')
 if(a.length+b.length<10)return pick(s.groups[snake[a.length+b.length-2]^s.first][0],s.ids.filter(x=>!a.includes(x)&&!b.includes(x)),(a.length+b.length-1)+'순위 그룹 지명')
 const h=s.history,by=id=>h.find(m=>m.id===id)
 if(h.length<25)return schedule(s).find(m=>!by(m.id))
 const {groups,points,diff,combined}=stats(s)
 // Resolve a tied block by playing for each remaining slot in turn.
 function resolve(rows,key){
 const result=[]
 for(const t of rows){
 const tied=rows.filter(x=>x[key]===t[key]&&!result.includes(x.id))
 if(!tied.length)continue
 let champ=tied[0].id
 for(const other of tied.slice(1)){
 const id='TB-'+key+'-'+result.length+'-'+champ+'-'+other.id
 if(!by(id))return {id,type:'T',bo:3,pair:[champ,other.id]}
 champ=by(id).win
 }
 result.push(champ)
 }
 return result
 }
 const ranks=groups.map(g=>resolve(g,'localRank'))
 for(const r of ranks)if(!Array.isArray(r))return r
 s.ranks=ranks
 const delta=points[0]-points[1]||diff[0]-diff[1]
 if(!delta&&!by('GT'))return {id:'GT',type:'GT',bo:5,pair:ranks.map(r=>r[4])}
 const g=s.winnerGroup=delta?Number(delta<0):by('GT').side
 const w=ranks[g],l=ranks[1-g]
 s.out=[l[4]]
 const candidates=[...w.slice(2),...l.slice(1,4)]
 const p=resolve(combined.filter(t=>candidates.includes(t.id)),'globalRank')
 if(!Array.isArray(p))return p
 s.pi=p
 const P=i=>by('PI-M'+i),O=i=>by('PO-M'+i)
 const match=(i,pair,type='PI')=>({id:type+'-M'+i,type,pair,bo:type==='PI'&&i<5?3:5})
 for(const i of [1,2,5])if(P(i))s.out.push(P(i).lose)
 if(!P(1))return match(1,[p[2],p[5]])
 if(!P(2))return match(2,[p[3],p[4]])
 const opts=[P(1).win,P(2).win]
 if(!s.piPick)return {...pick(p[0],opts,'PI-M3 상대 지명'),key:'piPick'}
 if(!P(3))return match(3,[p[0],s.piPick])
 if(!P(4))return match(4,[p[1],opts.find(x=>x!==s.piPick)])
 if(!P(5))return match(5,[P(3).lose,P(4).lose])
 const q=s.po=[w[0],w[1],l[0],...[P(3).win,P(4).win].sort((x,y)=>p.indexOf(x)-p.indexOf(y)),P(5).win]
 for(const i of [3,6,8,9,10])if(O(i))s.out.push(O(i).lose)
 if(!s.poPick)return {...pick(q[2],q.slice(3),'PO-M1 상대 지명'),key:'poPick'}
 const losers=()=>[O(4).lose,O(5).lose].sort((x,y)=>q.indexOf(x)-q.indexOf(y))
 const winners=()=>[O(1).win,O(2).win]
 const pairs=[()=>[q[2],s.poPick],()=>q.slice(3).filter(x=>x!==s.poPick),()=>[O(1).lose,O(2).lose],()=>[q[0],s.topPick],()=>[q[1],winners().find(x=>x!==s.topPick)],()=>[O(3).win,losers()[1]],()=>[O(4).win,O(5).win],()=>[O(6).win,losers()[0]],()=>[O(7).lose,O(8).win],()=>[O(7).win,O(9).win]]
 for(let i=1;i<=10;i++)if(!O(i)){
 if(i===4&&!s.topPick)return {...pick(q[0],winners(),'PO-M4 상대 지명'),key:'topPick'}
 return match(i,pairs[i-1](),'PO')
 }
 s.champion=O(10).win;s.placement=[s.champion,...s.out.slice(-5).reverse()]
 return {done:true}
}
export function strength(s,id){
 const t=s.teams[id],recent=s.history.filter(m=>m.pair.includes(id)).slice(-5)
 return t.power*.4+avg(t.players.map(p=>rating(p)*9+Object.keys(p.mastery).length))+(recent.length?avg(recent.map(m=>Number(m.win===id))):t.form)*10
}
export function ai(s,a){
 if(a.options.includes('선지명'))return '선지명'
 function score(x){
 if(!a.key)return strength(s,x)
 const h=s.history.filter(m=>m.pair.includes(x)&&m.pair.includes(a.owner))
 const lane=avg(s.teams[a.owner].players.map((p,i)=>Math.tanh((rating(p)-rating(s.teams[x].players[i]))/10)))
 return 1/(1+Math.exp((strength(s,x)-strength(s,a.owner)-lane*5+sum(h.map(m=>m.win===x?2:-2)))/8))
 }
 return a.options.slice().sort((x,y)=>score(y)-score(x))[0]
}
function startSet(s,m){
 const ranks=m.pair.map(id=>{
 if(m.type==='PI'&&s.pi.length===6)return s.pi.indexOf(id)
 if(m.type==='PO')return s.po.indexOf(id)
 if(s.cup)return standings(s).find(t=>t.id===id).rank
 return stats(s).combined.find(t=>t.id===id).globalRank
 })
 delete m.swapDone
 m.teamBans=[[],[]]
 m.rollSeed??=Math.floor(Math.random()*1000000)
 m.first=ranks[0]===ranks[1]?random([0,1]):Number(ranks[0]>ranks[1])
 m.bySide=[Array(5).fill(null),Array(5).fill(null)];m.plans=[[],[]];m.bans=[];m.picks=[]
}
export function action(s){
 if(!s.live){
 const m=s.cup?seasonNext(s):next(s)
 if(m.done)podium(s)
 if(!m.pair)return m
 s.live={...m,sets:[],score:[0,0],draws:[]}
 }
 if(!s.live.bySide)startSet(s,s.live)
 return draft(s,s.live)
}
function draftLinks(s,a){
 const t=s.teams[a.owner],slots=s.live.bySide[a.side],available=new Set(a.options)
 const priorities=new Map()
 combos(t).forEach(([i,j,c,d],n)=>{
 const progress=pairProgress(t,n)
 if(!progress)return
 if(slots[i]?slots[i]!==c:!available.has(c))return
 if(slots[j]?slots[j]!==d:!available.has(d))return
 const bonus=progress.bonus+(s.turn?.incidents?.[a.owner]?.link||0)
 for(const [lane,champ,other,partner] of [[i,c,j,d],[j,d,i,c]]){
 if(slots[lane])continue
 const support=Math.min(3,t.players[other].mastery[partner]||0)
 const priority=slots[other]?5+2*bonus:2+bonus+support*.5
 const key=lane+'|'+champ
 priorities.set(key,Math.max(priorities.get(key)||0,priority))
 }
 })
 return priorities
}
function botPick(s,a){
 const priorities=draftLinks(s,a)
 const m=s.live,team=s.teams[a.owner],slots=m.bySide[a.side]
 const meta=s.turn?.patch
 const free=team.players.flatMap((p,i)=>slots[i]?[]:[i])
 const legal=free.map(i=>({i,pool:a.options.filter(c=>positions[c]?.includes(team.players[i].role))}))
 legal.sort((a,b)=>a.pool.length-b.pool.length)
 // Reserve a flex pick for the lane that has the fewest choices left.
 const scarce=legal.find(x=>x.pool.length>0&&x.pool.length<=5)
 const candidates=new Map()
 for(const {i,pool} of scarce?[scarce]:legal){
 const p=team.players[i]
 for(const c of pool){
 const link=priorities.get(i+'|'+c)||0
 const score=(meta?.[i]?.includes(c)?2:0)+(p.mastery[c]||-1)+((c in p.mastery)?0.25:0)+link+Math.random()
 if(!candidates.has(c)||score>candidates.get(c).score)candidates.set(c,{choice:c,position:i,score,link})
 }
 }
 if(!candidates.size)return {choice:random(a.options),position:free[0]}
 const [best,next]=[...candidates.values()].sort((x,y)=>y.score-x.score)
 return !best.link&&!scarce&&Math.max(...m.score)<Math.floor(m.bo/2)&&next?.score>best.score-1?next:best
}
function bot(s,a){
 const m=s.live,t=s.teams[a.owner]
 if(a.plan){
 if(m.draws.length&&Math.random()<.35)return random(attrs)
 const score=k=>a.player.ability[k]+bonuses(s,m,a.side,m.plans[a.side].length,k).extra
 return attrs.slice().sort((x,y)=>score(y)-score(x))[0]
 }
 const opponents=s.teams[m.pair[1-a.side]].players
 const meta=s.turn?.patch
 const protectedPicks=new Set([...draftLinks(s,a).keys()].map(k=>k.split('|')[1]))
 const value=c=>(protectedPicks.has(c)?-20:0)+Math.max(...opponents.map((p,j)=>(meta?.[j]?.includes(c)?2:0)+(c in p.mastery?p.mastery[c]+0.25:0)))
 return a.options.map(c=>[c,value(c)+Math.random()]).sort((x,y)=>y[1]-x[1])[0][0]
}
export function upsetForm(s,set,side){
 const strength=set.pair.map(id=>Math.round(avg(s.teams[id].players.map(rating))*100))
 const gap=strength[1-side]-strength[side]
 const bonus=gap>=100?2:gap>=50?1:0
 if(!bonus)return
 set.upset={gap:gap/100,bonus,win:set.pair[side],lose:set.pair[1-side]}
 set.pair.forEach((id,i)=>s.teams[id].players.forEach((p,j)=>{
  const v=set.lanes[j].values[i]
  v.laneForm=p.form
  p.form=Math.max(-3,Math.min(3,p.form+(i===side?bonus:-bonus)))
  v.formAfter=p.form
 }))
}
export const simulate=resolveSet
export function step(s,choice,engine=simulate,position,humans=[]){
 if(s.market||s.ready||s.review)throw Error("pending set confirmation")
 const a=action(s)
 if(a.done)return
 if(choice==null&&s.live&&!a.plan&&!a.ban){
 const selection=botPick(s,a)
 choice=selection.choice
 position=selection.position
 }else choice??=s.live?bot(s,a):ai(s,a)
 if(!a.options.includes(choice))throw Error('invalid choice')
 s.rev++
 if(!s.live){
 if(a.key)s[a.key]=choice
 else if(s.first==null)s.first=a.options.indexOf(choice)
 else s.groups.find(g=>g[0]===a.owner).push(choice)
 return
 }
 const m=s.live
 if(!a.plan){
 if(a.ban)(m.teamBans??=[[],[]])[a.side].push(choice)
 m[a.ban?'bans':'picks'].push(choice)
 if(!a.ban){
 const players=s.teams[a.owner].players,slots=m.bySide[a.side]
 const free=players.map((_,i)=>i).filter(i=>!slots[i])
 const priority=i=>players[i].mastery[choice]??-1
 const index=position===undefined?free.sort((i,j)=>priority(j)-priority(i))[0]:position
 if(!free.includes(index))throw Error('position')
 slots[index]=choice
 }
 return
 }
 m.plans[a.side].push(choice)
 if(m.plans[1].length<5)return
 const result=engine(s,m),{side}=result
 const set={...result,teamBans:m.teamBans,pair:m.pair,bans:m.bans,picks:m.picks,bySide:m.bySide,plans:m.plans,first:m.first}
 if(side===null){m.draws.push({...set,number:m.sets.length+1});startSet(s,m);return}
 updateForm(s,set)
 countPairs(s,m)
 m.sets.push({...set,win:m.pair[side]})
 m.sets.at(-1).pog=pog(m.sets.at(-1))
 if(++m.score[side]>m.bo/2){
 if(s.history.some(x=>x.id===m.id))throw Error('duplicate')
 if(m.type!=='GT')upsetForm(s,m.sets.at(-1),side)
 recoverForm(s,m)
 s.history.push({...m,side,win:m.pair[side],lose:m.pair[1-side]})
 const finished=s.history.at(-1)
 finished.coaches=m.pair.map(id=>coachName(s.teams[id]))
 settle(s,finished)
 if(m.type==='RS')bestRound(s,m.round)
 if(s.windows)record(s,s.history.at(-1))
 s.live=null
 }else{
 const pending=set.pair.filter(id=>humans.includes(id))
 if(pending.length)s.review={key:[s.cup?'season':'cup',m.id,m.sets.length,s.rev].join('/'),pending}
 if(m.type==='GT')m.pair=s.ranks.map(r=>r[m.sets.length%2?0:4])
 startSet(s,m)
 }
}
export function advance(s,humans=[],manual=[],limit=1,managed=false){
 const start=s.history.length
 for(let i=0;i<20000&&s.history.length-start<limit;i++){
 const a=action(s)
 if(managed)openDay(s,humans)
 if(s.ready||s.review||a.done||blocked(s)||(managed&&a.plan&&s.live.pair.some(id=>manual.includes(id)))||(s.live?manual:humans).includes(a.owner))break
 step(s,undefined,simulate,undefined,managed?humans:[])
 }
 return action(s)
}
