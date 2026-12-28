// Programme fictif. Les dates civiles sont calculées à l'heure de Brazzaville.
export const dayMs = 86400000
export const dateKey = t => new Date(t).toISOString().slice(0,10)
export const watOffset = 3600000
export const today = (now=Date.now()) => Date.parse(dateKey(now + watOffset))
export const monday = t => t - (new Date(t).getUTCDay() + 6) % 7 * dayMs
export const weekMs = dayMs * 7
export const formatDate = (t, options) => new Date(t).toLocaleDateString('fr-FR',{timeZone:'UTC',...options})
export const longDate = t => formatDate(t, {weekday:'long', day:'numeric',month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase())
export const price = value => value.toLocaleString('fr-FR').replace(/\s/g,' ') + ' FCFA'
export const categories = ['Tribune populaire','Tribune couverte','Tribune VIP']
export const venues = [
  ['Stade Alphonse Massamba-Débat','Brazzaville'],
  ['Stade Municipal','Pointe-Noire'],
  ['Stade Marien-Ngouabi','Owando'],
  ['Stade Denis Sassou-Nguesso','Dolisie'],
  ['Stade de la Concorde','Kintélé']
]
export const teams = {
  'Diables Noirs':'Diables-noirs-1', 'Étoile du Congo':'Etoile-du-Congo',
  'AS Otohô':'otoho', 'AC Léopards':'Leopards',
  'CARA Brazzaville':'CARA', 'Inter Club':'inter-club',
  'AS Cheminots':'AC-Cheminots','FC Nathalys':'NATHALYS',
  'JS Talangaï':'JST','AS Vegas':'AS-VEGAS',
  'AS BNG':'BNG','Real Kondzo':'Real-Kondzo'
}
export const competitions = ['Ligue 1 Agrima','Coupe du Congo','Match amical international']
const clubs = Object.keys(teams)
const fixtures = [
  // Jour, heure, clubs, stade, compétition, premier tarif
  [2,'15:00',0,1,0,0,1000],
  [3,'16:00',2,3,2,0,1000],
  [4,'15:30',4,5,0,1,1500],
  [5,'14:00',6,7,1,0,1000],
  [5,'17:00','Congo','Gabon',0,2,2000],
  [6,'15:00',8,9,4,1,1500],
  [6,'17:00',10,11,3,0,1000]
]
export function schedule(start) {
  const cycle = (start - Date.UTC(2026,11,21)) / weekMs
  const rotate = (team) => typeof team === 'string' ? team : clubs[((team + cycle * (team % 2 ? 2 : 4)) % clubs.length + clubs.length) % clubs.length]
  return fixtures.map(([day,time,a,b,venue,competition,base],index)=>{
    const date = start + day * dayMs
    const id = dateKey(date) + '-' + index
    const kickoff = Date.parse(dateKey(date)+'T'+time+':00+01:00')
    const [stadium,city] = venues[venue]
    return {id,date,day,kickoff,time,home:rotate(a),away:rotate(b),venue,stadium,city,
      competition:competitions[competition],prices:[base,base*2,base*5],capacity:[2500,600,100]}
  })
}
export function findMatch(id) {
  if (typeof id !== 'string' || !/^\d{4}-\d{2}-\d{2}-\d$/.test(id)) return
  const date = Date.parse(id.slice(0,10))
  if (!Number.isFinite(date)) return
  return schedule(monday(date)).find(m=>m.id===id)
}

// Un jour précis ou une semaine passée conserve ses scores et ses rencontres en cours.
export function highlights(start,selected,day=-1,now=Date.now()){
  const current=monday(today(now))
  if(day!==-1||start!==current||!selected.length)return {start,matches:selected}
  const upcoming=selected.filter(m=>m.kickoff>now)
  if(upcoming.length)return {start,matches:upcoming}
  if(selected.length===fixtures.length)return {start:start+weekMs,matches:schedule(start+weekMs)}
  return {start,matches:selected}
}
