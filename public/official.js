import {fixtures} from './fixture-data.js'
import {competitions,watOffset,today} from './catalog.js'

const api='https://fecofoot.cg/wp-json/sportspress/v2/'
const clubs={
  7800:'AC Léopards',7802:'AS Cheminots',7804:'AS BNG',7807:'Diables Noirs',7809:'Étoile du Congo',
  7811:'CARA Brazzaville',7815:'FC Nathalys',7817:'V. Club',7819:'AS Otohô',7821:'AS Vegas',
  7823:'Inter Club',7825:'AS Juk',7827:'JS Talangaï',7829:'Real Kondzo',11604:'ASP',11612:'KFA',
  11613:'Red Stars',11614:'RCB'
}
const grounds={130:'Stade Alphonse Massamba-Débat · Brazzaville',148:'Complexe sportif · Pointe-Noire'}
const lines={40:0,41:1,46:2,37:2,32:2,27:3,35:3,36:3}
const numeric=n=>/^\d{1,3}$/.test(String(n))?Number(n):null
const labels={goals:'Buts',assists:'Passes décisives',yellowcards:'Cartons jaunes',redcards:'Cartons rouges',owngoals:'Buts contre son camp',shots:'Tirs',minutes:'Minutes'}
const people=new Map()
export const officialGames=new Map()
export let lastCheck=0
export let unavailable=false
export function parseFixture(e){
  if(!Array.isArray(e?.teams)||typeof e.date_gmt!=='string'||typeof e.slug!=='string')return
  const [a,b]=e.teams
  if(!Object.hasOwn(clubs,a)||!Object.hasOwn(clubs,b)||a===b||!/^[a-z0-9-]+$/.test(e.slug))return
  const kickoff=Date.parse(e.date_gmt.slice(0,16)+':00Z')
  if(!Number.isFinite(kickoff))return
  const sides=[a,b].map((key,i)=>{
    const r=e.results?.[key]||{}
    const stats=Object.entries(e.performance?.[key]||{}).filter(([id,raw])=>/^[1-9]\d*$/.test(id)&&raw&&typeof raw==='object')
    const players=stats.map(([id,raw])=>{
      const p=people.get(Number(id))
      const position=(Array.isArray(raw.position)?raw.position[0]:raw.position)??p?.positions?.[0]
      return {id,name:p?.name||'Joueur '+id,number:numeric(raw.number)??p?.number,line:lines[position],
        sub:raw.status==='sub',fields:Object.entries(labels).map(([field,label])=>[label,numeric(raw[field])]).filter(([,n])=>n!==null)}
    })
    return {name:clubs[key],goals:numeric(e.main_results?.[i])??numeric(r.goals),half:numeric(r.firsthalf),
      shots:numeric(r.shots),possession:numeric(r.possession),corners:numeric(r.corners),players}
  })
  return {id:e.slug,home:clubs[a],away:clubs[b],sides,kickoff,date:today(kickoff),
    competition:competitions[0],stadium:grounds[e.venues?.[0]],url:'https://fecofoot.cg/event/'+e.slug+'/',
    time:new Date(kickoff+watOffset).toISOString().slice(11,16)}
}
for(const [slug,date,venue,a,b,x,y] of fixtures){
  const game=parseFixture({slug,date_gmt:date,teams:[a,b],venues:[venue],main_results:[x,y]})
  officialGames.set(slug,game)
}
export const gameId=g=>g.url.split('/').at(-2)
export function officialScore(m){
  return m?.sides.every(s=>s.goals!==null)?m.sides.map(s=>s.goals).join(' – '):''
}
export function phase(m,now=Date.now()){
  if(now<m.kickoff)return 'À venir'
  if(now<m.kickoff+105*60000)return officialScore(m)?'Score publié':'Horaire prévu · direct non confirmé'
  return officialScore(m)?'Résultat publié':'Score en attente'
}
export function during(m,now=Date.now()){
  return now>=m.kickoff&&now<m.kickoff+105*60000
}
export function publishedGames(){
  return [...officialGames.values()].sort((a,b)=>b.kickoff-a.kickoff)
}
async function load(path,allPages=false){
  const res=await fetch(api+path,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(12000)})
  if(!res.ok)throw Error('FECOFOOT '+res.status)
  const data=await res.json()
  if(allPages){
    const count=Math.min(Number(res.headers.get('X-WP-TotalPages')),5)
    for(let page=2;page<=count;page++)data.push(...await load(path+'&page='+page))
  }
  return data
}
async function hydrate(events){
  const missing=new Set()
  for(const e of events)for(const team of e.teams||[]){
    for(const id of Object.keys(e.performance?.[team]||{})){
      if(/^[1-9]\d*$/.test(id)&&!people.has(Number(id)))missing.add(Number(id))
    }
  }
  if(!missing.size)return []
  const data=await load('players?per_page=100&_fields=id,title,positions,number&include='+[...missing].slice(0,100).join(','))
  return data
}
function cachePlayers(data){
  for(const p of data){
    const name=p.title.rendered.replace(/&#8217;|&#039;/g,'’').replace(/[^\p{L}\p{M} .’'-]/gu,'').trim().slice(0,70)
    if(name)people.set(p.id,{name,positions:p.positions,number:numeric(p.number)})
  }
}
export async function collectFixtures(){
  const events=await load('events?leagues=177&seasons=172&per_page=100&_fields=slug,date_gmt,teams,venues,main_results,results,performance',true)
  if(!Array.isArray(events)||!events.some(e=>parseFixture(e)))throw Error('Saison indisponible')
  const players=await hydrate(events).catch(()=>[])
  return {events,players,checkedAt:Date.now()}
}
let pending=false,backupMode=false,retryDirectAt=0
export async function refreshFixtures(){
  if(pending)return
  pending=true
  try{
    let data
    if(Date.now()>=retryDirectAt){
      try{data=await collectFixtures()}
      catch{retryDirectAt=Date.now()+5*60000}
    }
    if(!data){
      const response=await fetch('rencontres.json',{cache:'no-store',signal:AbortSignal.timeout(10000)})
      if(!response.ok)throw Error('Copie indisponible')
      data=await response.json()
      backupMode=true
    }else backupMode=false
    if(!Number.isFinite(data.checkedAt)||data.checkedAt<lastCheck)throw Error('Copie antérieure')
    cachePlayers(data.players)
    const fresh=data.events.map(parseFixture).filter(Boolean)
    if(!fresh.length)throw Error('Saison indisponible')
    for(const m of fresh){
      const prev=officialGames.get(m.id)
      if(prev&&officialScore(prev)&&!officialScore(m))continue
      officialGames.set(m.id,m)
    }
    lastCheck=data.checkedAt
    unavailable=false
  }catch{unavailable=true}
  finally{pending=false}
}
export function checkedLabel(){
  if(!lastCheck)return unavailable?'Actualisation indisponible · archive locale':'Archive locale'
  const time=new Date(lastCheck).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short',timeZone:'Africa/Brazzaville'})
  return (unavailable?'Dernière fiche connue':backupMode?'Copie vérifiée':'Vérifié')+' le '+time+' (Brazzaville)'
}
