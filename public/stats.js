// Les statistiques des rencontres de démonstration sont indépendantes des archives.
import {teams,monday,today,weekMs,schedule,competitions} from './catalog.js'
export const clubs=[...Object.keys(teams),'Congo','Gabon']
const firstNames='Armel Ben David Davy Elie Franck Gildas Hugues Igor Jean Kévin Lionel Martial Nolan Olivier Prince Quentin Roméo Serge Thierry Ulrich Valéry Wilfried Yann Axel Blaise Junior Cyrille Fabrice Joël Jules Landry Marius Nelson Roland Warren'.split(' ')
const surnames='Mavoungou Koumba Mabiala Djouka Ndinga Tchibinda Mbemba Malonga Okemba Mouanda Bissila Ngoma Oba Moukala Koubemba Bouanga Massamba Bantsimba Moubélo Mpassi Ngouabi Makaya Mavie Nkounkou Nguimbi Missamou Kimbemba Iloki Moundélé Oyongo Otouma Ibata Mampou Issala Loubaki Louzolo Nkouka'.split(' ')
const positions=['Gardien','Défenseur','Défenseur','Défenseur','Défenseur','Milieu','Milieu','Milieu','Attaquant','Attaquant','Attaquant']
const numbers=[1,2,4,5,3,6,8,10,7,9,11]
export function squad(name){
  const club=clubs.indexOf(name)
  return positions.map((position,i)=>{
    const id=club*11+i
    return {id,position,number:numbers[i],name:firstNames[id*7%firstNames.length]+' '+surnames[id*11%surnames.length]}
  })
}
export function staff(name){
  const i=clubs.indexOf(name)
  return [
    {id:i,name:['Luc','Michel','Ange','Philippe','Paul','Gérard','Éric','Bruno','Jules','Patrick','Daniel','Pascal','Loïc','Victor'][i]+' '+surnames[i+11],position:'Entraîneur principal'},
    {id:24+i,name:['Elsa','Anne','Marie','Yvonne','Carine','Françoise','Paola','Stella','Laure','Gisèle','Éline','Chantal','Sylvie','Sandra'][i]+' '+surnames[i+18],position:'Médecin du sport'}
  ]
}
export const matchDuration=105*60000
export function finished(m,at=Date.now()){
  return at>=m.kickoff+matchDuration
}
export function recentGames(){
  const start=monday(today())
  return [-2,-1,0].flatMap(w=>schedule(start+w*weekMs)).filter(m=>finished(m)).reverse()
}
export function matchStats(m){
  const seed=Math.floor(m.date/86400000)*13+Number(m.id.slice(-1))*37
  const pick=(salt,max)=>Math.floor(Math.abs(Math.sin(seed*1.73+salt*5.6))*10007)%max
  const possession=39+pick(2,23)
  const sides=[m.home,m.away].map((name,side)=>{
    const key=side*1000
    const players=squad(name).map((player,n)=>{
      const shots=n===0?0:pick(key+n*7, n<5?2:n<8?3:5)
      return {...player,goals:0,assists:0,minutes:90,passes:14+pick(key+n*13,42),
        shots,onTarget:pick(key+72+n,shots+1),yellow:pick(key+85+n,9)===0?1:0}
    })
    const goals=pick(key+12,4)
    const events=[]
    for(let g=0;g<goals;g++){
      const scorer=5+pick(key+95+g,6)
      const assist=(scorer+1+pick(key+105+g,9))%11
      const p=players[scorer]
      p.goals++
      p.onTarget=Math.max(p.onTarget,p.goals)
      p.shots=Math.max(p.shots,p.onTarget)
      players[assist].assists++
      events.push({minute:1+pick(key+115+g,90),scorer:p.name,assist:players[assist].name,side})
    }
    const sum=stat=>players.reduce((a,p)=>a+p[stat],0)
    return {name,players,goals,events,possession:side?100-possession:possession,shots:sum('shots'),onTarget:sum('onTarget'),passes:sum('passes'),yellow:sum('yellow')}
  })
  return sides
}
export function summary(team,fixtures=recentGames()){
  const games=fixtures.filter(m=>[m.home,m.away].includes(team))
  const players=squad(team).map(p=>({...p,goals:0,assists:0,minutes:0,shots:0,onTarget:0,passes:0,yellow:0}))
  const result={games,players,wins:0,draws:0,losses:0,goals:0,against:0}
  for(const match of games){
    const sides=matchStats(match)
    const [us,them]=match.home===team?sides:sides.reverse()
    result[us.goals>them.goals?'wins':us.goals===them.goals?'draws':'losses']++
    result.goals+=us.goals
    result.against+=them.goals
    us.players.forEach((p,i)=>{
      for(const key of ['goals','assists','minutes','shots','onTarget','passes','yellow'])players[i][key]+=p[key]
    })
  }
  return result
}

export const leagueGames=()=>recentGames().filter(m=>m.competition===competitions[0])
export function leaders(stat){
  const games=leagueGames()
  const players=Object.keys(teams).flatMap(name=>{
    const data=summary(name,games)
    return data.players.map((p,index)=>({...p,index,team:name,played:data.games.length}))
  }).filter(p=>p[stat]>0).sort((a,b)=>b[stat]-a[stat]||a.name.localeCompare(b.name,'fr'))
  let rank=0
  return players.map((p,i)=>{
    if(!i||p[stat]!==players[i-1][stat])rank=i+1
    return {...p,rank}
  })
}

// Déroulé reproductible des seuls matchs du calendrier fictif.
export function matchClock(m,at=Date.now()){
  const elapsed=Math.max(0,Math.floor((at-m.kickoff)/1000))
  const half=elapsed>=2700&&elapsed<3600
  const seconds=Math.min(5400,elapsed<2700?elapsed:half?2700:elapsed-900)
  const minute=Math.floor(seconds/60)
  const label=finished(m,at)?'Terminé':half?'Mi-temps':String(minute).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
  return {minute,label,seconds}
}
export function matchAt(m,at=Date.now()){
  const sides=matchStats(m)
  if(finished(m,at))return sides
  const {minute}=matchClock(m,at)
  const progress=minute/90
  const possession=Math.round(50+(sides[0].possession-50)*progress+Math.sin(minute/4)*4*(1-progress))
  return sides.map((side,index)=>{
    const events=side.events.filter(e=>e.minute<=minute)
    const players=side.players.map(p=>{
      const goals=events.filter(e=>e.scorer===p.name).length
      const assists=events.filter(e=>e.assist===p.name).length
      const onTarget=Math.max(goals,Math.floor(p.onTarget*progress))
      const shots=Math.max(onTarget,Math.floor(p.shots*progress))
      return {...p,minutes:minute,goals,assists,shots,onTarget,passes:Math.floor(p.passes*progress),
        yellow:minute>=1+(p.id*31)%89?p.yellow:0}
    })
    const sum=k=>players.reduce((n,p)=>n+p[k],0)
    return {...side,players,events,goals:events.length,possession:index?100-possession:possession,
      shots:sum('shots'),onTarget:sum('onTarget'),passes:sum('passes'),yellow:sum('yellow')}
  })
}
