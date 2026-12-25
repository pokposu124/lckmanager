import {syncPairs} from './duos.mjs'
import {canExtend,canHire,settleCaps,amount3} from './cap.mjs'
import {rank,price,recruit,fanMatch,popular} from './fans.mjs'
import {roles,pool} from './data.mjs'
import {positions} from './roster.mjs'
export const traits={
 '빅게임 헌터':'플레이오프 +1','클러치':'마지막 3·5세트 +2','라인전의 신':'라인전 선택 +1','메타 적응왕':'메타 픽 +1','장인':'숙련도 3 이상 +1','육각형':'모든 능력치 4 이상 +1','슬로우 스타터':'첫 세트 −1, 이후 +1','주사위형':'매치마다 −2~+2','유리멘탈':'직전 세트 패배 시 −1','역전의 명수':'세트 열세 +1'
}
export const forms=['슬럼프','부진','저조','보통','양호','좋음','절정']
export const calls=['미드 차이 보여드릴게요','밴픽부터 이겼는데요?','한 세트도 안 드립니다','장인픽 풀어도 이깁니다','감독 차이 보여드립니다']
export const rules=['미드 과반 승리','매치 승리 + 메타·시너지 합계 우위','무실세트 승리','상대 최고 숙련도 챔피언을 직접 밴하지 않고 승리','모든 세트에서 상성 승리 수 우위']
const sum=a=>a.reduce((n,x)=>n+x,0)
const pick=a=>a[Math.floor(Math.random()*a.length)]
const hash=n=>Array.from(n).reduce((v,c)=>(Math.imul(v,31)+c.charCodeAt(0))>>>0,7)
const clamp=x=>Math.max(-2,Math.min(2,x))
const signatures={
 Siwoo:'크산테',Sharvel:'키아나',Chovy:'사일러스',Ruler:'이즈리얼',Cloud:'바드',
 Zeus:'제이스',Oner:'리 신',Faker:'아지르',Peyz:'제리',Keria:'바드',
 Kiin:'크산테',Canyon:'니달리',Zeka:'아칼리',Gumayusi:'바루스',Career:'카르마',
 PerfecT:'레넥톤',Raptor:'자르반 4세',Bdd:'아지르',Taeyoon:'케이틀린',Kellin:'룰루',
 Doran:'나르',Kanavi:'바이',ShowMaker:'르블랑',Smash:'카이사',Delight:'알리스타',
 Thanatos:'레넥톤',Vincenzo:'비에고',VicLa:'아리',Noah:'카이사',Quantum:'니코',
 Kingen:'아트록스',Pyosik:'킨드레드',Calix:'탈리야',Deft:'징크스',Andil:'노틸러스',
 HaeTae:'나르',Lucid:'리 신',Scout:'오리아나',Viper:'카이사',Duro:'라칸',
 Casting:'럼블',GIDEON:'세주아니',Roamer:'오로라',Teddy:'이즈리얼',Namgung:'엘리스',
 DuDu:'크산테',Cuzz:'렉사이',Ucal:'탈리야',deokdam:'진',Bluffing:'바드'
}
export function assignSignature(p){
 if(p.signature)return false
 const best=Object.keys(p.mastery||{}).sort((a,b)=>p.mastery[b]-p.mastery[a])
 p.signature=signatures[p.name]||best[0]||pool.find(c=>positions[c].includes(p.role))
 return !!p.signature
}
export function profile(p,year){
 assignSignature(p)
 const seed=hash(p.name)
 p.form??=0
 p.traits??=[Object.keys(traits)[[0,1,2,3,4,5,6,7,9][seed%9]],...(seed%5===0?['유리멘탈']:[])]
 p.until??=year+seed%3
 p.salary??=Math.max(1,Math.round(sum(Object.values(p.ability))/4)-1)
}
export function career(s){
 s.year??=s.teams.T1?.season||2027
 s.archive??=[]
 for(const t of Object.values(s.teams)){
 t.fans??=0
 for(const p of t.players)profile(p,s.year)
 }
}
// Apply only when a decisive set is committed. Keep the pre-set form for replays.
export function updateForm(s,set){
 set.lanes.forEach(({values},j)=>{
  // Older replays included form in the combined modifier.
  for(const v of values)v.formScore=v.total-(v.condition??0)+clamp(v.trait??0)
  const d=Math.sign(values[0].formScore-values[1].formScore)
  set.pair.forEach((id,i)=>{
   const p=s.teams[id].players[j]
   p.form=Math.max(-3,Math.min(3,(p.form??0)+(i===0?d:-d)))
   values[i].formAfter=p.form
  })
 })
}
export function recoverForm(s,m,rng=Math.random){
 const seen=new Set()
 for(const set of [...m.sets].reverse())set.pair.forEach((id,i)=>{
  if(seen.has(id))return
  seen.add(id)
  s.teams[id].players.forEach((p,j)=>{
   const v=set.lanes[j].values[i]
   if(v.recoveredForm!=null)return
   const chance=[0,.3,.6,.8][Math.abs(p.form)]
   if(chance&&rng()<chance)p.form-=Math.sign(p.form)
   v.recoveredForm=p.form
  })
 })
}
export function condition(p,m,i,key,boost,mastery){
 const tags=p.traits||[],j=m.sets.length,last=m.sets.at(-1)
 const effects=[Number(m.type==='PO'),m.bo===j+1?2:0,Number(key==='라인전'),Number(boost>0),Number(mastery>=3),Number(Math.min(...Object.values(p.ability))>=4),j?1:-1,hash(m.id+'-'+p.name+'-'+(m.rollSeed||0))%5-2,last&&last.win!==m.pair[i]?-1:0,Number(m.score[i]<m.score[1-i])]
 const trait=sum(Object.keys(traits).map((t,n)=>tags.includes(t)?effects[n]:0)),form=p.form||0
 return {trait,form,condition:clamp(trait)}
}
export function taunt(s,id,which){
 const m=s.live
 if(!s.ready?.pending.includes(id)||m.type==='GT'||m.calls?.[id]||!Number.isInteger(which)||!calls[which])throw Error('taunt')
 const opponent=s.teams[m.pair.find(x=>x!==id)]
 const target=opponent.players.flatMap(p=>Object.entries(p.mastery)).sort((a,b)=>b[1]-a[1])[0]?.[0]
 ;(m.calls??={})[id]={which,target}
}
// 2027 LCK staff announced by December 9, https://www.etoday.co.kr/news/view/2658735
export const staff={GEN:'류 유상욱',HLE:'모글리 이재하',T1:'로치 김강희',DK:'씨맥 김대호',KT:'스코어 고동빈',BRO:'쏭 김상수',NS:'댄디 최인규',BFX:'래더 신형섭',KRX:'헬퍼 권영재',DNS:'꿍 유병준'}
export function coachName(t){return t.coach||staff[t.id]||'AI'}
export function bestRound(s,round){
 if(![1,2,3].includes(round)||s.bestRounds?.[round])return
 const matches=s.history.filter(m=>m.type==='RS'&&m.round===round)
 if(matches.length!==(round===3?20:45))return
 const groups=Array.from({length:5},()=>new Map()),managers=new Map()
 for(const m of matches){
 for(const [i,id] of m.pair.entries()){
 const name=m.coaches?.[i]||(id===m.win&&m.coach)||coachName(s.teams[id]),key=id+'|'+name
 const row=managers.get(key)||{id,name,w:0,d:0}
 row.w+=Number(id===m.win);row.d+=m.score[i]-m.score[1-i]
 managers.set(key,row)
 }
 for(const z of m.sets){
 const star=z.pog||pog(z)
 z.lanes.forEach((lane,j)=>lane.values.forEach(({player:name,total},i)=>{
 const group=groups[j],row=group.get(name)||{name,id:m.pair[i],pog:0,w:0,d:0}
 const delta=total-lane.values[1-i].total
 row.pog+=Number(name===star&&z.win===m.pair[i])
 row.w+=Number(delta>0);row.d+=delta;row.id=m.pair[i]
 group.set(name,row)
 }))
 }
 }
 const cmp=(a,b)=>b.w-a.w||b.d-a.d||a.name.localeCompare(b.name)
 const players=groups.map(g=>[...g.values()].sort((a,b)=>b.pog-a.pog||cmp(a,b))[0])
 const coach=[...managers.values()].sort(cmp)[0]
 ;(s.bestRounds??={})[round]={round,players,coach}
}
export function pog(z){
 const i=z.pair.indexOf(z.win)
 if(i<0||!z.lanes?.length)return
 return z.lanes.map(l=>({name:l.values[i].player,d:l.values[i].total-l.values[1-i].total})).sort((x,y)=>y.d-x.d)[0].name
}
export function settle(s,m){
 for(const z of m.sets)z.pog=pog(z)
 for(const [id,c] of Object.entries(m.calls||{})){
 if(c.success!==undefined)continue
 const i=m.pair.indexOf(id),won=m.win===id
 const mods=(z,i,k)=>sum(z.lanes.map(l=>k?l.values[i].advantage:l.values[i].boost+l.values[i].synergy))
 const wins=m.sets.filter(z=>z.lanes[2].d===(i?-1:1)).length
 c.success=[wins>m.sets.length/2,won&&sum(m.sets.map(z=>mods(z,i)-mods(z,1-i)))>0,won&&!m.score[1-i],won&&!!c.target&&m.sets.every(z=>!(z.teamBans?.[i]||[]).includes(c.target)),m.sets.every(z=>mods(z,i,true)>mods(z,1-i,true))][c.which]
 if(c.success){
 const t=s.teams[id]
 t.cash=(t.cash||0)+1
 ;(t.ledger??=[]).push({label:m.id+' 도발 성공',n:1})
 }
 }
 fanMatch(s,m)
}
function stats(games){
 const rows=new Map()
 for(const m of games)for(const z of m.sets){
 const star=z.pog||pog(z)
 for(const [j,l] of (z.lanes||[]).entries())for(const [i,x] of l.values.entries()){
 if(!x.player)continue
 const r=rows.get(x.player)||{name:x.player,j,g:0,w:0,d:0,pog:0,edge:0,champ:{},record:{}}
 rows.set(x.player,r)
 r.id=z.pair[i];r.g++;r.pog+=Number(star===x.player);r.edge+=Number(x.advantage>0)
 const other=l.values[1-i],win=Number(x.total>other.total)
 r.w+=win;r.d+=x.total-other.total
 for(const [map,key,v] of [[r.champ,x.champ,Number(z.win===r.id)],[r.record,other.player,win]]){
 const pair=map[key]??=[0,0];pair[0]+=v;pair[1]++
 }
 }
 }
 return [...rows.values()].sort((a,b)=>b.pog-a.pog||b.d-a.d||b.w-a.w||a.name.localeCompare(b.name))
}
export function awards(s){
 const games=s.history.filter(m=>m.type==='RS'),rows=stats(games)
 const player=r=>r?r.id+' · '+r.name:'해당 없음'
 const final=stats(s.history.filter(m=>m.id==='PO-M10')).filter(r=>r.id===s.champion)
 const rookies=Object.values(s.teams).flatMap(t=>t.players).filter(p=>p.debut===s.year||(!p.debut&&s.year===2027&&p.age<=19)).map(p=>p.name)
 const moves=(s.news||[]).filter(o=>o.status==='성사').flatMap(o=>o.names.flat())
 const imports=rows.filter(r=>moves.includes(r.name)||s.signings?.some(z=>z.name===r.name&&z.from!==z.to))
 const draft=s.ids.map(id=>[id,sum(games.flatMap(m=>m.sets).filter(z=>z.win===id).flatMap(z=>z.lanes.map(l=>{const x=l.values[z.pair.indexOf(id)];return x.boost+x.synergy}))) ]).sort((a,b)=>b[1]-a[1])
 const medals={'정규시즌 MVP':player(rows[0]),'파이널 MVP':player(final[0]),'최고의 감독':s.champion,'신인상':player(rows.find(r=>rookies.includes(r.name))),'최고의 영입':player(imports[0]),'아쉬운 영입':player(imports.length>1?imports.at(-1):null),'밴픽의 신':draft[0][0]}
 const all=[0,1,2].map(n=>roles.map((_,j)=>player(rows.filter(r=>r.j===j)[n])))
 const record=s.ids.map(id=>({id,w:s.history.filter(m=>m.win===id).length,l:s.history.filter(m=>m.lose===id).length}))
 return {year:s.year,cup:s.cup?.champion,champion:s.champion,medals,all,record,rows}
}
function rookie(year,j,num){
 const mastery={},available=pool.filter(c=>positions[c].includes(roles[j]))
 while(Object.keys(mastery).length<3)mastery[pick(available)]=1+Math.floor(Math.random()*2)
 const name=pick(['Rune','Mist','Nox','Echo','Ray','Pine','Vale','Aero','Flint','Wave'])+year+'x'+num
 const p={name,role:roles[j],age:17,potential:13,debut:year,mastery,until:year,salary:1,ability:Object.fromEntries(['라인전','한타','운영','변수창출'].map(k=>[k,2+Math.floor(Math.random()*3)]))}
 profile(p,year);return p
}
export function formRates(p){
 const n=p.form||0
 return {trade:n*5,renewal:Math.sign(n)*Math.max(0,Math.abs(n)-1)*5||0}
}
export function salaryDemand(p){
 const recent=(p.recent||[]).slice(-10),games=recent.length,wins=sum(recent)
 const star=Number(popular(p))
 const form=games<5?0:wins/games>=.8?2:wins/games>=.6?1:0
 const base=amount3(p.salary+star+form),rate=formRates(p).renewal
 return {games,wins,star,form,base,rate,salary:Math.max(.5,amount3(base*(100+rate)/100))}
}
export function offerTerms(s,id,p,offer){
 const {salary,star,form}=salaryDemand(p)
 const turn=[s.year,s.cup?'LCK':'CUP',s.turn?.n||0].join('/')
 const last=p.refusal?.id===id&&p.refusal.turn===turn?p.refusal:null
 const matches=s.history.filter(m=>m.type!=='GT'&&(m.win===id||m.lose===id)).slice(-10)
 const wins=matches.filter(m=>m.win===id).length
 const poor=matches.length>=5&&wins/matches.length<.4
 const penalty=(poor?20:0)+(p.request?30:0)
 const max=amount3(salary+penalty/20)
 const floor=last?amount3(last.offer+.5):.5
 const min=Math.min(max,amount3(salary+Math.ceil(amount3(floor-salary)*2)/2))
 const base=offer>=salary?100+amount3(offer-salary)*20:Math.round(100*offer/salary)-10-star*10-form*5
 const chance=Math.max(5,Math.min(100,base-penalty))
 return {chance,min,max,turn,last,poor,wins,games:matches.length,valid:offer>=min&&offer<=max&&offer===amount3(offer)&&Number.isInteger(amount3(offer-salary)*2)}
}
export function extendContract(s,id,input,rng=Math.random){
 const [name,term,quote,end,bid=quote]=input.split('|'),years=Number(term)
 const p=s.teams[id]?.players.find(x=>x.name===name)
 if(!p||p.extension||s.fa||s.champion||![1,2,3].includes(years)||p.until!==Number(end))throw Error('contract')
 const salary=Number(bid)
 const terms=offerTerms(s,id,p,salary)
 if(!canExtend(s.teams[id],p,salary))throw Error('salary cap')
 if(Number(quote)!==salaryDemand(p).salary||!terms.valid)throw Error('salary')
 if(terms.chance<100&&rng()*100>=terms.chance){
 p.refusal={id,turn:terms.turn,offer:salary,years}
 return false
 }
 delete p.refusal
 const start=p.until+1
 p.until+=years
 p.extension={start,salary}
 ;(s.extensions??=[]).unshift({id,name,start,years,salary,until:p.until})
 // A pending trade was quoted on the old terms.
 for(const o of s.market?.offers||[])if(['대기','최종 확인 대기'].includes(o.status)&&o.names.flat().includes(name))o.status='만료'
 return true
}
export function renewBots(s,humans){
 if(!s.cup||s.champion||s.market||s.fa||s.botsExtended||s.history.length<90)return
 s.botsExtended=true
 for(const id of s.ids.filter(id=>!humans.includes(id))){
 const t=s.teams[id]
 const candidates=t.players.filter(p=>!p.extension&&p.until===s.year&&!p.request&&p.age<34)
 const merit=p=>sum(Object.values(p.ability))+(p.seasonPog||0)+salaryDemand(p).form+(p.age<=22?2:0)
 for(const p of candidates.sort((a,b)=>merit(b)-merit(a)).slice(0,2)){
 const ask=salaryDemand(p).salary
 if(merit(p)<16||ask>t.cash+5||!canExtend(t,p,ask))continue
 extendContract(s,id,[p.name,p.age<=24?2:1,ask,p.until].join('|'))
 }
 }
}
export function ageDecline(p){
 if(p.age<26)return []
 const keys=Object.keys(p.ability).filter(k=>p.ability[k]>1),changed=[]
 while(keys.length&&changed.length<2){
 const [k]=keys.splice(Math.floor(Math.random()*keys.length),1)
 p.ability[k]--
 changed.push(k)
 }
 return changed
}
export function renew(s,create){
 if(!s.champion||!s.cup)throw Error('season')
 const year=s.year+1,{rows,...honors}=awards(s),teams=structuredClone(Object.values(s.teams))
 settleCaps(s,teams)
 const agents=[],events=[]
 let num=0
 for(const t of teams){
 const grant=rank(t)>=4?45:35
 t.season=year;t.ledger=[];t.cash=(t.cash??20)+grant;t.links=[]
 t.starSignings=[];t.lastSponsor=0
 t.players=t.players.map((p,j)=>{
 if(p.extension&&p.extension.start<=year){
 p.salary=p.extension.salary
 delete p.extension
 }
 p.age++;p.seasonPog=0;p.form=0;p.recent=[];p.games=p.wins=p.adapt=0
 if(p.age<=22)p.potential=Math.min(13,p.potential+2)
 const losses=ageDecline(p)
 if(losses.length)events.push(t.id+' '+p.name+' · '+p.age+'세 · '+losses.map(k=>k+' −1').join(' / '))
 const retire=p.age>=35||(p.age>=31&&Math.random()<.15*(p.age-30))
 if(retire||p.until<year){
 if(!retire)agents.push({p,from:t.id})
 const r=rookie(year,j,++num)
 events.push(t.id+' '+p.name+(retire?' 은퇴':' FA')+' → '+r.name+' 데뷔')
 return r
 }
 return p
 })
 const payroll=amount3(sum(t.players.map(p=>p.salary)))
 t.cash=Math.max(0,t.cash-payroll);t.cash=amount3(t.cash)
 if(t.capReceipt.tax)t.ledger.push({label:'전 시즌 사치세',n:-t.capReceipt.tax})
 if(t.capReceipt.share)t.ledger.push({label:'사치세 배분',n:t.capReceipt.share})
 t.ledger.push({label:'시즌 지원금',n:grant},{label:'연봉 지급',n:-payroll})
 }
 const next=create(teams)
 next.poolLimit=s.poolLimit
 Object.assign(next,{year,events,signings:[],archive:[...s.archive,honors],fa:{agents,done:[]}})
 return next
}
export function signAgent(s,id,value){
 const [name,term]=value.split('|'),years=Number(term),fa=s.fa,t=s.teams[id]
 const a=fa.agents.find(z=>z.p.name===name),j=a?roles.indexOf(a.p.role):-1,old=t.players[j]
 if(!a||fa.done.includes(id)||![1,2,3].includes(years)||old?.debut!==s.year||old?.signed||t.cash<price(t,a.p))throw Error('contract')
 const p=a.p
 if(!canHire(t,p,a.from))throw Error('salary cap')
 if(a.from!==id)p.tenure=1
 s.events.push(id+' '+old.name+' 신인 자리 → '+p.name+' 영입')
 p.until=s.year+years-1;p.signed=true;t.players[j]=p
 syncPairs(t)
 const cost=price(t,p)
 t.cash=amount3(t.cash-cost);t.ledger.push({label:p.name+' FA 연봉',n:-cost})
 if(a.from!==id)recruit(t,p)
 s.signings.push({name,from:a.from,to:id,years,salary:p.salary})
 fa.agents.splice(fa.agents.indexOf(a),1)
}
export function finishFA(s,humans){
 if(!s.fa||!humans.every(id=>s.fa.done.includes(id)))return
 for(const id of s.ids.filter(x=>!humans.includes(x))){
 for(const z of [...s.fa.agents].sort((a,b)=>b.p.salary-a.p.salary)){
 if(s.teams[id].players[roles.indexOf(z.p.role)].debut===s.year&&!s.teams[id].players[roles.indexOf(z.p.role)].signed&&s.teams[id].cash>=price(s.teams[id],z.p)&&canHire(s.teams[id],z.p,z.from))signAgent(s,id,z.p.name+'|'+pick([1,2,3]))
 }
 }
 for(const t of Object.values(s.teams))t.power=sum(t.players.map(p=>sum(Object.values(p.ability))))/5
 delete s.fa
}

