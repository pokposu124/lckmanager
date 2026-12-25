import {champions,roster} from './roster.mjs'
export const roles=['TOP','JGL','MID','BOT','SUP']
export const pool=champions
const clubs={"GEN":"젠지","T1":"T1","HLE":"한화생명e스포츠","KT":"kt 롤스터","DK":"디플러스 기아","BFX":"BNK 피어엑스","NS":"농심 레드포스","KRX":"키움 DRX","BRO":"한진 브리온","DNS":"DN 수퍼스"}
export function sample(){
 return Object.entries(roster).map(([id,players])=>({id,club:clubs[id],season:2027,players:structuredClone(players),power:players.reduce((n,p)=>n+Object.values(p.ability).reduce((a,b)=>a+b,0),0),form:.5}))
}
