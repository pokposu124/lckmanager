// Salaries are in 억. Keep settlement and team balances precise to 0.001억.
export const amount3=n=>Math.round(n*1000)/1000
export const discount=p=>(p.tenure||1)>=5?40:(p.tenure||1)>=3?20:0
export const capTotal=(players,extended=false)=>amount3(players.reduce((n,p)=>
 n+(extended&&p.extension?p.extension.salary:p.salary)*(100-discount(p))/100,0))
export const luxuryTax=n=>amount3(Math.max(0,n-20)+Math.max(0,n-23))
export const withinCap=players=>capTotal(players)<=25&&capTotal(players,true)<=25
export const canExtend=(t,p,salary)=>salary<=p.salary||withinCap(t.players.map(q=>q===p?{...q,extension:{salary}}:q))
export const canHire=(t,p,from)=>withinCap(t.players.map(q=>q.role===p.role?(from===t.id?p:{...p,tenure:1}):q))
export function tradeLimit(a,b,slots){
 const after=(t,u)=>t.players.map((p,i)=>slots.includes(i)?{...u.players[i],tenure:1}:p)
 if(!withinCap(after(a,b)))return a.id
 if(!withinCap(after(b,a)))return b.id
 return null
}
// Called once on the outgoing rosters copied for the new season.
export function settleCaps(s,teams){
 const table=s.ids.map(id=>{
 const games=s.history.filter(m=>m.type==='RS'&&m.pair.includes(id))
 return {id,w:games.filter(m=>m.win===id).length,d:games.reduce((v,m)=>v+(m.score[0]-m.score[1])*(m.pair[0]===id?1:-1),0)}
 }).sort((a,b)=>b.w-a.w||b.d-a.d)
 let pool=0
 for(const t of teams){
 const used=capTotal(t.players),tax=Math.min(t.cash??0,luxuryTax(used))
 pool+=tax
 t.capReceipt={year:s.year,used,tax,rank:table.findIndex(x=>x.id===t.id)+1}
 }
 for(const t of teams){
 const r=t.capReceipt
 r.share=amount3(pool*([0,0,0,0,0,.05,.15,.20,.25,.35][r.rank-1]||0))
 t.cash=amount3((t.cash??20)-r.tax+r.share)
 for(const p of t.players)p.tenure=(p.tenure||1)+1
 }
}
