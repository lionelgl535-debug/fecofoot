import {refreshFixtures} from './official.js'
import {clubs,finished,matchAt,matchClock,matchDuration} from './stats.js?v=match1'
import {archiveCrests} from './archives.js'
import {leaguePages,renderPage,updateRanking,refreshResults} from './pages.js?v=match1'
import {refreshRanking,standings} from './live.js'
import {createSports} from './sports.js?v=match1'
import {breakdown,mobileNumber,operators} from './payment.js'
import {agrimaLogo,animateCalendar,createReel,matchup,scrollBehavior} from './motion.js?v=match1'
import {dayMs,weekMs,watOffset,today,monday,formatDate,longDate,price,categories,venues,teams,competitions,schedule,findMatch,highlights} from './catalog.js'
const $ = selector => document.querySelector(selector)
const icon = name => `<svg aria-hidden="true"><use href="icons.svg#${name}"/></svg>`
const normalize = s => s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const shortDate = date => formatDate(date,{weekday:'short',day:'numeric',month:'short'}).replace(/^./,s=>s.toUpperCase())
let firstWeek=monday(today())
const modal = $('#modal')
let weekly=false
let week=0, day=-1, venue='', league=''
let orders=[], draft, busy=false
const facts = m => `<div class="facts">
  <div class="inline">${icon('CalendarDays')}${longDate(m.date)}<span class="separator"></span>${icon('Clock3')}${m.time}</div>
  <div class="inline">${icon('MapPin')}${m.stadium}, ${m.city}</div>
</div>`
const crests={...teams,...archiveCrests}
const brand = team => crests[team] ? `<img src="images/${crests[team]}.png" alt="">` : `<span class="flag ${team.toLowerCase()}"></span>`
const playWeek=createReel({dialog:$('#reel'),icon,brand})
const homeReel=createReel({hero:$('.hero'),icon,brand})
const sports=createSports({modal,openModal,brand,icon,facts})
const score=m=>matchAt(m).map(side=>side.goals).join(' – ')
const teamLink=name=>`<button class="team" data-sport="team/${clubs.indexOf(name)}">${brand(name)}${name}</button>`
const team = name => `<div class="team">${brand(name)}${name}</div>`
const duel = m => `<div class="duel">${team(m.home)}<div class="time">${m.time}<small>VS</small></div>${team(m.away)}</div>`
function card(m){
  const closed = m.kickoff<=Date.now()
  const done=finished(m)
  return `<article class="card">
    <div class="between card-head"><span class="inline league">${m.competition===competitions[0]?agrimaLogo:icon('Trophy')}${m.competition===competitions[2]?'Match amical':m.competition}</span>
    <span class="inline">${icon('Calendar')}${shortDate(m.date)}</span></div>
    <div class="duel">${teamLink(m.home)}<div class="time">${done?score(m):closed?`<span data-score="${m.id}">${score(m)}</span>`:m.time}<small>${done?'Terminé':closed?`<span class="live-clock" data-clock="${m.id}">${matchClock(m).label}</span>`:'VS'}</small></div>${teamLink(m.away)}</div>
    <p class="inline place">${icon('MapPin')}${m.stadium}, ${m.city}</p>
    ${closed?`<div class="between buy"><span>${done?'Score simulé':'Direct simulé'}<b>${m.time}</b></span><button class="primary btn" data-sport="match/${m.id}">${done?'Stats du match':'Suivre le match'} ${icon('ChevronRight')}</button></div>`:`<div class="between buy"><span>À partir de<b>${price(m.prices[0])}</b></span>
    <button class="primary btn" data-buy="${m.id}">${icon('Ticket')}Acheter</button></div>`}
  </article>`
}
function weekLabel(start) {
  const last=start+6*dayMs
  const same = field=>formatDate(start,field)===formatDate(last,field)
  const from = formatDate(start,{day:'numeric',month:same({month:'long'})?undefined:'short',year:same({year:'numeric'})?undefined:'numeric'})
  const to = formatDate(last,{day:'numeric',month:same({month:'long'})?'long':'short',year:'numeric'})
  return from+' – '+to
}
function matchBand(m){
  const club = name => `<button class="club" data-sport="team/${clubs.indexOf(name)}" aria-label="Fiche de l’équipe ${name}">${brand(name)}<span>${name}</span></button>`
  const details=m.kickoff<=Date.now()?`data-sport="match/${m.id}"`:`data-details="${m.id}"`
  return `<div class="match-band">
    <div class="lineup">${club(m.home)}${club(m.away)}</div>
    <button class="ground" ${details} aria-label="Détails du match ${m.home} contre ${m.away} à ${m.city}"><b>${icon('MapPin')}${m.city}</b><span>${m.stadium}</span></button>
  </div>`
}
function matchSlot(m){
  const closed = m.kickoff <= Date.now()
  if(closed&&!finished(m))return `<button class="slot final-score playing" data-sport="match/${m.id}" aria-label="${m.home} contre ${m.away}, suivre le match simulé">
      <strong data-score="${m.id}">${score(m)}</strong><small data-clock="${m.id}">${matchClock(m).label}</small><span class="ribbon"><span>Direct · Démo</span><abbr>Démo</abbr></span></button>`
  if(finished(m))return `<button class="slot final-score" data-sport="match/${m.id}" aria-label="${m.home} ${score(m)} ${m.away}, résultat simulé et statistiques des joueurs">
      <strong>${score(m)}</strong><small>Voir les stats</small><span class="ribbon"><span>Terminé · Démo</span><abbr>Fin</abbr></span></button>`
  const label = [m.home+' contre '+m.away, longDate(m.date), m.time, m.competition, m.stadium, m.city, 'À partir de '+price(m.prices[0])].join(', ')
  const index = competitions.indexOf(m.competition)
  return `<button class="slot league-${index}" data-buy="${m.id}" title="${label}" aria-label="${label}">
    <strong>${m.time.replace(':','<i>h</i>')}</strong>
    <small>Dès ${price(m.prices[0])}</small>
    <span class="ribbon"><span>${index===0?agrimaLogo:''}${index===2?'Match amical':m.competition}</span><abbr>${['L1','Coupe','Amical'][index]}</abbr></span>
  </button>`
}
function matchDetails(m){
  const closed=m.kickoff<=Date.now()
  openModal('Détails du match',`<div class="match-poster">${matchup(m,brand,'VS',true)}<div class="wipe" aria-hidden="true"></div></div>
    <div class="match-info">${facts(m)}</div>
    <div class="stack match-prices">${categories.map((text,i)=>`<div class="between"><span>${text}</span><b>${price(m.prices[i])}</b></div>`).join('')}
      <button data-buy="${m.id}" class="btn primary wide" ${closed?'disabled':''}>${icon('Ticket')}${closed?'Vente fermée':'Acheter un billet'}</button>
    </div>${demo}`)
}
function drawWeek(matches,start){
  const now=today()
  const dates=Array.from({length:7},(_,i)=>start+i*dayMs)
  const state=date=>date<now?'past':date===now?'today':''
  const head=dates.map(date=>{
    const name=longDate(date).split(' ')[0]
    return `<th scope="col" class="${state(date)}" aria-label="${longDate(date)}" ${date===now?'aria-current="date"':''}>
      <span class="weekday">${name}</span><span class="abbrev">${name.slice(0,3)}</span> <b>${formatDate(date,{day:'2-digit'})}</b>
    </th>`
  }).join('')
  const rows=matches.map(m=>`<tr>
    <th scope="row">${matchBand(m)}</th>
    ${dates.map(date=>`<td class="${state(date)}">${date===m.date?matchSlot(m):''}</td>`).join('')}
  </tr>`).join('')
  const rates=categories.map((name,i)=>{
    const minimum=Math.min(...matches.map(m=>m.prices[i]))
    return `<div><span>${name}</span><strong>Dès ${price(minimum)}</strong></div>`
  }).join('')
  $('#guidance').textContent=matches.some(m=>m.kickoff>Date.now())?'Choisissez un horaire pour acheter ou un score pour voir les stats.':'Sélectionnez un score pour voir les statistiques du match.'
  $('.guide').hidden=!matches.length
  $('#timetable').innerHTML=matches.length?`
    <div id="week-frame" role="region" tabindex="0" aria-label="Matchs par jour, ${weekLabel(start)}">
      <table class="week-table">
        <colgroup><col class="match-column"><col span="7"></colgroup>
        <thead><tr><th scope="col"><span class="inline">${icon('CalendarDays')}<span>${weekLabel(start)}</span></span></th>${head}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <section class="rates" aria-label="Tarifs des matchs affichés"><h3 class="inline">${icon('Ticket')}Tarifs</h3>${rates}</section>`:
    `<div class="empty">${icon('CalendarX2')}<h3>Aucun match pour cette sélection</h3><button class="btn outline" data-action="reset">Voir toute la semaine</button></div>`
  const frame=$('#week-frame')
  if(frame){
    frame.addEventListener('scroll',updateScroll,{passive:true})
    updateScroll()
  }
}
function updateScroll(){
  const frame=$('#week-frame')
  if(!frame)return
  $('.scroll-days').hidden=frame.clientWidth>=frame.scrollWidth
  $('[data-scroll="-1"]').disabled=frame.scrollLeft<=1
  $('[data-scroll="1"]').disabled=frame.scrollLeft+frame.clientWidth>=frame.scrollWidth-1
}
function setZoom(expanded){
  const toggle=$('[data-action="zoom"]')
  $('#matchs').classList.toggle('expanded',expanded)
  toggle.setAttribute('aria-pressed',expanded)
  toggle.innerHTML=expanded?icon('Minimize2')+'Réduire':icon('Maximize2')+'Agrandir'
  const frame=$('#week-frame')
  if(frame){
    frame.scrollLeft=0
    updateScroll()
  }
}
function calendar(direction=0){
  const start=firstWeek+week*weekMs
  const matches=schedule(start).filter(m=>(venue===''||Number(venue)===m.venue)&&(!league||m.competition===league))
  const selected=matches.filter(m=>day===-1||day===m.day)
  $('#range').textContent=weekLabel(start)
  $('[data-week="-1"]').disabled=week<=-2
  $('[data-week="1"]').disabled=week>=4
  $('#city').value=venue
  $('#chips').innerHTML=[!weekly&&venue!==''&&[venues[venue][0],'venue'],league&&[league,'league'],week!==0&&['Revenir à cette semaine','week']].filter(Boolean).map(([label,id])=>`<button data-remove="${id}" class="inline">${label}${icon(id==='week'?'RotateCcw':'X')}</button>`).join('')
  if(weekly){
    drawWeek(matches,start)
    $('.trailer').onclick=()=>playWeek(matches,weekLabel(start))
    animateCalendar($('#timetable'),direction)
    return
  }
  if($('#league-page').hidden){
    const film=highlights(start,selected,day)
    const playing=selected.filter(m=>m.kickoff<=Date.now()&&!finished(m))
    homeReel(playing.length?[...playing,...selected.filter(m=>m.kickoff>Date.now())]:film.matches,weekLabel(playing.length?start:film.start))
  }
  $('#days').innerHTML=`<button class="day" data-day="-1" aria-pressed="${day===-1}">${icon('CalendarDays')}<span class="all-text">Tous les jours</span></button>`+
    ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map((label,i)=>{
      const t=start+i*dayMs
      const has=matches.some(m=>m.day===i)
      return `<button class="day ${has?'available':''}" aria-label="${longDate(t)}" data-day="${i}" aria-pressed="${day===i}">
      <span>${label}.</span><b>${formatDate(t,{day:'2-digit'})}</b></button>`
    }).join('')
  $('#games').innerHTML=selected.map(card).join('')||`<div class="empty">${icon('CalendarX2')}<h3>Aucun match pour cette sélection</h3><button class="btn outline" data-action="reset">Voir toute la semaine</button></div>`
  animateCalendar($('#matchs'),direction)
}
function openModal(title,body){
  modal.innerHTML=`<div class="between modal-head"><h2 id="modal-title">${title}</h2>
    <button class="iconbtn" data-action="close" aria-label="Fermer">${icon('X')}</button></div><div class="content">${body}</div>`
  if(!modal.open) modal.showModal()
  modal.scrollTop=0
  const input=modal.querySelector('[autofocus]') || modal.querySelector('[data-action="close"]')
  input.focus({preventScroll:true})
}
function openFilters(){
  const option=(key,name,v)=>`<option value="${key}" ${key===v?'selected':''}>${name}</option>`
  openModal('Filtrer les matchs',`<form id="filtersForm" class="stack">
    <label>Compétition<select id="league"><option value="">Toutes les compétitions</option>${competitions.map(c=>option(c,c,league)).join('')}</select></label>
    <label>Stade<select id="venue"><option value="">Tous les stades</option>${venues.map(([s,c],i)=>option(String(i),s+', '+c,venue)).join('')}</select></label>
    <div class="row"><button type="button" data-action="clear" class="btn outline">Réinitialiser</button><button class="btn primary">Appliquer</button></div>
  </form>`)
  $('#filtersForm').onsubmit=e=>{
    e.preventDefault()
    league=$('#league').value
    venue=$('#venue').value
    calendar()
    modal.close()
  }
}
function openVenues(){
  openModal('Stades',`<p>Choisissez un stade pour voir ses matchs de la semaine.</p><div class="list">${venues.map(([stadium,city],i)=>`
    <button data-venue="${i}" class="row item">${icon('MapPin')}<span>${stadium}<small>${city}</small></span>${icon('ChevronRight')}</button>`).join('')}</div>`)
}
function search(){
  openModal('Rechercher un match',`<input type="search" id="query" autofocus placeholder="Équipe, compétition, ville ou stade…" aria-label="Rechercher un match"><div id="results" class="list"></div>`)
  const render=()=>{
    const q=normalize($('#query').value)
    $('#results').innerHTML=Array.from({length:5},(_,i)=>schedule(firstWeek+i*weekMs)).flat()
      .filter(m=>m.kickoff>Date.now()&&normalize([m.home,m.away,m.competition,m.stadium,m.city,longDate(m.date)].join(' ')).includes(q))
      .map(m=>`<button data-buy="${m.id}" class="row item">${brand(m.home)}<span>${m.home} – ${m.away}<small>${shortDate(m.date)} · ${m.time} · ${m.city}</small></span>${icon('ChevronRight')}</button>`).join('')||'<p>Aucun résultat. Essayez une autre recherche.</p>'
  }
  $('#query').oninput=render
  render()
}
function help(){
  openModal('Aide et informations',`<div class="notice">Cette version de démonstration utilise des matchs et des prix fictifs. Aucun débit n’est effectué. Les billets ne donnent pas accès au stade.</div>
    <details open><summary>Comment acheter un billet ?</summary><p>Choisissez votre match dans le calendrier, puis une tribune et le nombre de places. Pour simuler le paiement, indiquez un numéro fictif à neuf chiffres commençant par 06, 05 ou 04. Vous pourrez vérifier les frais avant de confirmer.</p></details>
    <details><summary>Où retrouver mes billets ?</summary><p>Ouvrez « Mes achats » sur ce navigateur pour télécharger vos billets et le reçu PDF de votre commande. Si vous effacez les cookies du site, vous perdrez l’accès à ces commandes.</p></details>
    <details><summary>Comment voir les résultats et les équipes ?</summary><p>Cliquez sur un score pour comparer les deux équipes, puis choisissez l’une des équipes dans les onglets pour consulter les statistiques des joueurs. Cliquez sur un écusson pour retrouver le groupe et le staff. Les archives de la FECOFOOT sont séparées des simulations.</p></details>
    <details><summary>Quand les ventes ferment-elles ?</summary><p>Les ventes se terminent au coup d’envoi. Les horaires sont indiqués à l’heure de Brazzaville (UTC+1).</p></details>
    <details><summary>Où vérifier le programme officiel ?</summary><p>Consultez le <a target="_blank" rel="noopener" href="https://fecofoot.cg/2026/12/19/ligue-2-calendrier-phase-aller/">calendrier de Ligue 2</a> et les dernières annonces sur le <a target="_blank" rel="noopener" href="https://fecofoot.cg/">site de la FECOFOOT</a>.</p></details>`)
}

const browserOnly=document.documentElement.dataset.orders==='browser'
async function api(data) {
  if(browserOnly){
    const {browserOrders}=await import('./browser-orders.js')
    return browserOrders(data)
  }
  const response=await fetch('/api/orders',data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
  const json=await response.json()
  if(!response.ok) throw new Error(json.error)
  return json
}
const session=api().then(()=>true).catch(()=>false)
const demo='<div class="notice">Démonstration · Aucun débit réel. Ce billet ne donne pas accès au stade.</div>'
const total=()=>price(draft.qty*draft.fixture.prices[draft.category])
function selectSeats(){
  const {fixture:m,category,qty}=draft
  openModal('Choisir mes billets',`<div class="summary">${duel(m)}${facts(m)}</div>
    <h3>Tribune</h3>
    <div class="options">${categories.map((label,i)=>`<label class="choice"><input type="radio" name="tribune" value="${i}" ${i===category?'checked':''}>${label}<b>${price(m.prices[i])}</b></label>`).join('')}</div>
    <div class="between count"><h3>Nombre de billets</h3><div class="row">
      <button class="iconbtn" data-qty="-1" aria-label="Retirer un billet">${icon('Minus')}</button>
      <b id="qty" aria-live="polite">${qty}</b><button class="iconbtn" data-qty="1" aria-label="Ajouter un billet">${icon('Plus')}</button></div>
    </div>
    <div class="between total"><b>Hors frais</b><strong id="total" aria-live="polite">${total()}</strong></div>
    <button class="btn primary wide" data-action="checkout">Continuer ${icon('ArrowRight')}</button>${demo}`)
  updateTotal()
}
function updateTotal(){
  $('#qty').textContent=draft.qty
  $('#total').textContent=total()
  $('[data-qty="-1"]').disabled=draft.qty<=1
  $('[data-qty="1"]').disabled=draft.qty>=6
}
const countLabel = qty => qty+' billet'+(qty>1?'s':'')
const walletIcon = i => `<svg class="wallet-icon" viewBox="${operators[i].logo}" aria-hidden="true"><image href="images/operateurs.png" width="982" height="164"/></svg>`

function matchSummary(m,editable=false){
  return `<div class="event-summary">
    <div class="inline">${brand(m.home)}<h3>${m.home} – ${m.away}</h3>${brand(m.away)}</div>
    ${facts(m)}
    ${editable?`<div class="between selection"><span>${draft.qty} × ${categories[draft.category]}</span><button data-action="edit">Modifier</button></div>`:''}
  </div>`
}

function checkout(){
  openModal('Mes coordonnées',`${matchSummary(draft.fixture,true)}
    ${browserOnly?'<p class="notice">Utilisez des coordonnées fictives. Vos commandes de démonstration restent dans ce navigateur.</p>':''}
    <form id="contact" autocomplete="off">
      <label for="buyer-name">Nom de l’acheteur <span>(facultatif)</span></label>
      <input type="text" id="buyer-name" maxlength="64" placeholder="Prénom et nom">
      <label for="wallet-phone">Numéro Mobile Money</label>
      <div class="number-box"><input id="wallet-phone" type="tel" inputmode="tel" maxlength="26" required placeholder="06 123 45 67" aria-describedby="wallet-hint">${icon('Check')}</div>
      <p id="wallet-hint" aria-live="polite"></p>
      <div class="networks" role="group" aria-label="Opérateur Mobile Money">
        ${operators.map((op,i)=>`<button type="button" class="network" data-network="${i}">
          ${walletIcon(i)}<span>${op.name}<small>Numéros ${op.prefixes.join(' / ')}</small></span>
          <span class="tick">${icon('Check')}</span>
        </button>`).join('')}
      </div>
      <div class="between total"><b>Hors frais · ${countLabel(draft.qty)}</b><strong>${total()}</strong></div>
      <button type="submit" class="btn wide pay-btn" disabled>Continuer vers le paiement</button>
    </form>`)
  const buyer=$('#buyer-name'),phone=$('#wallet-phone'),form=$('#contact')
  buyer.value=draft.buyer
  phone.value=draft.phone
  buyer.oninput=()=>{draft.buyer=buyer.value}
  function validate(blur=false){
    draft.phone=phone.value
    const {network,formatted,invalid}=mobileNumber(phone.value)
    const error=invalid || (blur && !formatted)
    phone.setAttribute('aria-invalid',String(error))
    phone.parentElement.classList.toggle('complete',!!formatted)
    $('#wallet-hint').textContent=error
      ?'Entrez 9 chiffres commençant par 06, 05 ou 04, avec ou sans +242.'
      :'Mode démo · Utilisez un numéro fictif à 9 chiffres.'
    form.querySelectorAll('[data-network]').forEach((button,i)=>button.setAttribute('aria-pressed',String(i===network)))
    form.querySelector('[type="submit"]').disabled=!formatted
    return {network,formatted}
  }
  phone.oninput=()=>validate()
  phone.onblur=()=>validate(true)
  form.querySelectorAll('[data-network]').forEach((button,i)=>{
    button.onclick=()=>{
      const wallet=mobileNumber(phone.value)
      if(wallet.network!==i){
        const digits=phone.value.replace(/\D/g,'').replace(/^(?:00242|242)/,'')
        phone.value=operators[i].prefixes[0]+' '+digits.slice(2,9)
      }
      phone.focus()
      validate()
    }
  })
  form.onsubmit=e=>{
    e.preventDefault()
    const {network,formatted}=validate(true)
    if(!formatted)return
    draft.buyer=buyer.value.trim()
    draft.payment=network
    draft.phone=formatted
    draft.request=crypto.randomUUID()
    recap()
  }
  validate()
}

function recap(){
  const {fixture:m,qty,category,payment,phone,buyer}=draft
  const quote=breakdown(qty*m.prices[category])
  openModal('Récapitulatif',`${matchSummary(m)}
    <div class="recap">
      ${buyer?'<div class="between"><span>Acheteur</span><strong id="buyer-value"></strong></div>':''}
      <div class="between"><span>Tribune</span><strong>${categories[category].replace('Tribune ','')}</strong></div>
      <div class="between"><span class="inline">${walletIcon(payment)}${operators[payment].name}</span><strong>${phone}</strong></div>
      <div class="between"><span>${qty} × ${price(m.prices[category])}</span><strong>${price(quote.subtotal)}</strong></div>
      <div class="between"><span>Frais</span><strong>${price(quote.fees)}</strong></div>
    </div>
    <div class="between total"><b>Total à payer</b><strong>${price(quote.total)}</strong></div>
    <p class="simulation">Simulation sans débit ni accès au stade. Les coordonnées figurent sur le reçu.</p>
    <label class="include-contact"><input id="include-contact" type="checkbox" ${draft.includeContact?'checked':''}><span>Inclure ${buyer?'mon nom et ':''}mon numéro dans le QR code. Ces informations seront lisibles au scan.</span></label>
    <div id="error" role="alert"></div>
    <button class="btn pay-btn wide" data-action="pay">Simuler le paiement</button>
    <button class="btn wide back-btn" data-action="checkout">${icon('ChevronLeft')}Modifier ma sélection</button>`)
  if(buyer)$('#buyer-value').textContent=buyer
  $('#include-contact').onchange=e=>{draft.includeContact=e.target.checked}
}
async function pay(){
  if(busy)return
  busy=true
  modal.querySelectorAll('input,button').forEach(el=>el.disabled=true)
  const btn=$('[data-action="pay"]')
  btn.disabled=true
  btn.textContent='Validation…'
  try {
    if(!await session) await api()
    const {fixture,qty,category,payment,request,buyer,phone,includeContact}=draft
    const order=await api({match:fixture.id,category,qty,payment,request,buyer,phone,includeContact})
    const {ref}=order
    orders=[order,...orders.filter(o=>o.ref!==ref)]
    openModal('Commande confirmée',`<div class="success">${icon('CircleCheck')}Paiement simulé avec succès</div>
      <p>Vos billets et votre reçu sont disponibles dans « Mes achats » sur ce navigateur.</p>${ticketView(order)}
      <button class="btn primary wide" data-action="tickets">Mes achats</button>`)
  }catch(error){
    $('#error').textContent=error instanceof TypeError?'Connexion impossible. Veuillez réessayer.':error.message
    modal.querySelectorAll('input,button').forEach(el=>el.disabled=false)
    btn.textContent='Réessayer le paiement'
  }finally{busy=false}
}
function ticketView(o){
  const m=o.fixture
  return `<div class="order"><h3>${m.home} – ${m.away}</h3>${facts(m)}
    <p>${categories[o.category]} · ${countLabel(o.qty)} · ${price(o.total)}${o.receipt?' frais inclus':''}</p>
    <button class="btn wide primary" data-receipt="${o.ref}">${icon('Download')}Télécharger le reçu PDF</button>
    <p class="receipt-error" role="alert"></p>
    <div class="options">${Array.from({length:o.qty},(_,i)=>`<button class="btn outline" data-download="${o.ref}" data-number="${i+1}">${icon('Download')}Télécharger le billet ${i+1}</button>`).join('')}</div>
    <small>Démonstration · Non valable pour l’entrée</small></div>`
}
async function tickets(){
  openModal('Mes achats','<p>Chargement…</p>')
  const content=modal.querySelector('.content')
  try {
    await session
    orders=await api()
    content.innerHTML=orders.length?orders.map(ticketView).join(''):`<div class="empty">${icon('Ticket')}<h3>Vous n’avez pas encore de billet</h3>
      <p>Vos achats de démonstration apparaîtront ici.</p><button data-action="browse" class="btn primary">Voir les matchs</button></div>`
  } catch {
    content.innerHTML='<p>Impossible de charger vos billets.</p><button class="btn outline" data-action="tickets">Réessayer</button>'
  }
}
async function downloadReceipt(button,order){
  const error=button.nextElementSibling
  error.textContent=''
  button.disabled=true
  try {
    const {receiptPDF}=await import('./receipt.js')
    const pdf=await receiptPDF(order)
    const url=URL.createObjectURL(pdf)
    const link=document.createElement('a')
    link.href=url
    link.download='Recu-FECOFOOT-DEMO-'+order.ref+'.pdf'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
  } catch {
    error.textContent='Impossible de générer le reçu. Veuillez réessayer.'
  } finally {
    button.disabled=false
  }
}
function download(o,number){
  const m=o.fixture, ref=o.ref+'-'+number
  const canvas=document.createElement('canvas')
  canvas.width=960
  canvas.height=1200
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='#f5f9f6'
  ctx.fillRect(0,0,960,1200)
  ctx.fillStyle='#006642'
  ctx.fillRect(0,0,960,150)
  const line=(text,y,size=36,color='#11251c',weight=700)=>{
    ctx.font=weight+' '+size+'px DM, sans-serif'
    ctx.fillStyle=color
    ctx.textAlign='center'
    ctx.fillText(text,480,y,870)
  }
  line('FECOFOOT   /   BILLETTERIE',94,49,'white',900)
  line('DÉMONSTRATION · ENTRÉE NON VALABLE',223,35,'#b42811',900)
  line(m.competition,310,31,'#006642')
  line(m.home+'   VS   '+m.away,398,56)
  line(longDate(m.date)+' à '+m.time,483)
  line(m.stadium+', '+m.city,550,32,'#4e5954')
  line(categories[o.category]+'   ·   '+price(m.prices[o.category]),637)
  const qr=qrcode(0,'M')
  qr.addData('DEMO-FECOFOOT-'+ref)
  qr.make()
  const n=qr.getModuleCount(), unit=Math.floor(320/n)
  ctx.fillStyle='#fff'
  ctx.fillRect(290,688,380,380)
  ctx.fillStyle='#101812'
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) if(qr.isDark(y,x))
    ctx.fillRect(Math.round(480-n*unit/2)+x*unit,Math.round(878-n*unit/2)+y*unit,unit,unit)
  line('Billet '+number+' / '+o.qty+'   ·   '+ref,1130,26)
  const a=document.createElement('a')
  a.href=canvas.toDataURL()
  a.download='Billet-DEMO-'+ref+'.png'
  a.click()
}
function browse(){
  modal.close()
  if(!$('#league-page').hidden){location.hash='#matchs';return}
  $(weekly?'#accueil':'#matchs').scrollIntoView()
}
const dropdowns=[...document.querySelectorAll('.nav-group>button')]
function showDropdown(active){
  for(const toggle of dropdowns){
    const open=toggle===active
    toggle.nextElementSibling.hidden=!open
    toggle.setAttribute('aria-expanded',String(open))
  }
}
function menu(open){
  if(!open)showDropdown()
  $('#navigation').classList.toggle('open',open)
  $('.hamburger').setAttribute('aria-expanded',open)
  $('.hamburger').innerHTML=icon(open?'X':'Menu')
}
$('#navigation').addEventListener('keydown',event=>{
  if(event.key==='Escape'){
    const active=dropdowns.find(toggle=>!toggle.nextElementSibling.hidden)
    if(active){
      showDropdown()
      active.focus()
    }else if($('#navigation').classList.contains('open')){
      menu(false)
      $('.hamburger').focus()
    }
  }else if(event.key==='ArrowDown'&&dropdowns.includes(event.target)){
    event.preventDefault()
    showDropdown(event.target)
    event.target.nextElementSibling.querySelector('a').focus()
  }
})
document.addEventListener('focusin',event=>{
  if(!event.target.closest('.nav-group'))showDropdown()
})
const actions={
  zoom:()=>setZoom(!$('#matchs').classList.contains('expanded')),
  close:()=>modal.close(),menu:()=>menu(!$('#navigation').classList.contains('open')),
  reset:()=>{league=venue='';day=-1;calendar()},
  clear:()=>{$('#league').value=$('#venue').value=''},
  venues:openVenues,filter:openFilters,search,help,tickets,browse,checkout,edit:selectSeats,pay
}
document.addEventListener('click',e=>{
  if(busy)return
  const button=e.target.closest('button')
  if(dropdowns.includes(button)){
    showDropdown(button.nextElementSibling.hidden?button:null)
    return
  }
  showDropdown()
  if($('#navigation').classList.contains('open') && !e.target.closest('.hamburger'))menu(false)
  if(e.target===modal){
    const rect=modal.getBoundingClientRect()
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)modal.close()
  }
  if(!button){e.target.closest('.match-band')?.querySelector('.ground').click();return}
  const d=button.dataset
  if(d.action)actions[d.action]()
  if(d.sport||d.tab){sports(button);if(modal.querySelector('.match-ranks'))syncRanking()}
  if('day' in d){day=Number(d.day);calendar();$(`[data-day="${day}"]`).focus({preventScroll:true})}
  if(d.week){week+=Number(d.week);day=-1;calendar(Number(d.week))}
  if(d.remove){
    if(d.remove==='week'){week=0;day=-1}
    if(d.remove==='league')league=''
    if(d.remove==='venue')venue=''
    calendar()
  }
  if('venue' in d){venue=d.venue;league='';week=0;day=-1;calendar();browse()}
  if(d.details)matchDetails(findMatch(d.details))
  if(d.scroll){
    const frame=$('#week-frame')
    frame.scrollBy({left:Number(d.scroll)*frame.querySelector('td').getBoundingClientRect().width*2,behavior:scrollBehavior()})
  }
  if(d.buy){
    const fixture=findMatch(d.buy)
    if(fixture.kickoff<=Date.now()){calendar();sports({dataset:{sport:'match/'+fixture.id}});return}
    draft={fixture,qty:1,category:0,buyer:'',phone:'',includeContact:false}
    selectSeats()
  }
  if(d.qty){draft.qty+=Number(d.qty);updateTotal()}
  if(d.receipt)downloadReceipt(button,orders.find(o=>o.ref===d.receipt))
  if(d.download)download(orders.find(o=>o.ref===d.download),Number(d.number))
})
modal.addEventListener('cancel',e=>{if(busy)e.preventDefault()})
modal.addEventListener('change',e=>{
  if(e.target.name==='tribune'){draft.category=Number(e.target.value);updateTotal()}

})
async function syncRanking(){
  const panel=$('#league-page')
  if(document.hidden||(!panel.querySelector('.ranking-source,.preview')&&!modal.querySelector('.match-ranks')))return
  const previous=standings
  const fresh=await refreshRanking()
  const changed=fresh&&JSON.stringify(previous)!==JSON.stringify(standings)
  updateRanking(panel,{brand,icon},changed)
  if(changed)document.dispatchEvent(new Event('ranking-changed'))
}
function route(){
  if($('#reel').open)$('#reel').close()
  if(modal.open&&!busy)modal.close()
  const [page,section]=location.hash.slice(1).split('/')
  const routeKey=leaguePages.has(page+'/'+section)?page+'/'+section:page
  const title=leaguePages.get(routeKey)
  const panel=$('#league-page')
  panel.hidden=!title
  document.body.classList.toggle('league-open',!!title)
  weekly=location.hash==='#calendrier'
  document.body.classList.toggle('weekly',weekly)
  document.title=title?title+' — FECOFOOT':weekly?'Calendrier de la semaine — FECOFOOT':'FECOFOOT — Billetterie des matchs'
  menu(false)
  const current=title?'#'+routeKey:weekly?'#calendrier':'#accueil'
  for(const link of document.querySelectorAll('#navigation a, .tools a')){
    const active=link.hash===current
    link.classList.toggle('current',active&&!link.closest('.nav-links'))
    if(active)link.setAttribute('aria-current','page')
    else link.removeAttribute('aria-current')
  }
  for(const toggle of dropdowns){
    toggle.classList.toggle('current',!!toggle.nextElementSibling.querySelector('[aria-current]'))
  }
  if(weekly||title)homeReel([])
  if(title){
    setZoom(false)
    renderPage(panel,{page,section,title,brand,icon,normalize,shortDate})
    refreshResults(brand)
    syncRanking()
    window.scrollTo(0,0)
    return
  }
  panel.replaceChildren()
  $('.calendar-head h2').textContent=weekly?'Calendrier de la semaine':'Matchs de la semaine'
  $('#rangeLink').href=weekly?'#matchs':'#calendrier'
  $('#rangeLink').title=weekly?'Voir les fiches des matchs':'Voir le calendrier de la semaine'
  $('#rangeLink use').setAttribute('href','icons.svg#'+(weekly?'LayoutGrid':'CalendarDays'))
  if(weekly)day=-1
  setZoom(false)
  calendar()
  if(location.hash==='#matchs')$('#matchs').scrollIntoView()
  else window.scrollTo(0,0)
}
$('#city').innerHTML='<option value="">Toutes les villes</option>'+venues.map(([,city],i)=>`<option value="${i}">${city}</option>`).join('')
$('#city').onchange=e=>{venue=e.target.value;calendar()}
window.addEventListener('hashchange',route)
window.addEventListener('resize',updateScroll)
// Date civile à Brazzaville. Recalculer après la mise en veille du navigateur.
let refreshTimer,refreshAt=0
function syncClock(){
  const now=Date.now()
  const date=today(now)
  const current=monday(date)
  if(now<refreshAt&&current===firstWeek)return
  if(firstWeek!==current){
    firstWeek=current
    week=0
    day=-1
  }
  const midnight=date+dayMs-watOffset
  const changes=schedule(current).flatMap(m=>[m.kickoff,m.kickoff+matchDuration])
  const initialized=refreshAt>0
  refreshAt=Math.min(midnight,...changes.filter(t=>t>now))
  clearTimeout(refreshTimer)
  refreshTimer=setTimeout(syncClock,refreshAt-now+30)
  if(initialized&&$('#league-page').hidden)calendar()
}
window.addEventListener('pageshow',syncClock)
setInterval(syncRanking,60000)
document.addEventListener('visibilitychange',syncRanking)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncClock()})
async function syncMatches(){
  if(document.hidden)return
  await refreshFixtures()
  refreshResults(brand)
  document.dispatchEvent(new Event('fixtures-updated'))
}
let scoreMinute=Math.floor(Date.now()/60000)
function updateScores(){
  if(document.hidden)return
  const current=Date.now()
  for(const el of document.querySelectorAll('[data-clock]')){
    const m=findMatch(el.dataset.clock)
    if(!m)continue
    const label=matchClock(m,current).label
    if(el.textContent!==label)el.textContent=label
  }
  const minute=Math.floor(current/60000)
  if(minute===scoreMinute)return
  scoreMinute=minute
  document.dispatchEvent(new Event('demo-minute'))
  for(const el of document.querySelectorAll('[data-score]')){
    const m=findMatch(el.dataset.score)
    if(!m)continue
    const value=score(m)
    if(el.textContent!==value)el.textContent=value
  }
}
setInterval(updateScores,1000)
setInterval(syncMatches,60000)
document.addEventListener('visibilitychange',syncMatches)
route()
syncClock()
syncMatches()
