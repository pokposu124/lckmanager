export const lanesForPairs=[[0,1],[2,1],[3,4]]
export const combos=t=>(t?.duos||[]).map(d=>d.pair)
export const doubleSig=(t,[a,b,x,y])=>t.players[a].signature===x&&t.players[b].signature===y
const owned=(t,[a,b,x,y])=>t.players[a].mastery[x]>0&&t.players[b].mastery[y]>0
const names=(t,[a,b])=>[t.players[a].name,t.players[b].name]
// Lifetime games keep growing. Only progress toward the bonus is capped.
export const pairSteps=d=>Math.min(14,d.steps??d.games)
export const pairBonus=d=>1+Math.floor(pairSteps(d)/7)
export function syncPairs(t){
 for(const d of t.duos||[]){
  const now=names(t,d.pair)
  if(d.members.some((p,i)=>p!==now[i])){
   if(pairSteps(d)<7)d.trained=false
   d.steps=Math.max(0,pairSteps(d)-7)
   d.members=now
  }
 }
}
export function inactive(t,n){
 const pair=t.duos[n].pair
 if(!owned(t,pair))return '미보유'
 if(doubleSig(t,pair)&&t.duos.findIndex(d=>doubleSig(t,d.pair)&&owned(t,d.pair))!==n)return '◆ 중복'
 return ''
}
export function pairProgress(t,n){
 const d=t.duos?.[n]
 if(!d?.trained||inactive(t,n))return null
 return {bonus:pairBonus(d),games:d.games}
}
export function pairError(t,pair,legacy=false){
 const [a,b,x,y]=pair,list=combos(t)
 if(!lanesForPairs.some(([i,j])=>i===a&&j===b)||x===y||(!legacy&&!owned(t,pair)))return '등록 불가'
 if(list.some(p=>p.join('|')===pair.join('|')))return '등록됨'
 if(list.filter(p=>p[0]===a).length>=2)return '정원 초과'
 if(doubleSig(t,pair)&&list.some(p=>doubleSig(t,p)))return '◆ 조합 한도'
 if([x,y].some(c=>list.filter(p=>p.includes(c)).length>=2))return '챔피언 한도'
 return ''
}
export function addPair(t,pair,games=null,legacy=false){
 if(pairError(t,pair,legacy))throw Error('invalid pair')
 t.duos.push({pair,trained:games!==null,games:games??0,members:names(t,pair)})
}
export function candidates(t,a,b){
 return Object.keys(t.players[a].mastery).flatMap(x=>Object.keys(t.players[b].mastery).map(y=>[a,b,x,y])).filter(p=>!pairError(t,p))
}
export function fillPairs(t,limit,meta=[]){
 for(let slot=1;slot<=limit;slot++)for(const [a,b] of lanesForPairs){
  if(t.duos.filter(d=>d.pair[0]===a).length>=slot)continue
  const weight=(j,c)=>{
   const p=t.players[j],m=p.mastery[c]
   if(t.style==='육성')return m+(p.signature===c?Math.max(2,29-p.age):0)
   if(t.style==='전술')return m+(meta[j]?.includes(c)?5:0)
   if(t.style==='윈나우')return m
   return m-(t.duos.some(d=>d.pair.includes(c))?4:0)
  }
  const score=([i,j,x,y])=>weight(i,x)+weight(j,y)
  const best=candidates(t,a,b).sort((x,y)=>score(y)-score(x))[0]
  if(best)addPair(t,best)
 }
}
export function canEditPairs(s,id){
 const m=s.live
 return !!s.teams[id]&&!s.market&&!s.fa&&!s.champion&&!s.turn?.incidents?.[id]?.pending&&
 (!m?.pair.includes(id)||(!m.started&&!m.bans?.length&&!m.picks?.length&&!m.sets?.length&&!m.draws?.length))
}
export function editPair(s,id,value){
 if(!canEditPairs(s,id))throw Error('locked')
 const t=s.teams[id],[op,i,j,x,y,...extra]=value.split('|')
 if(extra.length||!x||!y)throw Error('pair')
 const pair=[+i,+j,x,y]
 if(op==='add')return addPair(t,pair)
 const n=t.duos.findIndex(d=>d.pair.join('|')===pair.join('|'))
 if(op!=='drop'||n<0)throw Error('pair')
 t.duos.splice(n,1)
}

export function countPairs(s,m){
 m.pair.forEach((id,i)=>{
  const t=s.teams[id]
  t.duos.forEach(({pair:[a,b,x,y]},n)=>{
   if(m.bySide[i][a]===x&&m.bySide[i][b]===y&&pairProgress(t,n)){
    const d=t.duos[n]
    d.steps=Math.min(14,pairSteps(d)+1)
    d.games++
   }
  })
 })
}
