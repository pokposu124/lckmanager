import fs from 'node:fs'
const src=fs.readFileSync('public/index.html','utf8').split('<script type=module>')[1].split('sync();setInterval')[0]
const setup="import assert from 'node:assert/strict'; import {create,advance} from './cup.mjs'; import {transition} from './season.mjs';import {renew} from './career.mjs'; const localStorage={},document={querySelector:()=>({}),querySelectorAll:()=>[],getElementById:()=>null};\n"
const test=`
s=create()
const view={s,me:'T1',humans:['T1'],manual:['T1'],isHost:true,roundId:0}
currentView=view
{
 const saved=s
 s=structuredClone(s)
 const t=s.teams.T1,d=t.duos[0],[a,b,x,y]=d.pair
 const m={pair:['GEN','T1'],sets:[],bans:[],picks:[],bySide:[Array(5).fill(null),Array(5).fill(null)]}
 s.teams.GEN.duos[0].trained=true
 const visible=()=>draftPairs(m,'T1')
 assert.equal(visible().length,0)
 assert.equal(draftPairs(m,'DK').length,0)
 d.trained=true
 assert.equal(visible().length,1)
 assert.equal(synergyList('T1',false,m).split('🔗').length,2)
 assert.equal(linkHints(m,0,a,s.teams.GEN.duos[0].pair[2]),'')
 m.bans=[y];assert.equal(visible().length,0)
 m.bans=[];m.sets=[{picks:[x]}];assert.equal(visible().length,0)
 m.sets=[];m.picks=[x];m.bySide[0][a]=x;assert.equal(visible().length,0)
 m.bySide[0][a]=null;m.bySide[1][a]=x
 assert(visible().length===1&&!visible()[0].active)
 assert(linkHints(m,1,a,x).includes(y))
 m.bySide[1][b]='다른 챔피언'
 assert.equal(linkHints(m,1,a,x),'')
 m.bySide[1][b]=y;m.picks.push(y)
 assert(visible()[0].active)
 assert(synergyList('T1',false,m).includes('발동'))
 delete t.players[b].mastery[y]
 assert.equal(visible().length,0)
 s=saved
}
for(const first of [0,1]){
 const pair=['T1','GEN'],bans=[],picks=[]
 for(const step of 'BABABabbaabBABAbaab!'){
  const label=nextDraft({pair,first,bans,picks}).replace(/<[^>]+>/g,'')
  const steps=draftTrack({pair,first,bans,picks}).split('</span>').slice(0,-1)
  const i=bans.length+picks.length
  assert.equal(steps.length,20)
  assert.equal(steps.filter(x=>x.includes('class="done"')).length,i)
  assert.equal(steps.filter(x=>x.includes('aria-current')).length,1)
  assert(steps[i].includes('aria-current="step"'))
  if(i)assert.equal(steps[i].replace(/<[^>]+>/g,''),(i+1)+' '+prevAction+prevTeam)
  const team=pair[step.toLowerCase()==='a'?first:1-first]
  var prevAction=step===step.toUpperCase()?'밴':'픽',prevTeam=team
  assert.equal(label,'→ 다음 '+(step==='!'?'픽 스왑':team+(step===step.toUpperCase()?' 밴':' 픽')))
  ;(draftOrder[bans.length+picks.length].match(/[AB]/)?bans:picks).push('x')
 }
}

assert.equal(playerRows().length,50)
assert(playerSearch().includes('data-trait'))
for(const k of metrics)for(const order of ['asc','desc']){
 Object.assign(lookup,{sort:k,order})
 const rows=playerRows()
 assert(rows.every(({stats},i)=>!i||(stats[k]-rows[i-1].stats[k])*(order==='asc'?1:-1)>=0))
}
Object.assign(lookup,{club:'T1',role:'MID',query:'이상혁'})
assert.equal(playerRows()[0].p.name,'Faker')
lookup.query=Object.keys(playerRows()[0].p.mastery)[0]
assert.equal(playerRows().length,1)
lookup.query='zzzzzzzzz'
assert(playerTable().includes('없습니다'))
Object.assign(lookup,initialSearch)
console.log('search passed')

const match={id:'test',pair:['T1','GEN'],score:[0,0],sets:[],plans:[[],[]],bySide:['T1','GEN'].map(id=>s.teams[id].players.map(p=>Object.keys(p.mastery)[0]))}
s.turn={patch:[['가렌','바이'],[],['아리']]}
const marked=previewPool({role:'TOP',mastery:{가렌:1,아리:4,바이:2}})
assert.equal(marked.split('data-meta="true"').length-1,2)
assert(marked.includes('class="poolPick"><img class="face" data-name="아리"'))
delete s.turn
s.turn={patch:[match.pair.map(id=>Object.keys(s.teams[id].players[0].mastery)[0])]}
const draftScreen=board({...match,bans:[],picks:[],first:0,bySide:[Array(5).fill(null),Array(5).fill(null)]},'')
assert.equal(draftScreen.split('masteryIcon" data-meta').length-1,match.pair.map(id=>s.teams[id].players[0]).flatMap(p=>Object.keys(p.mastery)).filter(x=>s.turn.patch[0].includes(x)).length)
for(const c of ['벡스','니달리','마스터 이','쉬바나','케인'])assert(!draftRole(c,'TOP'))
assert(!draftRole('세트','SUP'))
assert(draftRole('세트','TOP')&&draftRole('니달리','JGL'))
assert.equal(draftScreen.split('class="pickCard"').length-1,10)
assert(draftStage({type:'PO',id:'PO-M7'}).includes('UB R3'))
delete s.turn
const phone=mobileBoard({...match,bans:[],picks:[],first:0,bySide:[Array(5).fill(null),Array(5).fill(null)]},'선택창')
assert(phone.includes('duel mobileBoard')&&phone.includes('선택창')&&!phone.includes('broadcast'))
assert.equal(phone.split('class="slot"').length-1,10)
assert.equal(phone.split('lineup bans').length-1,2)
assert.equal(draftScreen.split('class="draftStats"').length-1,10)
const bannedNames=match.pair.map(id=>Object.keys(s.teams[id].players[0].mastery)[0])
const swapPlayer=s.teams.T1.players[0]
s.turn={patch:[[match.bySide[0][0]]]}
const swapText=()=>swapPanel(match,'T1').replace(/<[^>]*>/g,'')
assert.equal(swapText().split('메타 +').length-1,10)
assert(swapText().includes('숙련도 +'+swapPlayer.mastery[match.bySide[0][0]]+' · 메타 +2'))
s.turn.incidents={T1:{kind:7,player:swapPlayer.name}}
assert(swapText().includes('메타 +1'))
swapChoice={key:phase,index:0}
assert(swapText().includes('교환 후 숙련도 '+(s.teams.T1.players[1].mastery[match.bySide[0][0]]?'+'+s.teams.T1.players[1].mastery[match.bySide[0][0]]:'-1')+' · 메타 +0'))
swapChoice=null
delete s.turn
{
 const original=s
 s=structuredClone(original)
 const t=s.teams.T1
 t.players[1].mastery['자르반 4세']=2
 t.duos[0].pair=[0,1,'럼블','자르반 4세']
 t.duos[0].trained=true
 t.players[0].traits=['장인']
 t.players[0].mastery['럼블']=3
 const m=structuredClone(match)
 m.bySide[0]=['럼블','자르반 4세','아리','애쉬','룰루']
 const before=swapWeights(m,0),after=swapWeights(m,0,0,2)
 assert.equal(before.rows[0].artisan,1)
 assert.equal(before.rows[1].synergy,1)
 assert.equal(after.rows[1].synergy,0)
 assert.equal(m.bySide[0][0],'럼블')
 assert.equal(after.total-before.total,[0,1,2].reduce((n,i)=>n+after.rows[i].extra-before.rows[i].extra,0))
 s.turn={incidents:{T1:{kind:1,title:'homeEvent',n:1},GEN:{kind:2,title:'awayEvent',n:1}}}
 newsClubs.events='GEN'
 newsClubs.news='T1'
 newsClubs.fans='GEN'
 t.fanNews=[{year:2027,label:'homeNews'}]
 assert(eventNews().includes('awayEvent')&&!eventNews().includes('homeEvent'))
 assert(fanHeadlines().includes('homeNews'))
 assert.equal((fanHeadlines()+eventNews()).split('data-newsclub=').length-1,3)
 s=original
}
const bannedScreen=board({...match,bans:bannedNames,picks:[],first:0,bySide:[Array(5).fill(null),Array(5).fill(null)]},'')
assert.equal(bannedScreen.split('data-banned="true"').length-1,match.pair.flatMap(id=>s.teams[id].players).flatMap(p=>Object.keys(p.mastery)).filter(x=>bannedNames.includes(x)).length)
assert(!draftScreen.includes('data-banned'))
for(const id of match.pair){
 const [pick,lock,ban]=Object.keys(s.teams[id].players[0].mastery)
 const screen=board({...match,first:0,bans:[ban],picks:[pick],sets:[{picks:[lock]}]},'')
 assert(screen.includes('data-picked')&&screen.includes('<small>픽</small>'+pick+' +'))
 assert(screen.includes('data-locked')&&screen.includes('<small>잠금</small>'+lock+' +'))
 assert(screen.includes('data-banned'))
}
assert(!draftScreen.includes('data-locked')&&!draftScreen.includes('data-picked'))
for(const id of match.pair)for(const p of s.teams[id].players)for(const k of attrs)assert(draftStats(p).includes(k+' <strong>'+p.ability[k]+'</strong>'))
const poolTest=previewPool({mastery:{가렌:1,아리:4,바이:2,애쉬:3}})
assert.equal(poolTest.split('class="poolPick"').length-1,4)
assert(poolTest.indexOf('아리')<poolTest.indexOf('가렌'))
assert(previewPool({mastery:{}}).includes('없음'))
const preview=matchPreview(match,['T1'])
for(const id of match.pair){
 assert(preview.includes(coachName(s.teams[id])+' 감독'))
 assert(draftScreen.includes(coachName(s.teams[id])+' 감독'))
}
assert.equal(tab,'practice')
for(const group of ['0-1','2-1','3-4']){
 synergyGroup=group
 const rows=synergyList('T1',true)
 assert(!rows.includes('<br>'))
 assert.equal(rows.split('<b>+').length-1,2)
 assert.equal(rows.split('src="/portraits/').length-1,2)
 for(const p of s.teams.T1.players)assert(!rows.includes(p.name))
 assert.equal(development('T1').split('data-x="시너지|v2|').length-1,1)
}
assert(squadMenu().includes('data-x="synergy"'))
{
 const saved=s
 s=create()
 squadPage='synergy'
 assert(squad('T1').includes('미훈련'))
 Object.assign(s.teams.T1.duos[0],{trained:true,games:9})
 const active=squad('T1')
 assert(active.includes('3 / 6')&&active.includes('각각 +2')&&active.includes('다음까지 5세트'))
 s.teams.T1.duos[0].games=140
 assert(squad('T1').includes('각각 +3')&&squad('T1').includes('140세트 · MAX'))
 assert(active.includes('add|')&&active.includes('drop|'))
 delete s.teams.T1.players[0].mastery[s.teams.T1.duos[0].pair[2]]
 assert(squad('T1').includes('비활성'))
 squadPage='info'
 s=saved
}
assert(!tabs.teams)
assert(squadMenu().includes('기본정보')&&squadMenu().includes('재계약'))
for(const id of s.ids)for(const player of s.teams[id].players)assert(scout(id).includes(player.name))
assert(development('T1').includes('class="synergyTraining"'))
assert(synergyPick({mastery:{녹턴:2}},'녹턴').includes('synergyPick mastered'))
assert(!synergyPick({mastery:{녹턴:2}},'오리아나').includes('mastered'))
assert(contracts('T1').includes('샐러리캡'))
assert(dayResult({die:6,daily:2}).includes('(+2)'))
assert.equal(dayResult({}),'')
for(const screen of [preview,draftScreen,scout('T1'),swapText(),tactics(match,{},'T1')]){
 assert(!screen.includes('class="mood ')&&!screen.includes('폼'))
}
assert(squad('T1').includes('class="mood '))
assert.equal(contracts('T1').split('data-c="extendContract"').length-1,15)
assert.equal(squad('T1').split('class="squadPlayer"').length-1,5)
assert(squad('T1').includes('계약 만료')&&squad('T1').includes('연봉'))
squadPage='contracts'
assert(squad('T1').includes('수락 확률 100%'))
const firstPlayer=s.teams.T1.players[0]
bids.set(bidKey(firstPlayer),salaryDemand(firstPlayer).salary-.5)
assert.equal(squad('T1').split('수락 확률 100%').length-1,4)
firstPlayer.refusal={id:'T1',turn:offerTerms(s,'T1',firstPlayer,.5).turn,offer:.5,years:1}
assert(squad('T1').includes('제안 거절'))
delete firstPlayer.refusal
squadPage='info'
{
 const original=s
 s=structuredClone(s)
 s.poolLimit=4
 s.teams.T1.players[0].mastery={아리:1,바이:1,애쉬:1,가렌:1}
 assert.equal(development('T1').split('data-c="forgetChampion"').length-1,4)
 assert(trainingLabel(s.teams.T1.players[0],'룰루').includes('자리 없음'))
 s=original
}
renderScreen(view)
for(const role of korean)assert(root.innerHTML.includes('</svg>'+role+'</span>'))
assert(trainingLabel({mastery:{아리:5}},'아리').includes('최대 숙련도'))
assert(root.innerHTML.includes('turnBar')&&root.innerHTML.includes('선수 코칭'))
tab='office'
renderScreen(view)
assert(root.innerHTML.includes('통산 승률')&&root.innerHTML.includes('팬 변동과 수익 내역')&&!root.innerHTML.includes('선수 코칭'))
tab='practice'
for(const screen of [preview,draftScreen])assert.equal(screen.split('class="roleMark"').length-1,10)
assert.equal(preview.split('class="poolRow"').length-1,10)
assert.equal(preview.split('class="poolPick"').length-1,30)
assert(!preview.includes('undefined.jpg'))
assert.equal(preview.split('class="lineInfo"').length-1,10)
assert.equal(forecastShare(65,65),50)
assert.equal(forecastShare(80,60),57.1)
assert(preview.includes('팀 평점')&&preview.includes('변수창출'))
for(const id of match.pair){
 const rivalName=s.teams[match.pair[1-match.pair.indexOf(id)]].players[0].name
 const sampleMatch={...match,sets:[{lanes:[{values:[{player:rivalName,key:'한타'}]}]}]}
 assert(tactics(sampleMatch,{},id).includes('100% · 1회'))
 const before=tactics(match,{},id)
 assert.equal(before.split('class="rivalStats"').length-1,5)
 assert.equal((before.match(/ → <b>/g)||[]).length,20)
 match.plans[1-match.pair.indexOf(id)]=Array(5).fill('한타')
 assert.equal(tactics(match,{},id),before)
 match.plans[match.pair.indexOf(id)]=Array(5).fill('라인전')
 assert(!tactics(match,{},id).includes('forecast'))
 match.plans=[[],[]]
}
assert(!development('T1').includes('멘탈 케어'))
assert(!development('T1').includes('폼'))
assert(!development('T1').includes('class="mood '))
advance(s,[],[],60)
tab='standings'
renderScreen(view)
assert.equal(root.innerHTML.split('data-c="teamRoster"').length-1,10)
const game=s.history[0],last=game.sets.at(-1)
const detail=report({...last,upset:{win:'T1',lose:'GEN',bonus:1,gap:.5}})
assert(detail.includes('업셋')&&detail.includes('컨디션 D6')&&!detail.includes('폼'))
const realNow=Date.now
let now=1000
Date.now=()=>now
for(let i=1;i<=5;i++){
 assert(showLanes(game,false))
 clearTimeout(revealTimer)
 assert.equal((root.innerHTML.match(/laneCard waiting/g)||[]).length,5-i)
 assert(root.innerHTML.includes('skipReveal'))
 assert(!root.innerHTML.includes('폼'))
 assert(!root.innerHTML.includes('setAck'))
 now+=1450
}
assert(!showLanes(game,false))
delete localStorage.revealedSet
localStorage.instantMatch=matchToken(game,false)
assert(!showLanes(game,false))
assert(showLanes(s.history[1],false))
clearTimeout(revealTimer)
Date.now=realNow
s=transition(s)
assert.equal(seasonView('T1').split('data-c="teamRoster"').length-1,10)
advance(s,[],[],170)
assert.equal(seasonView('T1').split('data-c="teamRoster"').length-1,10)
view.s=s
assert(awardScreen(view).includes('2028 시즌 시작'))
assert(coachOffice('T1').includes(s.history.filter(m=>m.win==='T1').length+'승 '))
assert(newsPage().includes('파이널 MVP'))
for(const i of [1,2,3])assert(newsPage().includes(i+'라운드 베스트 팀'))
pageKey='office'
modal.showModal=()=>{modal.open=true}
for(const i of [1,2,3]){
 assert(showRoundNews())
 assert(modal.innerHTML.includes(i+'라운드 베스트 팀'))
 modal.open=false
}
assert(!showRoundNews())
s=renew(s,create)
view.s=s
assert(freeAgency(view).includes('FA 마감'))
console.log('screens passed')
`
const tmp='public/.render-test.mjs'
try{fs.writeFileSync(tmp,setup+src+test);await import('./'+tmp)}finally{fs.unlinkSync(tmp)}
