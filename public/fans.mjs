import {amount3} from './cap.mjs'
export const tiers=[
 [0,'신생 팬덤','팬 500명부터 매 턴 스폰서 수익'],
 [500,'지역 인기팀','스폰서 계약 활성화'],
 [1000,'인기 구단','FA 계약 첫해 1억 할인'],
 [3000,'명문 구단','긍정 이벤트 발생 확률 +5%p'],
 [5000,'월드 클래스','다음 시즌 지원금 +10억'],
 [10000,'왕조','왕조 칭호와 특별 뉴스']
]
export const rates=[[0,0],[500,1],[1000,2],[2000,3],[5000,5],[10000,8]]
export function rank(t){return tiers.findLastIndex(([n])=>(t.fans||0)>=n)}
export function income(t){return rates.findLast(([n])=>(t.fans||0)>=n)[1]}
export function price(t,p){return Math.max(0,p.salary-Number(rank(t)>=2))}
export function popular(p){return p.seasonPog>=3||Object.values(p.ability).reduce((a,b)=>a+b,0)>=18}
function log(t,label,change=0,news=false){
 const entry={label,change,after:t.fans,year:t.season||2027}
 t.fanLog=[entry,...(t.fanLog||[])].slice(0,40)
 if(news)t.fanNews=[entry,...(t.fanNews||[])].slice(0,6)
}
function add(t,n,label,news=false){
 const before=t.fans||0,start=rank(t)
 t.fans=Math.max(0,before+n)
 log(t,label,t.fans-before,news)
 if(rank(t)!==start)log(t,(rank(t)>start?'승급 · ':'등급 하락 · ')+tiers[rank(t)][1],0,true)
}
export function recruit(t,p){
 if(!popular(p)||(t.starSignings||[]).includes(p.name))return
 ;(t.starSignings??=[]).push(p.name)
 add(t,200,p.name+' 인기 선수 영입',true)
}
export function sponsor(s){
 const key=[s.year,s.cup?'LCK':'CUP',s.turn.n].join(' ')
 for(const t of Object.values(s.teams)){
 if(t.sponsorKey===key)continue
 t.sponsorKey=key
 const n=income(t)
 t.lastSponsor=n
 if(!n)continue
 t.cash=amount3((t.cash??20)+n)
 ;(t.ledger??=[]).push({label:key+'턴 스폰서',n})
 log(t,key+'턴 스폰서 +'+n+'억')
 }
}
export function fanMatch(s,m){
 if(m.fansSettled||m.type==='GT')return
 m.fansSettled=true
 const label=(s.cup?'LCK ':'CUP ')+m.id+' · '
 for(const z of m.sets){
 const p=s.teams[z.win]?.players.find(x=>x.name===z.pog)
 if(p)p.seasonPog=(p.seasonPog||0)+1
 }
 m.fanDelta={}
 for(const id of m.pair){
 const t=s.teams[id],before=t.fans||0,win=m.win===id
 add(t,win?50:-20,label+(win?'승리':'패배'))
 t.winRun=win?(t.winRun||0)+1:0
 t.lossRun=win?0:(t.lossRun||0)+1
 if(t.winRun&&t.winRun%3===0)add(t,100,label+t.winRun+'연승',true)
 const c=m.calls?.[id]
 if(c)add(t,c.success?100:-50,label+'도발 '+(c.success?'성공':'실패'))
 const q=t.mission
 if(q){
 q.played++;q.wins+=Number(win)
 if(q.played===3){
 const pass=q.wins>=2
 add(t,pass?200:-150,label+'팬 여론 '+(pass?'성공':'실패')+' · 3경기 '+q.wins+'승',true)
 delete t.mission;t.lossRun=0
 }
 }else if(t.lossRun>=2){
 t.mission={played:0,wins:0}
 log(t,label+'2연패 · 팬들이 다음 3경기 2승을 요구합니다',0,true)
 }
 m.fanDelta[id]=t.fans-before
 }
}
export function podium(s){
 if(!s.champion||s.fanPodium)return
 s.fanPodium=true
 add(s.teams[s.champion],s.cup?1000:500,s.cup?'LCK 우승':'LCK CUP 우승',true)
 if(s.cup)add(s.teams[s.placement.at(-1)],-300,'LCK 최하위 마감',true)
}
