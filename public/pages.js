import {matchdays,standings} from './league.js'
import {clubs,leaders,recentGames} from './stats.js'
import {portrait,resultRow,selectionView} from './sports.js?v=agrima2'
import {formatDate} from './catalog.js'
import {agrimaLogo} from './motion.js?v=agrima2'

export const leaguePages=new Map([
  ['resultats','Résultats'],['equipes','Clubs'],['equipes/selection','Sélection nationale'],
  ['classements','Classement'],['classements/coupe','Coupe du Congo']
])
const clubKey=name=>'club/'+standings.findIndex(t=>t.name===name)
const position=i=>(i+1)+(i?'ᵉ':'ᵉʳ')
const diff=n=>n>0?'+'+n:n
const latest=matchdays[0]
const season='2026–2027'
const source=`<p class="league-source">Après la ${latest.number}ᵉ journée · <a href="https://fecofoot.cg/championnat-national-l1/" target="_blank" rel="noopener">Source FECOFOOT ↗</a></p>`
const demoNote='<p class="demo-stats">Démonstration · Matchs simulés de cette semaine et des deux précédentes. Les joueurs sont fictifs et les portraits sont générés.</p>'
function form(t){
  return `<span class="form-strip" title="Du plus récent au plus ancien">${t.form.map(r=>`<span class="form-${r}">${r}</span>`).join('')}</span>`
}
function tabs(page,items,active){
  return `<div class="league-tabs">${items.map(([id,label])=>`<a href="#${page}${id?'/'+id:''}" ${id===active?'aria-current="page"':''}>${label}</a>`).join('')}</div>`
}

function standingsPreview({brand,icon}){
  return `<aside class="league-box preview">
    <h2 class="inline">${agrimaLogo} Classement · J${latest.number}</h2>
    <div class="preview-row"><span>#</span>Club<span>J</span><span>Pts</span></div>
    ${standings.slice(0,5).map((t,i)=>`<button class="preview-row" data-sport="club/${i}">
      <span>${i+1}</span><span class="inline">${brand(t.name)}${t.name}</span><span>${t.games.length}</span><strong>${t.points}</strong>
    </button>`).join('')}
    <a class="between" href="#classements">Classement complet ${icon('ArrowRight')}</a>
    <a class="between" href="#classements/buteurs">Meilleurs buteurs ${icon('ChevronRight')}</a>
    <a class="between" href="#classements/passeurs">Meilleurs passeurs ${icon('ChevronRight')}</a>
  </aside>`
}
function roundCard({number,games},{brand,icon,shortDate}){
  const club=name=>`<button data-sport="${clubKey(name)}">${brand(name)}<span>${name}</span></button>`
  const date=g=>formatDate(g.date,{day:'numeric',month:'short'})
  return `<section class="league-box round">
    <div class="between round-title"><h2>Journée ${number}</h2><span>${date(games.at(-1))} – ${date(games[0])}</span></div>
    ${games.map(g=>`<div class="score-line">
      <time datetime="${new Date(g.date).toISOString().slice(0,10)}">${shortDate(g.date)}</time>
      ${club(g.home)}
      <a href="${g.url}" target="_blank" rel="noopener" aria-label="${g.home} ${g.x} à ${g.y} ${g.away}, feuille de match FECOFOOT" title="Feuille de match FECOFOOT">${g.x} – ${g.y}${icon('ExternalLink')}</a>
      ${club(g.away)}
    </div>`).join('')}
  </section>`
}
function results(ctx){
  const {section,brand}=ctx
  const demo=section==='demo'
  const round=matchdays.find(r=>section==='j'+r.number)
  const items=[['','Toutes'],...matchdays.map(r=>['j'+r.number,'J'+r.number]),['demo','Démo']]
  return `<div class="results-layout"><div>
    ${tabs('resultats',items,demo?'demo':round?section:'')}
    ${demo?`<div class="league-box sports demo-list"><h2>Matchs du calendrier</h2>${demoNote}${recentGames().map(m=>resultRow(m,brand)).join('')}</div>`:
      (round?[round]:matchdays).map(d=>roundCard(d,ctx)).join('')+source}
    </div>${standingsPreview(ctx)}</div>`
}
function directory({brand,icon}){
  const cards=standings.map((t,i)=>({t,i})).sort((a,b)=>a.t.name.localeCompare(b.t.name,'fr'))
  return `<div class="between teams-heading"><h2>Les ${cards.length} clubs</h2>
    <label class="club-search">${icon('Search')}<input type="search" placeholder="Rechercher un club" aria-label="Rechercher un club"></label></div>
    <div class="club-grid">${cards.map(({t,i})=>`<button class="league-box club-card" data-sport="club/${i}" data-name="${t.name}">
      ${brand(t.name)}<span><strong>${t.name}</strong><small>${position(i)} · ${t.points} pts</small></span>${icon('ChevronRight')}
    </button>`).join('')}</div>
    <p class="no-club" hidden role="status">Aucun club trouvé.</p>${source}`
}
function nationalTeam(){
  const [name,body]=selectionView()
  return `<section class="sports national-team"><h2>${name}</h2>${body}</section>`
}
function leagueTable({brand}){
  return `<div class="league-box board"><table aria-label="Classement de Ligue 1 Agrima">
    <thead><tr><th>#</th><th>Club</th><th>J</th><th>V</th><th>N</th><th>D</th><th class="extra">BP</th><th class="extra">BC</th><th>Diff.</th><th>Pts</th><th class="extra">Forme</th></tr></thead>
    <tbody>${standings.map((t,i)=>`<tr>
      <td>${i+1}</td><th scope="row"><button class="inline" data-sport="club/${i}">${brand(t.name)}${t.name}</button></th>
      <td>${t.games.length}</td><td>${t.wins}</td><td>${t.draws}</td><td>${t.losses}</td><td class="extra">${t.scored}</td><td class="extra">${t.conceded}</td>
      <td>${diff(t.diff)}</td><td class="points">${t.points}</td><td class="extra">${form(t)}</td>
    </tr>`).join('')}</tbody>
    </table></div>
    <p class="league-source">J = matchs joués · V = victoires · N = nuls · D = défaites · BP = buts pour · BC = buts contre · Diff. = différence de buts · Pts = points</p>`
}
function playersTable(stat){
  const rows=leaders(stat)
  const goals=stat==='goals'
  return `<div class="sports">${demoNote}</div><div class="league-box board"><table aria-label="${goals?'Meilleurs buteurs':'Meilleurs passeurs'} de démonstration">
    <thead><tr><th>#</th><th>Joueur</th><th>Matchs</th><th>${goals?'Buts':'Passes décisives'}</th></tr></thead>
    <tbody>${rows.map(p=>`<tr><td>${p.rank}</td><th scope="row">
      <button class="inline" data-sport="player/${clubs.indexOf(p.team)}/${p.index}/league">${portrait(p.id)}<span>${p.name}<small>${p.team}</small></span></button>
    </th><td>${p.played}</td><td class="points">${p[stat]}</td></tr>`).join('')||'<tr><td colspan="4">Aucune statistique disponible.</td></tr>'}</tbody></table></div>`
}
// Coupe masculine 2026 · Karel Stokkermans, RSSSF. Les vainqueurs sont indiqués en premier.
function cupRankings({brand}){
  const cara='CARA Brazzaville',jst='JS Talangaï',inter='Inter Club',vclub='V. Club'
  const initials={'Patronage Sainte-Anne':'PSA',Munisport:'MUN'}
  function team(name,score){
    const badge=initials[name]?`<span class="cup-initials">${initials[name]}</span>`:brand(name)
    const label=`<span>${name}</span><strong>${score}</strong>`
    return initials[name]?`<div class="cup-team">${badge}${label}</div>`:
      `<button class="cup-team" data-sport="${clubKey(name)}">${badge}${label}</button>`
  }
  function match(round,day,a,b,x,y,pens=''){
    return `<section class="cup-match">
      <h2>${round} <span>· ${day} août</span></h2>
      <div class="cup-pair">${team(a,x)}${team(b,y)}</div>
      ${pens?`<p>${pens} aux tirs au but</p>`:''}
    </section>`
  }
  return `<div class="cup-bracket">
    <div class="cup-final">
      <img class="cup-trophy" src="images/coupe.svg" alt="">
      ${match('Finale',14,cara,jst,1,1,'3 – 2')}
      <div class="cup-winner">Vainqueur<strong>${cara}</strong></div>
    </div>
    <div class="cup-side cup-left">
      ${match('Demi-finale',10,cara,vclub,2,2,'5 – 3')}
      <div class="cup-quarters">
        ${match('Quart de finale',7,cara,'Étoile du Congo',2,1)}
        ${match('Quart de finale',7,vclub,'Munisport',0,0,'5 – 4')}
      </div>
    </div>
    <div class="cup-side cup-right">
      ${match('Demi-finale',10,jst,inter,3,0)}
      <div class="cup-quarters">
        ${match('Quart de finale',6,jst,'Patronage Sainte-Anne',3,1)}
        ${match('Quart de finale',7,inter,'AS Otohô',1,0)}
      </div>
    </div>
  </div>
  <p class="league-source">Tableau final · <a href="https://www.rsssf.org/tablesk/kong2026.html" target="_blank" rel="noopener">Karel Stokkermans, RSSSF ↗</a> · <a href="https://www.aci.cg/congo-football-la-jst-et-le-cara-se-retrouvent-en-finale-de-la-coupe-du-congo/" target="_blank" rel="noopener">Demi-finales ↗</a> · <a href="https://gouvernement.cg/coupe-du-congo-cara-vainqueur-34-ans-apres/" target="_blank" rel="noopener">Finale ↗</a></p>`
}
function rankings(ctx){
  const items=[['','Équipes'],['buteurs','Meilleurs buteurs'],['passeurs','Meilleurs passeurs']]
  const active=items.find(([id])=>id===ctx.section)?.[0]||''
  return tabs('classements',items,active)+(active?playersTable(active==='buteurs'?'goals':'assists'):source+leagueTable(ctx))
}
export function renderPage(panel,ctx){
  const {page,title,icon,normalize}=ctx
  const national=page==='equipes'&&ctx.section==='selection'
  const cup=page==='classements'&&ctx.section==='coupe'
  const content={resultats:results,equipes:national?nationalTeam:directory,classements:cup?cupRankings:rankings}
  const subtitle=national?ctx.brand('Congo')+' Congo · Diables rouges':
    cup?`${icon('Trophy')} Édition masculine <span>·</span> 2026`:`${agrimaLogo} Ligue 1 Agrima <span>·</span> ${season}`
  const link=national?['equipes','Voir les clubs']:cup?['classements','Voir la Ligue 1']:
    page==='classements'?['resultats','Voir les résultats']:['classements','Voir le classement']
  panel.innerHTML=`<div class="league-banner"><div class="wrap between">
    <div><div class="inline">${subtitle}</div><h1 id="league-title">${title}</h1></div>
    <a href="#${link[0]}" class="btn">${link[1]} ${icon('ArrowRight')}</a>
    </div></div><div class="wrap league-body">${content[page](ctx)}</div>`
  const search=panel.querySelector('input')
  if(search)search.oninput=()=>{
    const cards=panel.querySelectorAll('[data-name]')
    for(const card of cards)card.hidden=!normalize(card.dataset.name).includes(normalize(search.value))
    panel.querySelector('.no-club').hidden=!!panel.querySelector('[data-name]:not([hidden])')
  }
}
