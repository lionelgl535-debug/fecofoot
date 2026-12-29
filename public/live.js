import initial from './initial-ranking.js'
import {matchdays,archivedStandings} from './league.js?v=live1'

const records=new Map(archivedStandings(matchdays).map(team=>[team.name,team]))
const fields=['played','wins','draws','losses','diff','points']
const total=rows=>rows.reduce((sum,row)=>sum+row.played,0)
const cacheKey='fecofoot:ligue1:2026-27'

export let standings=[]
export let checkedAt=0

export function applyRanking(data){
  const date=Date.parse(data?.checkedAt)
  const rows=data?.rows
  if(!Number.isFinite(date)||date<=checkedAt||!Array.isArray(rows)||rows.length!==records.size)return false
  const seen=new Set()
  for(const row of rows){
    if(!records.has(row?.name)||seen.has(row.name)||!fields.every(k=>Number.isSafeInteger(row[k]))||
      row.played!==row.wins+row.draws+row.losses||row.played>34||Math.min(row.wins,row.draws,row.losses)<0)return false
    seen.add(row.name)
  }
  if(total(rows)<total(standings))return false
  checkedAt=date
  standings=rows.map(({name,played,wins,draws,losses,diff,points})=>{
    const record=records.get(name)
    const complete=record.games.length===played&&record.wins===wins&&record.draws===draws&&record.diff===diff
    const details=complete?{scored:record.scored,conceded:record.conceded,form:record.form}:{}
    return {name,played,wins,draws,losses,diff,points,games:record.games,...details}
  })
  return true
}

applyRanking(initial)
try{applyRanking(JSON.parse(localStorage.getItem(cacheKey)))}catch{/* Stockage facultatif. */}

let pending=false
export async function refreshRanking(){
  if(pending)return false
  pending=true
  try{
    const res=await fetch('https://fecofoot.yano.app/api/classement',{signal:AbortSignal.timeout(10000)})
    if(!res.ok)return false
    const data=await res.json()
    if(!applyRanking(data))return false
    try{localStorage.setItem(cacheKey,JSON.stringify(data))}catch{/* Navigation privée. */}
    return true
  }catch{return false}
  finally{pending=false}
}
