import {amount3} from './cap.mjs'
import {sponsor,rank} from './fans.mjs'
import {career,assignSignature} from './career.mjs'
import {combos,pairProgress,inactive,fillPairs} from './duos.mjs'
import {patch,bonuses,migratePairs} from './patch.mjs'
import {windowAt} from './market.mjs'
export const statCap=8
export const attrs=['라인전','한타','운영','변수창출']
export const roll=()=>1+Math.floor(Math.random()*6)
export const rating=p=>attrs.reduce((n,k)=>n+p.ability[k],0)/4
export const random=a=>a[Math.floor(Math.random()*a.length)]
export function init(s){
 for(const t of Object.values(s.teams)){
 delete t.meet; t.links??=[]
 for(const p of t.players)if(!p.ability){
 p.age??=17+Math.floor(Math.random()*12)
 p.potential??=Math.max(0,30-p.age)
 p.ability=Object.fromEntries(attrs.map(k=>[k,2+Math.floor(Math.random()*4)]))
 p.mastery=Object.fromEntries(Object.keys(p.mastery).sort(()=>Math.random()-.5).slice(0,3).map((c,i)=>[c,3-i]))
 }
 }
 capAbilities(s)
 career(s)
 migratePairs(s)
 return s
}
import {positions} from './roster.mjs'
import {pool} from './data.mjs'
export const eventTitles=['솔랭 1위 달성','신챔피언 발견','스폰서 투자','팀워크 폭발','솔랭 연패','선수 간 불화','이적 요청','메타 부적응','개인 훈련 요청']
export function fullPool(s,p){
 return s.poolLimit===4&&Object.keys(p.mastery).length>=4
}
export function canForget(s,id,p){
 return fullPool(s,p)&&!s.market&&!s.fa&&!s.champion&&!s.turn?.incidents?.[id]?.pending&&
  (!s.live?.pair.includes(id)||blocked(s)||(!s.live.started&&!s.live.bans?.length&&!s.live.picks?.length&&!s.live.sets?.length))
}
export function forgetChampion(s,id,value){
 const [index,c,name]=String(value).split('|')
 const p=s.teams[id]?.players[Number(index)]
 if(!p||p.name!==name||!canForget(s,id,p)||!Object.hasOwn(p.mastery,c))throw Error('invalid removal')
 delete p.mastery[c]
}
export function trainingRule(p,c,s={}){
 const target=(p.mastery[c]||0)+1
 const signature=p.signature===c,max=signature?6:5
 const blocked=(!Object.hasOwn(p.mastery,c)&&fullPool(s,p))||target>max||
  (!signature&&target===5&&Object.entries(p.mastery).some(([k,v])=>k!==p.signature&&v>=5))
 const cost=Number(target>=3)
 return {target,blocked,max,cost,bonus:Number(signature&&cost),need:cost?target:0,available:!blocked&&(!cost||p.potential>0)}
}
export function capAbilities(s){
 let changed=false
 for(const p of [...Object.values(s.teams).flatMap(t=>t.players),...(s.fa?.agents||[]).map(a=>a.p)]){
 for(const k of attrs)if(p.ability?.[k]>statCap){p.ability[k]=statCap;changed=true}
 }
 return changed
}
export function capMastery(s){
 let changed=false
 for(const p of [...Object.values(s.teams).flatMap(t=>t.players),...(s.fa?.agents||[]).map(a=>a.p)]){
 if(assignSignature(p))changed=true
 if(p.mastery?.[p.signature]>6){p.mastery[p.signature]=6;changed=true}
 const high=Object.keys(p.mastery||{}).filter(c=>c!==p.signature&&p.mastery[c]>=5).sort((a,b)=>p.mastery[b]-p.mastery[a])
 high.forEach((c,i)=>{
 const max=i?4:5
 if(p.mastery[c]>max){p.mastery[c]=max;changed=true}
 })
 }
 return changed
}
function trainable(p){
 return Object.keys(p.mastery).filter(c=>!trainingRule(p,c).blocked)
}
export function answerEvent(s,id,choice,dice=roll){
 const t=s.teams[id],e=s.turn?.incidents?.[id]
 if(!e?.pending||s.market||!['fund','team','rest'].includes(choice))throw Error('event closed')
 const p=t.players[2]
 if(p.name!==e.player)throw Error('roster changed')
 if(choice==='fund'){
 if(fullPool(s,p)||!pool.includes(e.champ)||trainingRule(p,e.champ).blocked)throw Error('mastery limit')
 if(!(t.cash>=2))throw Error('funds')
 const d=dice()
 t.cash=amount3(t.cash-2);(t.ledger??=[]).push({label:'개인 훈련 지원',n:-2})
 e.text='개인 훈련 지원 −2억 · D6 '+d
 const bonus=Number(p.signature===e.champ)
 if(bonus)e.text+=' + 1(시그니처)'
 if(d+bonus>=4){p.mastery[e.champ]++;e.text+=' · 숙련도 +1'}
 else e.text+=' · 실패'
 }else if(choice==='team'){
 for(const x of t.players)if(x.adapt>0)x.adapt--
 e.link=1
 e.text='팀 훈련 · 전원 적응 기간 1경기 단축 · 이번 턴 시너지 +1 추가'
 }else{
 const before=p.form
 p.form=Math.min(3,p.form+1)
 e.text='휴식 · 폼 '+before+' → '+p.form
 }
 e.pending=false
}
export function teamEvent(s,id,human,rng=Math.random){
 const turn=s.turn,t=s.teams[id],events=turn.incidents??={}
 if(Object.hasOwn(events,id))return
 events[id]=null
 const chance=rng()
 if(chance>=.35&&(chance>=.40||rank(t)<3))return
 const sample=a=>a[Math.floor(rng()*a.length)]
 const eligible=[0,1,2,3,4,5,6,7,8].filter(k=>k!==6||t.players.some(p=>!p.request))
 const kinds=(chance>=.35?[0,1,2,3]:eligible).filter(k=>k===1?t.players.some(p=>!fullPool(s,p)):k===8?!fullPool(s,t.players[2]):true)
 const kind=sample(kinds)
 const options=t.players.filter(p=>kind===1?!fullPool(s,p):kind===4?p.form>-3:kind===6?!p.request:true)
 const p=kind===8?t.players[2]:sample(options.length?options:t.players)
 const e=events[id]={title:eventTitles[kind],kind,player:p.name,n:turn.n}
 switch(kind){
 case 0:p.potential++;e.text='포텐셜 +1 → '+p.potential;break
 case 1:{
 const available=pool.filter(c=>positions[c].includes(p.role)&&!(c in p.mastery))
 const choices=available.length?available:trainable(p)
 if(!choices.length){p.potential++;e.text='훈련 가능한 챔피언 없음 · 포텐셜 +1';break}
 e.champ=sample(choices)
 p.mastery[e.champ]=(p.mastery[e.champ]||0)+1
 e.text=available.length?'챔피언풀 추가 · 숙련도 +1':'숙련도 +1'
 break
 }
 case 2:
 delete e.player;t.cash=amount3((t.cash??20)+5)
 ;(t.ledger??=[]).push({label:e.title,n:5})
 e.text='구단 자금 +5억';break
 case 3:delete e.player;e.link=1;e.text='이번 턴 시너지 발동 시 두 선수에게 각각 +1 추가';break
 case 4:p.form=Math.max(-3,p.form-1);e.text='솔랭 연패로 폼 하락 · 현재 '+p.form;break
 case 5:{
 const q=sample(t.players.filter(x=>x!==p))
 for(const x of [p,q])x.adapt=(x.adapt||0)+2
 e.text=q.name+' 선수와 불화 · 두 선수 적응 기간 +2경기'
 break
 }
 case 6:p.request=true;e.text='다음 이적시장 마감까지 이적 희망 · AI 협상에 반영';break
 case 7:e.text='이번 턴 해당 선수의 메타 보너스 +2 → +1';break
 case 8:
 const targets=trainable(p)
 if(!targets.length){e.link=1;e.text='개인 훈련 완료 · 이번 턴 시너지 +1';break}
 e.champ=sample(targets);e.pending=true
 e.text='주전 미드가 개인 훈련을 요청했습니다. 행동력 소모 없이 결정하세요.'
 if(!human)answerEvent(s,id,sample(t.cash>=2?['fund','team','rest']:['team','rest']))
 }
}

export function manage(s,id,input,dice=roll){
 const [kind,i,k]=input.split('|'),t=s.teams[id],p=t.players[kind==='시너지'?0:i],turn=s.turn
 if(turn?.incidents?.[id]?.pending||!turn?.ap[id]||!p?.ability)throw Error('turn')
 let log=p.name+' '+kind+' '+k
 if(kind==='분석'){
 const d=dice(),revealed=turn.scouts[id]??=[]
 const left=s.future.flat().filter(c=>!revealed.includes(c))
 if(!left.length)throw Error('all known')
 if(d>=4)revealed.push(random(left))
 log='메타분석 · D6 '+d+(d>=4?' · 다음 패치 1개 발견':' · 실패')
 }else if(kind==='시너지'){
 const d=t.duos.find(o=>o.pair.join('|')===input.split('|').slice(2).join('|'))
 if(i!=='v2'||!d||inactive(t,t.duos.indexOf(d))||d.trained)throw Error('combo')
 d.trained=true
 log='시너지 훈련 · '+d.pair.slice(2).join(' + ')+' · 각각 +1'
 }else if(kind==='팀워크'&&p.adapt>0){
 p.adapt--
 log=p.name+' 팀워크 훈련 · 적응까지 '+p.adapt+'경기'
 }else{
 if(kind==='코칭'&&p.ability[k]>=statCap)throw Error('stat cap')
 const skill=rating(p)
 const rule=kind==='훈련'?trainingRule(p,k,s):null
 if(rule?.blocked)throw Error('mastery limit')
 if(rule&&!rule.available)throw Error('no potential')
 if(!rule&&skill>6)throw Error('skill')
 const d=rule?.need===0?0:dice()
 const known=k in p.mastery
 let success
 if(kind==='코칭'&&attrs.includes(k)&&p.potential>0){
 success=d>skill
 if(success){p.potential--;p.ability[k]++}
 }else if(kind==='훈련'&&pool.includes(k)){
 success=d+rule.bonus>=rule.need
 if(success){p.potential-=rule.cost;p.mastery[k]=rule.target}
 }else throw Error('invalid')
 log+=(rule?(rule.need?' · D6 '+d+(rule.bonus?' + 시그니처 1':'')+' / '+rule.need+' 이상':' · 확정'):' · D6 '+d+' / 기량 '+skill)+(success?' · 성공':' · 실패 · '+(kind==='코칭'?'능력치와 포텐셜 유지':'숙련도와 포텐셜 유지'))
 if(success&&kind==='코칭')log+=' · '+k+' '+(p.ability[k]-1)+' → '+p.ability[k]+' · 포텐셜 '+(p.potential+1)+' → '+p.potential
 if(success&&kind==='훈련')log+=(known?' · 숙련도 +'+(p.mastery[k]-1)+' → +'+p.mastery[k]:' · 신규 습득 · 숙련도 +1')+(rule.cost?' · 포텐셜 '+(p.potential+1)+' → '+p.potential:' · 포텐셜 소모 없음')
 }
 log+=' · 행동력 '+turn.ap[id]+' → '+(turn.ap[id]-1)
 turn.ap[id]--
 ;(turn.logs[id]??=[]).push(log)
}
export function patchCount(s){
 return (s.cup?.history.length||0)+s.history.length
}
export function patchNumber(s){
 return 1+Math.floor(patchCount(s)/20)
}
export function refreshPool(s,id,i){
 const t=s.teams[id],p=t.players[i],turn=s.turn
 if(!turn?.ap[id]||!canForget(s,id,p)||Object.keys(p.mastery).length!==4)return false
 const meta=new Set(turn.patch?.[i]||[])
 const event=turn.incidents?.[id]
 const boost=event?.kind===7&&event.player===p.name?1:2
 const links=new Map()
 combos(t).forEach(([a,b,x,y],n)=>{
  if(i!==a&&i!==b)return
  const skill=pairProgress(t,n)
  if(skill)links.set(i===a?x:y,skill.bonus)
 })
 const score=c=>(p.mastery[c]||1)+(c===p.signature?3:0)+(meta.has(c)?boost:0)+(links.get(c)||0)
 const weakest=Object.keys(p.mastery).filter(c=>c!==p.signature&&p.mastery[c]<4&&!meta.has(c)&&!links.has(c))
  .sort((a,b)=>score(a)-score(b))[0]
 if(!weakest)return false
 const candidates=pool.filter(c=>positions[c].includes(p.role)&&!(c in p.mastery)&&score(c)>score(weakest))
 if(!candidates.length)return false
 const best=Math.max(...candidates.map(score))
 const next=random(candidates.filter(c=>score(c)===best))
 forgetChampion(s,id,i+'|'+weakest+'|'+p.name)
 manage(s,id,'훈련|'+i+'|'+next)
 const logs=turn.logs[id]
 logs[logs.length-1]=weakest+' 삭제 · '+logs.at(-1)
 return true
}
export function synergyTargets(t){
 const targets=t.duos.map((d,n)=>n).filter(n=>!t.duos[n].trained&&!inactive(t,n))
 return targets
}
export function openDay(s,humans,rng=Math.random){
 windowAt(s)
 const m=s.live
 if(!m||s.market)return
 const n=Math.floor(s.history.length/10)+1,key='batch-'+n
 if(s.turn&&!s.turn.key.startsWith('batch-'))Object.assign(s.turn,{key,n})
 if(!m.started&&!m.sets.length&&!m.draws.length&&!m.bans.length&&!m.picks.length){
 const pending=m.pair.filter(id=>humans.includes(id)&&!m.ready?.includes(id))
 if(pending.length)s.ready={key:[s.cup?'season':'cup',m.id,s.rev].join('/'),pending}
 else delete s.ready
 }
 const previous=s.turn||s.cup?.turn
 const patchId=patchNumber(s)
 // Legacy saves retain their current picks until the next boundary.
 const priorId=previous?.patchId??(s.turn?patchId:Math.ceil((s.cup?.history.length||0)/20))
 const rotate=!previous?.patch||priorId!==patchId
 const current=rotate?(s.future||patch()):previous.patch
 const scouts=rotate?{}:previous.scouts||{}
 if(rotate||!s.future)s.future=patch()
 if(s.turn?.key===key){
 Object.assign(s.turn,{patch:current,patchId,scouts})
 delete s.turn.meta;delete m.meta
 return
 }
 const active=s.ids.filter(x=>!s.out.includes(x))
 if(s.turn?.incidents)(s.eventLog??=[]).unshift(s.turn.incidents)
 s.previousActions=s.turn?.logs
 s.turn={key,n,patch:current,patchId,scouts,ap:Object.fromEntries(active.map(x=>[x,3])),logs:{}}
 sponsor(s)
 for(const id of active)teamEvent(s,id,humans.includes(id),rng)
 for(const id of active.filter(x=>!humans.includes(x))){
 const t=s.teams[id]
 t.duos=t.duos.filter((d,n)=>!inactive(t,n))
 fillPairs(t,2,current)
 let trained=false
 while(s.turn.ap[id]){
 const i=Math.floor(Math.random()*5),p=t.players[i]
 const missing=synergyTargets(t)
 const target=t.duos[missing[0]]
 const known=Object.keys(p.mastery).filter(c=>trainingRule(p,c,s).available)
 const focus=p.signature&&trainingRule(p,p.signature,s).available
 const choices=focus&&Math.random()<.5?[p.signature]:fullPool(s,p)||Math.random()<.6&&known.length?known:pool.filter(c=>positions[c].includes(p.role)&&trainingRule(p,c,s).available)
 const coachable=attrs.filter(k=>p.ability[k]<statCap)
 const cmd=target&&!trained?'시너지|v2|'+target.pair.join('|'):p.adapt?'팀워크|'+i:coachable.length&&p.potential&&rating(p)<6&&Math.random()<.55?'코칭|'+i+'|'+random(coachable):choices.length?'훈련|'+i+'|'+random(choices):'분석|0'
 if(cmd.startsWith('훈련|')&&!cmd.endsWith('|'+p.signature)&&refreshPool(s,id,i))continue
 if(cmd.startsWith("시너지|"))trained=true
 manage(s,id,cmd)
 }
 }
}
export const blocked=s=>!!s.market||Object.values(s.turn?.incidents||{}).some(e=>e?.pending)||Object.values(s.turn?.ap||{}).some(Boolean)
export const order='ABABABabbaabBABAbaab'
export function draft(s,m){
 const locked=m.sets.flatMap(z=>z.picks),i=m.bans.length+m.picks.length
 if(i===20){
 const side=m.plans[0].length<5?0:1,j=m.plans[side].length,owner=m.pair[side]
 return {owner,side,locked,plan:true,options:attrs,label:s.teams[owner].players[j].role+' 운영방식',player:s.teams[owner].players[j]}
 }
 const ch=order[i],ban=ch===ch.toUpperCase(),side=m.first^Number(ch.toLowerCase()==='b'),owner=m.pair[side]
 const options=pool.filter(c=>!locked.includes(c)&&!m.bans.includes(c)&&!m.picks.includes(c))
 return {owner,side,locked,ban,options,label:(i+1)+'/20 '+(ban?'밴':'픽')}
}
const beats={'라인전':'한타','한타':'운영','운영':'변수창출','변수창출':'라인전'}
export const matchup=(mine,other)=>mine&&other&&beats[mine]===other?4:mine&&other&&beats[other]===mine?-1:0
export function recentPlans(s,m,name){
 const counts=Object.fromEntries(attrs.map(k=>[k,0]))
 let n=0
 // Only completed sets, including earlier sets of this series.
 for(const games of [[m],s.history||[],s.cup?.history||[]]){
  for(let i=games.length-1;i>=0;i--){
   const sets=games[i]?.sets||[]
   for(let j=sets.length-1;j>=0;j--){
    for(const lane of sets[j].lanes||[]){
     const v=lane.values.find(x=>x.player===name)
     if(!v||!Object.hasOwn(counts,v.key))continue
     counts[v.key]++
     if(++n===10)return {counts,n}
    }
   }
  }
 }
 return {counts,n}
}
export function resolveSet(s,m,dice=roll){
 const lanes=s.teams[m.pair[0]].players.map(({role},j)=>{
 const values=m.pair.map((id,i)=>{
 const t=s.teams[id],p=t.players[j],key=m.plans[i][j],champ=m.bySide[i][j]
 const base=p.ability[key],mods=bonuses(s,m,i,j,key)
 const advantage=matchup(key,m.plans[1-i][j])
 const die=dice(),daily=[-2,-1,0,0,1,2][die-1]
 return {key,champ,player:p.name,base,...mods,advantage,die,daily,total:base+mods.extra+advantage+daily}
 })
 return {role,values,d:Math.sign(values[0].total-values[1].total)}
 })
 const delta=lanes.reduce((n,x)=>n+x.d,0)
 return {lanes,side:delta===0?null:Number(delta<0),time:1400+Math.floor(Math.random()*1200)}
}
