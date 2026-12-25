export function transition(s){
 delete s.firstStand
 if(s.cup||!s.champion)return s
 const {future,news,windows}=s
 delete s.future
 return {extensions:s.extensions,poolLimit:s.poolLimit,pairVersion:s.pairVersion,coachVersion:s.coachVersion,year:s.year,archive:s.archive,events:s.events,signings:s.signings,future,news:news?.slice(),windows:windows?.slice(),cup:s,ids:s.ids,teams:structuredClone(s.teams),history:[],out:[],pi:[],po:[],rev:s.rev}
}
function robin(ids,round){
 const a=ids.slice(),games=[]
 if(a.length%2)a.push(null)
 for(let day=1;day<a.length;day++){
 for(let i=0;i<a.length/2;i++){
 const pair=[a[i],a[a.length-1-i]]
 if(pair.includes(null))continue
 if(round===2)pair.reverse()
 games.push({id:'R'+round+'-'+(games.length+1),type:'RS',round,day,bo:3,pair})
 }
 a.splice(1,0,a.pop())
 }
 return games
}
export function fixtures(s){
 const games=[...robin(s.ids,1),...robin(s.ids,2)]
 if(s.split){
 const [a,b]=s.split.map(ids=>robin(ids,3))
 a.forEach((m,i)=>games.push({...m,id:'L-'+(i+1)},{...b[i],id:'U-'+(i+1)}))
 }
 return games
}
export function standings(s,ids=s.ids){
 const rows=ids.map(id=>{
 const games=s.history.filter(m=>m.type==='RS'&&m.pair.includes(id))
 const w=games.filter(m=>m.win===id).length
 const d=games.reduce((n,m)=>n+(m.score[0]-m.score[1])*(m.pair[0]===id?1:-1),0)
 return {id,w,l:games.length-w,d}
 }).sort((a,b)=>b.w-a.w||b.d-a.d)
 rows.forEach((t,i)=>t.rank=i&&rows[i-1].w===t.w&&rows[i-1].d===t.d?rows[i-1].rank:i+1)
 return rows
}
function resolve(s,ids,key){
 const rows=standings(s,ids),order=[]
 for(const row of rows){
 const tied=rows.filter(t=>t.rank===row.rank&&!order.includes(t.id))
 let best=tied[0].id
 for(const other of tied.slice(1)){
 const id='TB-'+key+'-'+order.length+'-'+best+'-'+other.id
 const game=s.history.find(m=>m.id===id)
 if(!game)return {id,type:'TB',bo:3,pair:[best,other.id]}
 best=game.win
 }
 order.push(best)
 }
 return order
}
export function seasonNext(s){
 const count=s.history.filter(m=>m.type==='RS').length
 if(count<90)return fixtures(s).find(g=>!s.history.some(m=>m.id===g.id))
 if(!s.split){
 const order=resolve(s,s.ids,'R2')
 if(!Array.isArray(order))return order
 s.split=[order.slice(0,5),order.slice(5)]
 }
 if(count<110)return fixtures(s).find(g=>!s.history.some(m=>m.id===g.id))
 if(!s.finalRanks){
 const ranks=s.split.map((ids,i)=>resolve(s,ids,i?'Rise':'Legend'))
 for(const r of ranks)if(!Array.isArray(r))return r
 s.finalRanks=ranks
 }
 const [l,r]=s.finalRanks
 s.out=r.slice(3)
 s.pi=[l[4],...r.slice(0,3)]
 const game=(type,i,pair)=>({id:type+'-M'+i,type,bo:5,pair})
 const p=i=>s.history.find(m=>m.id==='PI-M'+i)
 const o=i=>s.history.find(m=>m.id==='PO-M'+i)
 if(!p(1))return game('PI',1,[l[4],r[0]])
 if(!p(2))return game('PI',2,[r[1],r[2]])
 s.out.push(p(2).lose)
 if(!p(3))return game('PI',3,[p(1).lose,p(2).win])
 s.out.push(p(3).lose)
 s.po=[...l.slice(0,4),p(1).win,p(3).win]
 for(const i of [5,6,8,9,10])if(o(i))s.out.push(o(i).lose)
 const options=()=>[o(1).win,o(2).win]
 const pairs=[
 ()=>[l[2],p(3).win],()=>[l[3],p(1).win],
 ()=>[l[0],s.topPick],()=>[l[1],options().find(id=>id!==s.topPick)],
 ()=>[o(1).lose,o(2).lose],()=>[o(5).win,o(3).lose],
 ()=>[o(3).win,o(4).win],()=>[o(4).lose,o(6).win],
 ()=>[o(7).lose,o(8).win],()=>[o(7).win,o(9).win]]
 for(let i=1;i<=10;i++)if(!o(i)){
 if(i===3&&!s.topPick)return {owner:l[0],options:options(),label:'레전드 1위 · PO-M3 상대 지명',key:'topPick'}
 return game('PO',i,pairs[i-1]())
 }
 s.champion=o(10).win
 s.placement=[s.champion,...s.out.slice(-7).reverse(),...r.slice(3)]
 return {done:true}
}
