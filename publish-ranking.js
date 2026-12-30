// Copie de secours publiée par GitHub Pages, indépendante de la collecte Cloudflare.
import {writeFileSync,appendFileSync} from 'node:fs'
import {backup,collectRanking,validateRows} from './cloudflare/ranking.js'
import initial from './public/initial-ranking.js'
import {collectFixtures,parseFixture,during} from './public/official.js'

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
  if(process.env.GITHUB_EVENT_NAME==='schedule'&&!previous)throw error
}
writeFileSync('dist/classement.json',JSON.stringify(snapshot))
const day=date=>new Date(date).toLocaleDateString('fr-FR',{timeZone:'Africa/Brazzaville'})
let archive
try{
  const res=await fetch(new URL('rencontres.json',backup),{signal:AbortSignal.timeout(10000)})
  if(res.ok)archive=await res.json()
}catch(error){console.warn('Archive des matchs inaccessible',error.message)}
let games=archive
try{
  games=await collectFixtures()
  console.log('Rencontres FECOFOOT',games.events.length,new Date(games.checkedAt).toISOString())
}catch(error){console.warn('Matchs non actualisés',error.message)}
if(games)writeFileSync('dist/rencontres.json',JSON.stringify(games))
const gameChanges=games&&games!==archive&&(!archive||
  JSON.stringify(games.events)!==JSON.stringify(archive.events)||
  JSON.stringify(games.players)!==JSON.stringify(archive.players)||
  games.events.map(parseFixture).some(m=>m&&during(m)))
const publish=!!gameChanges||process.env.GITHUB_EVENT_NAME!=='schedule'||!previous||
  day(snapshot.checkedAt)!==day(previous.checkedAt)||JSON.stringify(snapshot.rows)!==JSON.stringify(previous.rows)
if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'publish='+publish+'\n')
