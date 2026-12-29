// Copie de secours publiée par GitHub Pages, indépendante de la collecte Cloudflare.
import {writeFileSync,appendFileSync} from 'node:fs'
import {backup,collectRanking,validateRows} from './cloudflare/ranking.js'
import initial from './public/initial-ranking.js'

let previous
try{
  const res=await fetch(backup,{signal:AbortSignal.timeout(12000)})
  if(res.ok){
    const data=await res.json()
    validateRows(data.rows,initial)
    if(Number.isFinite(Date.parse(data.checkedAt)))previous=data
  }
}catch(error){console.warn('Copie précédente inaccessible',error.message)}
let snapshot=previous||initial
try{
  snapshot=await collectRanking(snapshot)
  console.log('Classement vérifié',snapshot.checkedAt,snapshot.rows.length,'clubs',snapshot.rows[0])
}catch(error){
  console.warn('Échec de la collecte',error.message,error.cause?.message)
  if(process.env.GITHUB_EVENT_NAME==='schedule')throw error
}
writeFileSync('dist/classement.json',JSON.stringify(snapshot))
const day=date=>new Date(date).toLocaleDateString('fr-FR',{timeZone:'Africa/Brazzaville'})
const publish=process.env.GITHUB_EVENT_NAME!=='schedule'||!previous||
  day(snapshot.checkedAt)!==day(previous.checkedAt)||JSON.stringify(snapshot.rows)!==JSON.stringify(previous.rows)
if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'publish='+publish+'\n')
