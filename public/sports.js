import {selection,selectionStaff,internationals} from './archives.js'
import {clubs,matchStats,matchAt,summary,leagueGames,staff} from './stats.js?v=match1'
import {findMatch,longDate} from './catalog.js'
import {standings} from './live.js'
import {matchCentre} from './match-centre.js'
import {officialGames,publishedGames,officialScore} from './official.js'

const sheets=[
  ['players-a',[0,157,305,444,585,725,863,994,1122],[0,164,326,484,642,793,926,1050,1167,1285,1402]],
  ['players-b',[0,152,296,441,586,729,868,1002,1122],[0,158,311,464,616,761,907,1042,1172,1291,1402]],
  ['coaches',[0,195,389,581,775,969,1161],[0,203,407,609,811,1003,1181,1354]]
]
export function portrait(id,coach=false){
  const [sheet,x,y]=sheets[coach?2:Math.floor(id/80)]
  const col=id%(x.length-1),row=Math.floor((id%80)/(x.length-1))
  const crop=[x[col]+2,y[row]+2,x[col+1]-x[col]-4,y[row+1]-y[row]-4]
  return `<svg class="headshot" viewBox="${crop.join(' ')}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <image width="${x.at(-1)}" height="${y.at(-1)}" href="images/${sheet}.webp"/>
  </svg>`
}
const clubId=name=>clubs.indexOf(name)
const disclaimer='<p class="demo-stats">Démonstration · Effectifs fictifs, portraits générés et statistiques simulées.</p>'
const tabs=(items,active)=>`<div class="sport-tabs">${items.map(([text,key])=>`<button data-tab="${key}" aria-pressed="${active===key}">${text}</button>`).join('')}</div>`
const metrics=items=>`<div class="metrics">${items.map(([label,n])=>`<div><b>${n}</b><small>${label}</small></div>`).join('')}</div>`
const external=(href,label)=>`<a class="source-link" target="_blank" rel="noopener" href="${href}">${label} ↗</a>`
const official='https://fecofoot.cg/'
const congoLink=external(official+'team/congo/','Source · Sélection A de la FECOFOOT')
const clubRoute=name=>'team/'+clubId(name)
const careerRoute=(name,p)=>'player/'+clubId(name)+'/'+p
function playerList(name,players,matchId=''){
  return `<div class="players">
    <div class="stats-head"><span>Joueur</span><span>Min</span><span>Buts</span><span title="Passes décisives">PD</span><span></span></div>
    ${players.map((p,n)=>`<button data-sport="${careerRoute(name,n)}${matchId?'/'+matchId:''}">
      <span class="person">${portrait(p.id)}<span>${p.name}<small>N° ${p.number} · ${p.position}</small></span></span>
      <span>${p.minutes}</span><span>${p.goals}</span><span>${p.assists}</span><span>›</span>
    </button>`).join('')}
  </div><p class="stats-note">Min = minutes jouées · PD = passes décisives</p>`
}
export function resultRow(match,brand){
  const [a,b]=matchStats(match)
  return `<button class="result-row" data-sport="match/${match.id}">
    <small>${longDate(match.date)} · ${match.competition}</small>
    <span>${a.name}${brand(a.name)}</span><b>${a.goals} – ${b.goals}</b><span>${brand(b.name)}${b.name}</span>
  </button>`
}
const internationalSources=()=>`<div class="source-note">Saison 2024-2025 · 11v11 · ${external('https://www.11v11.com/teams/congo/tab/stats/option/appearances/season/2025/','Sélections')} et ${external('https://www.11v11.com/teams/congo/tab/stats/option/scorers/season/2025/','buts')}</div>`
function realPortrait([name,,,photo]){
  return photo?`<img src="images/selection/${photo}.webp" alt="">`:`<span class="initials">${name.split(' ').map(s=>s[0]).join('')}</span>`
}
export function selectionView(){
  const row=(entry,i)=>{
    const [name,role,slug]=entry
    const record=internationals[i+1]
    const stats=record?`${record[0]} sél. · ${record[1]} but${record[1]>1?'s':''}`:'Stats indisponibles'
    const label=`${realPortrait(entry)}<span>${name}<small>${role}</small>${slug?`<small>${stats}</small>`:''}</span>`
    return slug?`<button class="person" data-sport="national/${i}">${label}</button>`:`<div class="person">${label}</div>`
  }
  return ['Sélection A du Congo',`<div class="source-note">Effectif publié sur le site de la fédération. La liste n’est pas datée et peut avoir changé. ${congoLink}</div>
    <h3>Staff</h3><div class="directory">${selectionStaff.map(row).join('')}</div>
    <h3>Joueurs</h3>${internationalSources()}<div class="directory">${selection.map(row).join('')}</div>`]
}
function nationalProfile(i){
  const player=selection[i]
  const [name,role,slug,photo]=player
  const record=internationals[Number(i)+1]
  return ['Sélection A · Congo',`<div class="profile-head">${realPortrait(player)}<div><h3>${name}</h3>${role}</div></div>
    ${photo?'':'<p class="stats-note">Photo indisponible sur la fiche de la fédération.</p>'}
    <h3>Statistiques internationales</h3>${internationalSources()}
    ${record?metrics([['Sélections',record[0]],['Buts',record[1]]]):'<p class="stats-note">Statistiques non confirmées pour ce joueur.</p>'}
    ${external(official+'player/'+slug+'/','Fiche du joueur sur fecofoot.cg')}`]
}

export function createSports({modal,openModal,brand,icon,facts}){
  const stack=[]
  function render(key){
    const [view,id,tab='squad',fixtureId]=key.split('/')
    const name=clubs[id]
    if(view==='selection')return selectionView()
    if(view==='national')return nationalProfile(id)
    if(view==='club'){
      const rank=standings.findIndex(team=>team.name===id)
      const t=standings[rank]
      const demo=clubId(t.name)>=0
      return ['Fiche du club',`<div class="profile-head">${brand(t.name)}<div><h3>${t.name}</h3>
        Ligue 1 Agrima · ${rank+1}${rank===0?'ᵉʳ':'ᵉ'} · ${t.points} points</div></div>
        ${metrics([['Victoires',t.wins],['Nuls',t.draws],['Défaites',t.losses],['Buts marqués',t.scored??'—'],['Buts encaissés',t.conceded??'—'],['Différence',t.diff]])}
        ${demo?`<button class="btn outline wide" data-sport="${clubRoute(t.name)}">Joueurs et staff · Démo ${icon('ChevronRight')}</button>`:'<p class="stats-note">Effectif et staff indisponibles pour ce club.</p>'}
        <h3>Matchs de Ligue 1 · 2026–2027</h3>
        ${publishedGames().filter(g=>g.home===t.name||g.away===t.name).map(g=>`<button class="result-row" data-sport="official/${g.id}">
          <small>${longDate(g.date)} · ${officialScore(g)?'Stats du match':'En attente'}</small><span>${g.home}${brand(g.home)}</span><b>${officialScore(g)||'–'}</b><span>${brand(g.away)}${g.away}</span></button>`).join('')}`]
    }
    if(view==='match'||view==='official'){
      const official=view==='official'
      const m=official?officialGames.get(id):findMatch(id)
      return matchCentre(m,official,tab,{brand,tabs,playerList,facts,disclaimer},fixtureId)
    }
    const leagueOnly=fixtureId==='league'
    const data=summary(name,leagueOnly?leagueGames():undefined)
    if(view==='player'){
      const match=!leagueOnly&&fixtureId&&findMatch(fixtureId)
      const p=match?matchAt(match).find(s=>s.name===name).players[tab]:data.players[tab]
      return ['Fiche du joueur',`<div class="profile-head">${portrait(p.id)}<div><h3>${p.name}</h3>N° ${p.number} · ${p.position}
        <button data-sport="${clubRoute(name)}">${name} ${icon('ChevronRight')}</button></div></div>
        ${disclaimer}
        <h3>${match?match.home+' – '+match.away:(leagueOnly?'Ligue 1 Agrima · ':'Bilan sur ')+data.games.length+' match'+(data.games.length===1?'':'s')}</h3>
        ${match?`<p class="stats-note">${longDate(match.date)}</p>`:''}
        ${metrics([['Minutes',p.minutes],['Buts',p.goals],['Passes décisives',p.assists],['Tirs',p.shots],['Tirs cadrés',p.onTarget],['Passes',p.passes],['Cartons jaunes',p.yellow]])}
        ${match?`<button class="btn outline wide" data-sport="${careerRoute(name,tab)}">Voir le bilan du joueur</button>`:
        '<h3>Matchs joués</h3>'+data.games.map(m=>resultRow(m,brand)).join('')}`]
    }
    const roster=playerList(name,data.players)
    const members=staff(name).map(p=>`<div class="person">${portrait(p.id,true)}<span>${p.name}<small>${p.position}</small></span></div>`).join('')
    return ['Fiche de l’équipe',`<div class="profile-head">${brand(name)}<div><h3>${name}</h3>${data.games.length} matchs terminés · ${data.goals} but${data.goals===1?'':'s'} marqué${data.goals===1?'':'s'}</div></div>
      ${name==='Congo'?'<button class="selection-link" data-sport="selection">Sélection A publiée par la FECOFOOT ›</button>':''}
      ${disclaimer}
      ${metrics([['Victoires',data.wins],['Nuls',data.draws],['Défaites',data.losses],['Buts encaissés',data.against]])}
      ${tabs([['Joueurs','squad'],['Staff','staff'],['Résultats','games']].map(([label,value])=>[label,'team/'+id+'/'+value]),'team/'+id+'/'+tab)}
      ${tab==='staff'?'<div class="staff">'+members+'</div>':tab==='games'?data.games.map(m=>resultRow(m,brand)).join(''):roster}`]
  }
  function visit(key,replace=false){
    if(!modal.open||!modal.querySelector('.sports'))stack.length=0
    if(replace)stack.pop()
    const [title,body]=render(key)
    stack.push(key)
    const back=stack.length>1?`<button class="inline sport-back" data-sport="back">${icon('ChevronLeft')}Retour</button>`:''
    openModal(title,`<div class="sports">${back}${body}</div>`)
  }
  // Rafraîchir le panneau en place sans fermer les fiches ou perdre le défilement.
  function tick(event){
    if(!modal.open||!modal.querySelector('.sports'))return
    const key=stack.at(-1)
    if(!key)return
    const [view,id]=key.split('/')
    const game=view==='match'?findMatch(id):view==='player'?findMatch(key.split('/')[3]):null
    if(view!=='official'&&view!=='club'&&!game)return
    if(event.type==='demo-minute'&&!game)return
    if(event.type==='fixtures-updated'&&game)return
    const [title,body]=render(key)
    const panel=modal.querySelector('.sports')
    const focused=document.activeElement
    const index=[...panel.querySelectorAll('button,summary,a')].indexOf(focused)
    const expanded=[...panel.querySelectorAll('details')].map(d=>d.open)
    const scroll=modal.scrollTop
    const back=panel.querySelector('.sport-back')
    panel.innerHTML=body
    if(back)panel.prepend(back)
    panel.querySelectorAll('details').forEach((d,i)=>d.open=!!expanded[i])
    modal.querySelector('#modal-title').textContent=title
    panel.querySelectorAll('button,summary,a')[index]?.focus({preventScroll:true})
    modal.scrollTop=scroll
  }
  for(const type of ['fixtures-updated','demo-minute','ranking-changed'])document.addEventListener(type,tick)
  return button=>{
    const {sport,tab}=button.dataset
    if(sport==='back'){stack.pop();visit(stack.at(-1),true)}
    else visit(sport||tab,!!tab)
  }
}
