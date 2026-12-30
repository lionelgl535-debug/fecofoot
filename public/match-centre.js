import {longDate,competitions} from './catalog.js'
import {clubs,matchAt,matchClock,finished} from './stats.js?v=match1'
import {standings} from './live.js'
import {officialScore,phase,checkedLabel} from './official.js'
import {matchup} from './motion.js?v=match1'

const empty=text=>`<p class="stats-note missing">${text}</p>`
const status=(m,official)=>official?phase(m):finished(m)?'Terminé · Démo':
  `Direct simulé · <span data-clock="${m.id}">${matchClock(m).label}</span>`
function rankings(sides,brand){
  const pair=sides.map(s=>standings.findIndex(t=>t.name===s.name))
  if(pair.includes(-1))return ''
  return `<div class="match-ranks">${pair.map(i=>{
    const t=standings[i]
    return `<button data-sport="club/${t.name}" aria-label="Classement de ${t.name}, rang ${i+1}, ${t.points} points">${brand(t.name)}
      <span>${i+1}${i?'ᵉ':'ᵉʳ'} · ${t.points} pts</span></button>`
  }).join('')}<small>Classement actuel de Ligue 1</small></div>`
}
function compare(sides,items){
  return items.map(([label,field])=>{
    const [a,b]=sides.map(t=>t[field])
    if(!Number.isFinite(a)||!Number.isFinite(b))return ''
    const unit=field==='possession'?' %':''
    const share=a+b?a*100/(a+b):50
    return `<div class="bar-stat"><div class="between"><b>${a}${unit}</b>${label}<b>${b}${unit}</b></div><div><i style="width:${share}%"></i></div></div>`
  }).join('')
}
function stats(sides,official){
  const events=official?[]:sides.flatMap(s=>s.events).sort((a,b)=>a.minute-b.minute)
  const goals=events.map(e=>`<span class="side-${e.side}">${e.scorer} · ${e.minute}′<small>Passe de ${e.assist}</small></span>`).join('')
  const bars=compare(sides,[['Buts','goals'],['À la mi-temps','half'],['Possession','possession'],['Tirs','shots'],['Tirs cadrés','onTarget'],['Corners','corners'],['Passes','passes'],['Cartons jaunes','yellow']])
  if(!official)return `<div class="scorers">${goals||'Aucun but'}</div>${bars}`
  const ranks=sides.map(s=>standings.find(t=>t.name===s.name))
  return bars+empty(bars?'Les statistiques absentes de la feuille officielle ne sont pas disponibles.':'La FECOFOOT n’a pas encore publié le score ni les statistiques de ce match.')+
    (ranks.every(Boolean)?'<h3>Bilan actuel en championnat</h3>'+compare(ranks,[['Matchs joués','played'],['Victoires','wins'],['Nuls','draws'],['Défaites','losses'],['Points','points']]):'')
}
const route=(name,index,id)=>'player/'+clubs.indexOf(name)+'/'+index+'/'+id
function pitch(sides,m,official){
  const halves=sides.map((s,side)=>{
    const all=s.players.map((p,i)=>({...p,index:i,line:official?p.line:i===0?0:i<5?1:i<8?2:3})).filter(p=>!p.sub)
    if(all.length!==11||all.some(p=>p.line==null))return ''
    const rows=[0,1,2,3].map(n=>all.filter(p=>p.line===n))
    if(rows.some(r=>!r.length||r.length>5))return ''
    return `<div class="pitch-half side-${side}">${rows.map(row=>`<div>${row.map(p=>{
      const key=official?'official/'+m.id+'/'+side+'/'+p.id:route(s.name,p.index,m.id)
      return `<button data-sport="${key}" title="${p.name}" aria-label="${p.name}, statistiques"><b>${p.number??'•'}</b><span>${p.name.split(' ').at(-1)}</span></button>`
    }).join('')}</div>`).join('')}</div>`
  })
  if(!halves.every(Boolean))return empty('La FECOFOOT n’a pas publié les deux compositions complètes avec les postes. Les joueurs disponibles figurent dans les onglets des équipes.')
  const legend=s=>`<strong>${s.name}${official?'':' · 4-3-3'}</strong>`
  return `<div class="lineups">${legend(sides[0])}<div class="pitch">${halves.join('')}</div>${legend(sides[1])}</div>
    <p class="stats-note">Placement indicatif par poste · Sélectionnez un joueur pour voir ses statistiques.</p>`
}
function officialList(side,selected){
  if(!side.players.length)return empty('La FECOFOOT n’a publié ni composition ni statistiques individuelles pour '+side.name+' sur cette rencontre.')
  return side.players.slice().sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)).map(p=>`<details class="player-facts" ${selected===p.id?'open':''}><summary>${p.number?'N° '+p.number+' · ':''}${p.name}${p.sub?' · Remplaçant':''}</summary>
    ${p.fields.map(([label,n])=>`<div class="between">${label}<b>${n}</b></div>`).join('')||empty('Statistiques non publiées.')}</details>`).join('')
}

export function matchCentre(m,official,tab,{brand,tabs,playerList,facts,disclaimer},selected){
  const sides=official?m.sides:matchAt(m)
  const active=tab==='squad'?'stats':tab
  const path=(official?'official/':'match/')+m.id+'/'
  const score=official?officialScore(m)||'–':sides.map(s=>s.goals).join(' – ')
  const title=official?'Fiche du match':finished(m)?'Résultat du match':'Suivi du match'
  const menu=[['Statistiques','stats'],['Terrain','pitch'],[m.home,'0'],[m.away,'1']]
  const team=sides[Number(active)]
  const body=active==='stats'?stats(sides,official):active==='pitch'?pitch(sides,m,official):
    official?officialList(team,selected):playerList(team.name,team.players,m.id)
  return [title,`<div class="match-poster" data-static>${matchup(m,brand,score,!official)}
    <div class="match-state">${status(m,official)}</div></div>
    ${m.competition===competitions[0]?rankings(sides,brand):''}
    ${official?`<p class="stats-note match-meta">${longDate(m.date)} · ${m.time}<br>${m.stadium||'Lieu non publié'}</p>`:`<div class="match-info">${facts(m)}</div>`}
    ${tabs(menu.map(([label,value])=>[label,path+value]),path+active)}
    ${official?`<p class="stats-note"><a class="source-link" href="${m.url}" target="_blank" rel="noopener">Fiche FECOFOOT ↗</a> · ${checkedLabel()}</p>`:disclaimer}
    ${body}`]
}
