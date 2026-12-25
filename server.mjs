import {editPair} from './duos.mjs'
import {migratePairs} from './patch.mjs'
import {extendContract,renewBots,renew,bestRound,finishFA,signAgent,taunt} from './career.mjs'
import {finance,record,prize,marketAction,aiOffers} from './market.mjs'
import {forgetChampion,capAbilities,capMastery,answerEvent,init,openDay,manage,blocked} from './manager.mjs'
import {pool,sample} from './data.mjs'
import http from 'node:http'
import fs from 'node:fs'
import {create,action,step,advance,schedule} from './cup.mjs'
import {transition,fixtures} from './season.mjs'
const file=process.env.SAVE_FILE||'cup-save.json'
let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{s:create(),users:{},manual:[],version:0}

function upgradeTeams(db){
 if(capAbilities(db.s))db.version++
 if(capMastery(db.s))db.version++
 if(db.s.pairVersion!==2){migratePairs(db.s);db.version++}
 if(db.s.coachVersion)return
 if(db.room)for(const p of db.room)if(!p.name)p.ready=false
 if(db.gameStarted)for(const [i,id] of Object.values(db.users).entries())db.s.teams[id].coach??='감독 '+(i+1)
 for(const round of [1,2,3])bestRound(db.s,round)
 db.s.coachVersion=1
 db.version++
}
// Keep independent match state private. Only the requesting team's slot is projected.
function slot(d){
 const {live,ready,review}=d.s
 return {live,ready,review,clock:d.clock,pending:d.pending,confirmed:d.confirmed}
}
function install(d,x){
 const {live,ready,review,clock,pending,confirmed}=x
 Object.assign(d.s,{live,ready,review})
 Object.assign(d,{clock,pending,confirmed})
}
function focus(d,team){
 const i=d.parallel?.findIndex(x=>x.live.pair.includes(team))??-1
 if(i<0)return
 const old=slot(d)
 install(d,d.parallel[i])
 d.parallel[i]=old
}
function upcoming(s){
 const m=s.live,by=id=>s.history.find(g=>g.id===id)
 if(m.type==='G')return schedule(s)
 if(m.type==='RS')return fixtures(s).filter(g=>g.round===m.round)
 // Only independent branches with both participants already determined.
 const p=s.pi,q=s.po
 let pair
 if(m.id==='PI-M1')pair=s.cup?[p[2],p[3]]:[p[3],p[4]]
 if(!s.cup&&m.id==='PI-M3')pair=[p[1],[by('PI-M1').win,by('PI-M2').win].find(id=>id!==s.piPick)]
 if(m.id==='PO-M1')pair=s.cup?[q[3],q[4]]:q.slice(3).filter(id=>id!==s.poPick)
 if(m.id===(s.cup?'PO-M3':'PO-M4'))pair=[q[1],[by('PO-M1').win,by('PO-M2').win].find(id=>id!==s.topPick)]
 return pair?[m,{id:m.type+'-M'+(Number(m.id.split('M')[1])+1),type:m.type,bo:m.bo,pair}]:[m]
}
function parallelGames(d){
 const s=d.s,humans=Object.values(d.users)
 if(!d.gameStarted||!s.live||blocked(s)||s.market||humans.length<2)return
 const done=new Set(s.history.map(g=>g.id))
 const limit=Math.min(10-s.history.length%10,20-((s.cup?.history.length||0)+s.history.length)%20)
 const games=upcoming(s).filter(g=>!done.has(g.id)).slice(0,limit)
 const active=[s.live,...(d.parallel||[]).map(x=>x.live)]
 const busy=new Set(active.flatMap(g=>g.pair))
 for(const g of games){
 const free=g.pair.every(id=>!busy.has(id))
 g.pair.forEach(id=>busy.add(id))
 const pending=g.pair.filter(id=>humans.includes(id))
 if(!free||pending.length!==1)continue
 const live={...g,sets:[],score:[0,0],draws:[]}
 action({...s,live})
 ;(d.parallel??=[]).push({live,ready:{key:[s.cup?'season':'cup',g.id,s.rev].join('/'),pending}})
 }
 // Spectators and automatic progression always follow the earliest game.
 if(games.length&&games[0].id!==s.live.id)focus(d,games[0].pair[0])
}
function hostKey(db){
 return db.room ? db.room[0]?.key : db.host??Object.keys(db.users)[0]
}
function kick(d,token,value){
 const keys=d.room?.map(p=>p.key)??Object.keys(d.users)
 const target=keys.find((key,i)=>value===d.version+':'+i)
 if(hostKey(d)!==token||!target||target===token)throw Error()
 const team=d.users[target],s=d.s
 focus(d,team)
 ;(d.kicked??=[]).push(target)
 delete d.users[target]
 if(team)delete s.teams[team].coach
 d.manual=d.manual.filter(id=>id!==team)
 d.version++
 if(d.room){
 d.room=d.room.filter(p=>p.key!==target)
 return
 }
 const humans=Object.values(d.users)
 if(s.market&&!s.market.done.includes(team))marketAction(s,team,[...humans,team],'finish')
 if(s.turn?.incidents?.[team]?.pending)answerEvent(s,team,"team")
 if(s.turn?.ap?.[team])s.turn.ap[team]=0
 if(s.review){
 s.review.pending=s.review.pending.filter(id=>id!==team)
 if(!s.review.pending.length)delete s.review
 }
 const side=s.live?.pair.indexOf(team)
 if(side>=0&&d.pending){
 d.pending[side]=[]
 d.confirmed[side]=false
 }
 prepare(d)
 if(!blocked(d.s)&&!d.s.review&&!d.s.ready&&!d.pending&&d.s.live?.pair.includes(team)){
 advance(d.s,humans,d.manual,1,true)
 prepare(d)
 }
}
function seasonSeats(users){
 return Object.fromEntries(Object.entries(users).map(([key,id])=>[key,id==='DRX'?'KRX':id]))
}
function roomUpdate(db,token,cmd,value){
 let changed=false
 if(db.room==null){
  changed=true
  db.room=!db.s.cup&&!db.s.history.length&&db.s.market?.name==='컵 개막 전'?[]:null
  db.gameStarted=!db.room
  if(db.room)for(const key of Object.keys(db.users))db.room.push({key,last:Date.now(),ready:false})
 }
 if(!db.room)return true
 if(db.s.teams.DRX&&!db.s.history.length&&!db.s.cup&&!db.s.market?.moved?.length){
 const groups=db.s.groups.map(g=>g.map(id=>id==='DRX'?'KRX':id))
 db.s=create()
 db.s.groups=groups
 db.users=seasonSeats(db.users)
 db.manual=Object.values(db.users)
 for(const p of db.room)p.ready=false
 prepare(db)
 changed=true
 }
 const now=Date.now()
 db.room=db.room.filter(p=>{
  if(now-p.last<60000)return true
  delete db.users[p.key];changed=true;return false
 })
 let self=db.room.find(p=>p.key===token)
 if(!self&&db.room.length<10&&(!cmd||cmd==='read')){
  self={key:token,last:now,ready:false}
  db.room.push(self);changed=true
 }
 if(cmd&&cmd!=='read'){
  if(!self)throw Error()
  if(cmd==='seat'&&!self.ready&&db.s.ids.includes(value)&&!Object.values(db.users).includes(value))db.users[token]=value
  else if(cmd==='roomReady'&&db.users[token]){
   if(value==='no')self.ready=false
   else{
    const name=typeof value?.name==='string'?value.name.trim():''
    if(self.ready||!/^[가-힣a-zA-Z0-9 _-]{1,12}$/.test(name))throw Error()
    self.name=name;self.ready=true
   }
  }
  else if(cmd==='startGame'&&self===db.room[0]&&db.room.every(p=>p.ready&&p.name&&db.users[p.key])){for(const t of Object.values(db.s.teams))delete t.coach;for(const p of db.room)db.s.teams[db.users[p.key]].coach=p.name;db.s.poolLimit=4;db.host=token;db.room=null;db.gameStarted=true;prepare(db)}
  else throw Error()
  changed=true
 }
 db.manual=Object.values(db.users)
 if(changed)db.version++
 if(self&&(changed||now-self.last>=15000)){self.last=now;return true}
 return changed
}
function roomView(db,token){
 return db.room?.map(p=>({mine:p.key===token,name:p.name,team:db.users[p.key],ready:p.ready}))
}
function play(d,choice,position){
 step(d.s,choice,undefined,position,Object.values(d.users))
}
function resolvePlans(d){
 const m=d.s.live
 for(let i=0;i<2;i++){
 for(let j=m.plans[i].length;j<5;j++)play(d,d.pending[i][j])
 }
 d.pending=null;d.confirmed=null
 prepare(d)
}
function draftClock(d){
 const {s,manual}=d
 while(!s.ready&&!s.review&&s.live&&!blocked(s)&&s.live.pair.some(id=>manual.includes(id))){
 const m=s.live,a=action(s)
 if(a.plan){
 const key=[m.id,m.sets.length,m.draws.length,'both',m.pair.join('-')].join('/')
 if(!m.swapDone&&!d.pending&&!m.plans.some(row=>row.length)){
 const swapKey=key+'/swap'
 return d.clock?.key===swapKey?d.clock:{key:swapKey,end:Date.now()+20000,swap:true}
 }
 d.pending??=structuredClone(m.plans)
 d.confirmed??=[false,false]
 if(m.pair.every((id,i)=>!manual.includes(id)||d.confirmed[i])){
 resolvePlans(d)
 continue
 }
 return d.clock?.key===key?d.clock:{key,end:Date.now()+120000,shared:true}
 }
 if(!manual.includes(a.owner)){
 play(d)
 if(!s.live)prepare(d)
 continue
 }
 const stage=a.plan?'plan':m.bans.length+m.picks.length
 const key=[m.id,m.sets.length,m.draws.length,stage,a.owner].join('/')
 return d.clock?.key===key?d.clock:{key,owner:a.owner,end:Date.now()+30000}
 }
 return null
}
function expire(){
 const expired=[slot(db),...(db.parallel||[])].find(x=>x.clock&&Date.now()>=x.clock.end)
 if(!expired)return
 const d=structuredClone(db)
 focus(d,expired.live.pair[0])
 if(d.clock.swap)d.s.live.swapDone=true
 else if(d.clock.shared)resolvePlans(d)
 else {play(d);prepare(d)}
 d.version++
 save(d)
}
function save(d){
 if(d.pending&&!d.s.live?.pair.some(id=>d.manual.includes(id)))resolvePlans(d)
 d.clock=draftClock(d)
 parallelGames(d)
 fs.writeFileSync(file+'.tmp',JSON.stringify(d))
 fs.renameSync(file+'.tmp',file)
 db=d
}
function prepare(d){
 const old=d.s
 if(!old.windows){
 finance(old)
 for(const m of [...(old.cup?.history||[]),...old.history])record(old,m,true)
 if(d.pending)d.pending=d.pending.map(row=>row.slice(0,5))
 }
 init(old);finishFA(old,Object.values(d.users));action(old)
 if(old.fa)return
 // advance() may have generated a fresh copy of an already running game.
 const parked=d.parallel?.findIndex(x=>x.live.id===old.live?.id)??-1
 if(parked>=0)install(d,d.parallel.splice(parked,1)[0])
 d.s=transition(old)
 if(d.s.cup)prize(d.s,d.s.cup)
 action(d.s)
 const humans=Object.values(d.users)
 const readyKey=d.s.ready?.key
 openDay(d.s,humans)
 if(readyKey&&d.s.ready)d.s.ready.key=readyKey
 renewBots(d.s,humans)
 aiOffers(d.s,humans)
}
if(!db.s.windows&&fs.existsSync(file))fs.copyFileSync(file,file+'.before-transfer-'+Date.now()+'.bak')
if(Object.values(db.s.teams).some(t=>t.players.some(p=>p.name===t.id+' '+p.role))){
 const m=db.s.live
 if(m&&(m.picks.length||m.bans.length||m.sets.length))throw Error('Finish pending legacy draft before migration')
 fs.copyFileSync(file,file+'.'+Date.now()+'.bak')
 for(const t of sample())if(db.s.teams[t.id])Object.assign(db.s.teams[t.id],t)
 if(m)m.bySide=[Array(5).fill(null),Array(5).fill(null)]
 db.version++
}
if(!db.poolUpdate){
 if(fs.existsSync(file))fs.copyFileSync(file,file+'.'+Date.now()+'.bak')
 for(const t of sample())for(const p of t.players){const old=Object.values(db.s.teams).flatMap(z=>z.players).find(x=>x.name===p.name);if(old)old.mastery=p.mastery}
 db.poolUpdate=true;db.version++
}
upgradeTeams(db);prepare(db);save(db)
setInterval(expire,100).unref()
http.createServer(async(req,res)=>{
 try{
 const path=req.url.split('?')[0]
 if(/^\/logos\/[A-Z0-9]+\.(png|webp)$/.test(path)){
 const image=fs.readFileSync(path.slice(1))
 res.writeHead(200,{'Content-Type':path.endsWith('.png')?'image/png':'image/webp','Cache-Control':'public, max-age=86400'})
 return res.end(image)
 }
 if(/^\/players\/[a-zA-Z0-9]+$/.test(path)){
 const base=path.slice(1),ext=fs.existsSync(base+'.png')?'png':'webp'
 const image=fs.readFileSync(base+'.'+ext)
 res.writeHead(200,{'Content-Type':'image/'+ext,'Cache-Control':'public, max-age=86400'})
 return res.end(image)
 }
 if(/^\/portraits\/[A-Za-z0-9]+\.jpg$/.test(path)){
 const bytes=fs.readFileSync(path.slice(1))
 res.writeHead(200,{'Content-Type':'image/jpeg','Cache-Control':'public, max-age=86400'})
 return res.end(bytes)
 }
 res.setHeader('Cache-Control','no-store')
 if(['/','/duos.mjs','/cap.mjs','/fans.mjs','/career.mjs','/cup.mjs','/market.mjs','/patch.mjs','/data.mjs','/roster.mjs','/portraits.mjs','/season.mjs','/manager.mjs'].includes(path)){
 res.setHeader('Content-Type',path==='/'?'text/html;charset=utf-8':'text/javascript')
 return res.end(fs.readFileSync(path==='/'?'index.html':path.slice(1)))
 }
 if(path!='/api'){res.writeHead(404);return res.end()}
 let payload={}
 if(req.method==='POST'){
 let body=''
 req.setEncoding('utf8')
 for await(const part of req){body+=part;if(body.length>1024)throw Error()}
 payload=JSON.parse(body)
 }
 const token=payload.session??req.headers['x-lck-session']??req.headers.authorization
 if(typeof token!=='string'||!/^\w[\w-]{30,50}$/.test(token)){res.writeHead(401);return res.end()}
 const reading=req.method==='GET'||(req.method==='POST'&&payload.cmd==='read')
 if(db.kicked?.includes(token)){res.writeHead(410);return res.end()}
 if(!reading&&payload.cmd==='kick'){
 const updated=structuredClone(db)
 kick(updated,token,payload.value)
 save(updated)
 }else if(!reading&&payload.cmd==='restart'){
 if(hostKey(db)!==token||payload.value!==String(db.roundId??0))throw Error()
 const room=(db.room??Object.keys(db.users).map(key=>({key}))).map(({key})=>({key,last:Date.now(),ready:false}))
 room.unshift(...room.splice(room.findIndex(p=>p.key===token),1))
 const fresh={s:create(),users:seasonSeats(db.users),room,manual:Object.values(seasonSeats(db.users)),version:db.version+1,roundId:(db.roundId??0)+1,gameStarted:false,poolUpdate:true}
 prepare(fresh)
 fs.copyFileSync(file,file+'.'+Date.now()+'.bak')
 save(fresh)
 }else if(!db.gameStarted){
 const next=structuredClone(db)
 if(roomUpdate(next,token,reading?'read':payload.cmd||'invalid',payload.value)){
 save(next)
 }
 }else if(!reading){
 const {cmd,value,v,position,phase,index}=payload
 expire()
 const d=structuredClone(db)
 focus(d,d.users[token])
 if(v!==d.version&&!(cmd==='choose'&&d.clock?.owner&&payload.draftKey===d.clock.key)&&!(cmd==='swap'&&d.clock?.swap&&phase===d.clock.key)&&!(cmd==='ready'&&d.s.ready?.key===value)&&!(cmd==='setAck'&&d.s.review?.key===value)&&!(['editPlan','confirmPlan'].includes(cmd)&&d.clock?.shared&&phase===d.clock.key))throw Error()
 if(phase&&phase!==d.clock?.key)throw Error()
 const {s,users,manual}=d,me=users[token],a=action(s)
 if(!me)throw Error()
 else if(cmd==='nextSeason'){
 if(token!==hostKey(d)||!s.champion||!s.cup||String(s.year)!==value)throw Error()
 d.s=renew(s,create);d.pending=null;d.confirmed=null;d.clock=null
 }else if(s.fa){
 if(s.fa.done.includes(me))throw Error()
 if(cmd==='signFA')signAgent(s,me,value)
 else if(cmd==='finishFA')s.fa.done.push(me)
 else throw Error()
 }else if(cmd==='extendContract')extendContract(s,me,value)
 else if(cmd==='pair')editPair(s,me,value)
 else if(cmd==='forgetChampion')forgetChampion(s,me,value)
 else if(cmd==='taunt')taunt(s,me,Number(value))
 else if(s.market)marketAction(s,me,Object.values(users),cmd,value)
 else if(s.review){
 if(cmd!=='setAck'||value!==s.review.key||!s.review.pending.includes(me))throw Error()
 if(payload.direct!==undefined){
 if(typeof payload.direct!=='boolean')throw Error()
 const others=manual.filter(id=>id!==me)
 d.manual=payload.direct?[...others,me]:others
 }
 s.review.pending=s.review.pending.filter(id=>id!==me)
 if(!s.review.pending.length){
 delete s.review
 advance(s,Object.values(users),d.manual,1,true)
 }
 }
 else if(s.ready&&!blocked(s)&&cmd!=='manual'){
 if(cmd!=='ready'||value!==s.ready.key||!s.ready.pending.includes(me))throw Error()
 ;(s.live.ready??=[]).push(me)
 if(s.ready.pending.length===1){
 delete s.ready
 s.live.started=true
 advance(s,Object.values(users),manual,1,true)
 }
 }
 else if(d.clock?.swap){
 const side=s.live.pair.indexOf(me)
 if(cmd!=='swap'||side<0||!manual.includes(me)||phase!==d.clock.key||Date.now()>=d.clock.end||typeof value!=='string'||!/^[0-4]:[0-4]$/.test(value))throw Error()
 const [i,j]=value.split(':').map(Number),slots=s.live.bySide[side]
 if(i===j||!slots[i]||!slots[j])throw Error()
 ;[slots[i],slots[j]]=[slots[j],slots[i]]
 }
 else if(cmd==='manual')d.manual=manual.includes(me)?manual.filter(x=>x!==me):[...manual,me]
 else if(cmd==='event')answerEvent(s,me,value)
 else if(cmd==='manage'){
 manage(s,me,value)
 if(!blocked(s))advance(s,Object.values(users),manual,10,true)
 }
 else if(blocked(s))throw Error()
 else if(d.clock?.shared){
 const side=s.live.pair.indexOf(me)
 if(side<0||!manual.includes(me)||d.confirmed[side]||phase!==d.clock.key)throw Error()
 if(cmd==='editPlan'){
 if(!Number.isInteger(index)||index<0||index>4||!a.options.includes(value))throw Error()
 d.pending[side][index]=value
 }else if(cmd==='confirmPlan'){
 if(!Array.from({length:5},(_,i)=>a.options.includes(d.pending[side][i])).every(Boolean))throw Error()
 d.confirmed[side]=true
 }else throw Error()
 }
 else if(cmd==='choose'&&a.owner===me&&a.options.includes(value))play(d,value,position)
 else if(cmd==='run'||cmd==='one')advance(s,Object.values(users),manual,cmd==='run'&&!d.parallel?.length?10-s.history.length%10:1,true)
 else throw Error()
 prepare(d);d.version++;save(d)
 }
 const active={...db,s:{...db.s},parallel:[...(db.parallel||[])]}
 focus(active,db.users[token])
 const {s,users,manual,version}=active
 if(reading&&String(payload.v??req.headers['x-version'])===String(version)){res.writeHead(204);return res.end()}
 res.setHeader('Content-Type','application/json')
 const view=active.clock?.shared?{...s,live:{...s.live,plans:s.live.pair.map((id,i)=>id===users[token]?active.pending[i]:[])}}:s
 const me=users[token]
 function visible(state){
 const {future,cup,turn,market,...rest}=state
 return {...rest,cup:cup?visible(cup):undefined,turn:turn&&{...turn,scouts:{[me]:turn.scouts?.[me]||[]}},
 market:market&&{...market,offers:market.offers.filter(o=>[o.from,o.to].includes(me))}}
 }
 res.end(JSON.stringify({isHost:hostKey(db)===token,roundId:db.roundId??0,room:roomView(db,token),s:visible(view),manual,version,simultaneous:active.parallel.length+1,clock:active.clock,now:Date.now(),submitted:!!active.confirmed?.[s.live?.pair.indexOf(users[token])],me:users[token],humans:Object.values(users)}))
 }catch{res.writeHead(409);res.end()}
}).listen(Number(process.env.PORT||3000))
