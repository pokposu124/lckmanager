import {formRates} from './career.mjs'
import {syncPairs} from './duos.mjs'
import {tradeLimit,amount3} from './cap.mjs'
import {roles} from './data.mjs'
import {recruit} from './fans.mjs'
export const money={initial:20,cup:[30,15,10],win:1,loss:0.5}
export const personalities=['윈나우','육성','실리','보수','전술']
const sum=a=>a.reduce((v,n)=>v+n,0)
const ability=p=>sum(Object.values(p.ability))/4
const form=p=>p.recent?.length?sum(p.recent)/p.recent.length:.5
const baseValue=p=>Math.round(40*ability(p)/6+25*p.potential/13+15*Math.min(1,sum(Object.values(p.mastery))/9)+10*form(p)+10*Math.max(0,30-p.age)/13)
export const value=p=>amount3(baseValue(p)*(100+formRates(p).trade)/100)
export const penalty=p=>Math.ceil((p.adapt||0)/2)
export function finance(s){
 for(const [i,id] of s.ids.entries()){
 const t=s.teams[id]
 t.cash??=money.initial
 t.style??=personalities[i%5]
 t.ledger??=[]
 }
 s.news??=[]
 s.windows??=[]
}
function pay(t,n,label){
 t.cash=amount3(t.cash+n)
 t.ledger.push({label,n})
}
export function record(s,m,historical=false){
 for(const id of m.pair){
 const t=s.teams[id]
 if(m.type==='RS')pay(t,id===m.win?money.win:money.loss,m.id)
 }
 for(const id of new Set(m.sets.flatMap(z=>z.pair))){
 for(const p of s.teams[id].players){
 const played=m.sets.filter(z=>z.pair.includes(id))
 for(const z of played){
 p.games=(p.games||0)+1
 p.wins=(p.wins||0)+Number(z.win===id)
 p.recent=[...(p.recent||[]),Number(z.win===id)].slice(-10)
 }
 if(!historical&&p.adapt)p.adapt--
 }
 }
}
export function prize(s,cup){
 if(s.prizes)return
 cup.placement.slice(0,3).forEach((id,i)=>pay(s.teams[id],money.cup[i],'컵 '+(i+1)+'위'))
 s.prizes=true
}
export function windowAt(s){
 if(!s.windows||s.market||s.champion)return
 const n=s.history.length
 const name=!s.cup?(n===0?'컵 개막 전':null):({0:'컵 종료 후',45:'1라운드 종료 후',90:'2라운드 종료 후'})[n]
 if(name&&!s.windows.includes(name)){
 s.windows.push(name)
 s.market={name,offers:[],done:[],moved:[],serial:0}
 }
}
function evaluate(s,id,p){
 const t=s.teams[id],style=t.style
 const fit=Object.keys(p.mastery).filter(c=>s.turn?.patch?.[roles.indexOf(p.role)]?.includes(c)).length
 return value(p)-(p.request&&t.players.includes(p)?5:0)+(style==='윈나우'?ability(p)*6+form(p)*5:style==='육성'?p.potential*1.5:style==='전술'?fit*3+Math.max(...Object.values(p.ability))*2:0)
}
const openOffer=o=>['대기','최종 확인 대기'].includes(o.status)
function sign(s,o){
 const m=s.market,a=s.teams[o.from],b=s.teams[o.to]
 if(!openOffer(o)||o.slots.some((j,k)=>a.players[j].name!==o.names[0][k]||b.players[j].name!==o.names[1][k])||a.cash<o.cash||b.cash< -o.cash||o.names.flat().some(n=>m.moved.includes(n)))throw Error('stale')
 if(tradeLimit(a,b,o.slots))throw Error('salary cap')
 for(const i of o.slots){
 const x=a.players[i],y=b.players[i]
 a.players[i]=y;b.players[i]=x
 recruit(a,y);recruit(b,x)
 delete x.request;delete y.request
 x.tenure=y.tenure=1
 x.adapt=y.adapt=4
 m.moved.push(x.name,y.name)
 }
 syncPairs(a);syncPairs(b)
 pay(a,-o.cash,'트레이드 '+o.to);pay(b,o.cash,'트레이드 '+o.from)
 o.status='성사'
 s.news.unshift({...o,window:m.name})
 for(const z of m.offers)if(openOffer(z)&&(z.names.flat().some(n=>m.moved.includes(n))||s.teams[z.from].cash<z.cash||s.teams[z.to].cash< -z.cash))z.status='만료'
}
function offer(s,from,to,slots,cash){
 const m=s.market,a=s.teams[from],b=s.teams[to]
 if(!s.ids.includes(to)||from===to||m.done.includes(to)||!Array.isArray(slots)||!slots.length||slots.length>5||new Set(slots).size!==slots.length||slots.some(i=>!Number.isInteger(i)||i<0||i>4)||!Number.isInteger(cash*2)||typeof cash!=='number'||cash>a.cash||-cash>b.cash)throw Error('terms')
 if(tradeLimit(a,b,slots))throw Error('salary cap')
 const names=[a,b].map(t=>slots.map(i=>t.players[i].name))
 if(names.flat().some(n=>m.moved.includes(n)))throw Error('moved')
 const o={id:++m.serial,from,to,slots,cash,names,status:'대기'}
 m.offers.unshift(o)
 return o
}
function judge(s,o,needsConfirmation=false){
 const a=s.teams[o.from],b=s.teams[o.to]
 const balance=sum(o.slots.map(i=>evaluate(s,o.to,a.players[i])-evaluate(s,o.to,b.players[i])))+o.cash
 const rank=id=>s.history.filter(g=>g.type==='RS'&&g.win===id).length
 const rival=s.cup&&rank(o.to)>0&&Math.abs(rank(o.to)-rank(o.from))<=2
 const need=({보수:6,실리:3}[b.style]||1)+(rival?2:0)+(o.cash<0&&b.cash+o.cash<5?3:0)
 if(balance>=need){if(needsConfirmation)o.status='최종 확인 대기';else sign(s,o);return}
 o.status='거절'
 const ask=Math.ceil((o.cash+need-balance)*2)/2
 if(ask<=a.cash&&ask>=-b.cash){
 o.status='역제안'
 offer(s,o.to,o.from,o.slots,-ask)
 }
}
function propose(s,id,targets){
 const m=s.market,a=s.teams[id],options=[]
 for(const to of targets){
 if(id===to||m.done.includes(to))continue
 const b=s.teams[to]
 a.players.forEach((p,i)=>{
 const q=b.players[i]
 if([p,q].some(x=>m.moved.includes(x.name)))return
 const delta=evaluate(s,id,q)-evaluate(s,id,p)
 const cash=Math.min(Math.floor(a.cash*2)/2,Math.max(-Math.floor(b.cash*2)/2,Math.round(value(q)-value(p))))
 if(delta>=cash-1&&!tradeLimit(a,b,[i]))options.push({to,i,cash,score:delta-cash+Math.random()})
 })
 }
 const best=options.sort((x,y)=>y.score-x.score)[0]
 if(best)return offer(s,id,best.to,[best.i],best.cash)
}
export function marketAction(s,me,humans,cmd,v){
 const m=s.market
 if(!m||m.done.includes(me))throw Error('closed')
 const old=m.offers.find(x=>x.id===v?.id&&x.status==='대기')
 if(cmd==='offer'){
 if(v.id!=null){
 if(!old||old.to!==me||old.from!==v.to)throw Error('counter')
 old.status='역제안'
 }
 const o=offer(s,me,v.to,v.slots,v.cash)
 if(!humans.includes(o.to))judge(s,o,true)
 }else if(cmd==='invite'){
 if(m.invited?.includes(me))throw Error()
 ;(m.invited??=[]).push(me)
 for(const id of s.ids.filter(x=>!humans.includes(x)))if(propose(s,id,[me]))break
 }else if(cmd==='finish'){
 m.done.push(me)
 for(const o of m.offers)if(openOffer(o)&&[o.from,o.to].includes(me))o.status='만료'
 if(humans.every(id=>m.done.includes(id))){
 const bots=s.ids.filter(x=>!humans.includes(x))
 for(const id of bots){
 const o=propose(s,id,bots)
 if(o)judge(s,o)
 }
 for(const t of Object.values(s.teams))for(const p of t.players)delete p.request
 delete s.market
 }
 }else if(cmd==='finalize'||cmd==='cancel'){
 const o=m.offers.find(x=>x.id===v?.id&&x.from===me&&openOffer(x))
 if(!o||m.done.includes(o.to))throw Error('invalid')
 if(cmd==='cancel')o.status='취소'
 else if(o.status==='최종 확인 대기')sign(s,o)
 else throw Error('not accepted')
 }else if(old&&old.to===me&&cmd==='accept'){
 if(humans.includes(old.from))old.status='최종 확인 대기'
 else sign(s,old)
 }
 else if(old&&old.to===me&&cmd==='reject')old.status='거절'

 else throw Error('invalid')
}
export function aiOffers(s,humans){
 const m=s.market
 if(!m||!humans.length||m.sent)return
 m.sent=true
 const bots=s.ids.filter(id=>!humans.includes(id))
 for(const to of humans)for(const id of bots)if(propose(s,id,[to]))break
}
