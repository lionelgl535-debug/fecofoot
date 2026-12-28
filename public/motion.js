import {clubs,finished,matchStats} from './stats.js'
import {longDate,price} from './catalog.js'

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export const scrollBehavior=()=>reduced.matches?'instant':'smooth'

export function animateCalendar(container, direction=0){
  if(reduced.matches)return
  const enter=(selector,from,delay,stagger,duration)=>{
    container.querySelectorAll(selector).forEach((node,i)=>{
      if(!node.getClientRects().length)return
      node.animate([from,{opacity:1,transform:'none'}],{
        delay:delay+i*stagger,duration,fill:'backwards',easing:'cubic-bezier(.17,.78,.2,1)'
      })
    })
  }
  const shift=direction ? `translateX(${Math.sign(direction)*28}px)` : 'translateY(10px)'
  enter('thead th>span, .day, .empty',{opacity:.25,transform:shift},0,12,290)
  enter('.lineup, .ground',{opacity:.15,transform:direction?shift:'translateX(-20px)'},40,18,350)
  enter('.slot',{opacity:0,transform:'scale(.86) translateY(10px)'},95,47,370)
  enter('.rates>*',{opacity:.2,transform:'translateY(12px)'},180,35,360)
  enter('.card',{opacity:.1,transform:shift},0,36,340)
}

// The same match graphic appears in the weekly film and individual match sheets.
export function matchup(match,brand,center='VS',interactive=false){
  const side=name=>{
    const tag=interactive?'button':'div'
    return `<${tag} class="rival" ${interactive?'data-sport="team/'+clubs.indexOf(name)+'"':''}><span class="crest">${brand(name)}</span><strong>${name}</strong></${tag}>`
  }
  return `<div class="broadcast">
    <div class="competition">${match.competition}</div>
    <div class="teams-on-air">${side(match.home)}<span class="versus">${center}</span>${side(match.away)}</div>
  </div>`
}

export function createReel({dialog,hero,icon,brand}){
  const root=hero||dialog
  const el=selector=>root.querySelector(selector)
  if(hero){
    hero.append(document.querySelector('#reel .screen').cloneNode(true))
    el('[data-reel="close"]').remove()
    el('.segments').removeAttribute('aria-hidden')
    el('.segments').setAttribute('role','group')
    el('.segments').setAttribute('aria-label','Choisir un match')
  }
  const stage=el('.stage')
  const toggle=el('[data-reel="toggle"]')
  const buy=el('.reel-buy')
  let matches=[],index=0,timeline,paused=false,ended=false

  let overBuy=false,offscreen=false
  const suspended=()=>document.hidden||overBuy||offscreen||!!(hero&&document.querySelector('dialog[open]'))
  function syncPlayback(){
    const hold=paused||ended||suspended()
    root.classList.toggle('paused',hold)
    if(!timeline||ended)return
    if(hold)timeline.pause()
    else timeline.play()
  }
  function controls(){
    const label=ended?'Revoir la bande-annonce':paused?'Lecture':'Pause'
    toggle.setAttribute('aria-label',label)
    toggle.title=label
    toggle.innerHTML=icon(ended?'RotateCcw':paused?'Play':'Pause')
    syncPlayback()
    el('.counter').textContent=String(index+1).padStart(2,'0')+' / '+String(matches.length).padStart(2,'0')
  }

  function stop(){
    if(timeline){
      timeline.onfinish=null
      timeline.cancel()
      timeline=null
    }
  }

  function setPaused(value){
    if(!matches.length||ended||!stage.children.length)return
    paused=value
    if(paused){
      stage.querySelector('.ident')?.remove()
      stage.querySelector('.shot').classList.add('still')
    }
    controls()
  }

  function show(at,opening=false){
    stop()
    ended=false
    index=(at+matches.length)%matches.length
    const m=matches[index]
    const closed=m.kickoff<=Date.now()
    const intro=!hero&&opening&&!reduced.matches
    const result=finished(m)?matchStats(m).map(s=>s.goals).join(' – '):''
    stage.innerHTML=`<div class="shot${intro?' with-intro':''}">
      <div class="beams" aria-hidden="true"></div>
      <div class="streamers" aria-hidden="true">${Array.from({length:26},(_,n)=>`<i style="--x:${(n*37)%99}%;--delay:-${(n*17)%61/10}s;--fall:${4+n%5}s"></i>`).join('')}</div>
      ${matchup(m,brand,result||'VS')}
      <div class="air-date">${longDate(m.date)} <b>${m.time.replace(':','h')}</b></div>
      <div class="air-stadium">${icon('MapPin')}<span>${m.stadium.replaceAll('-','‑')}, ${m.city}</span></div>
      <div class="wipe" aria-hidden="true"></div>
      ${intro?`<div class="ident" aria-hidden="true"><img src="images/fecofoot.png" alt=""><strong>Matchs de la semaine</strong><span>${el('.period').textContent}</span></div>`:''}
    </div>`
    if(hero){
      stage.querySelector('.teams-on-air').setAttribute('role','heading')
      stage.querySelector('.teams-on-air').setAttribute('aria-level','1')
      el('.reel-top .inline').innerHTML=icon('Star')+(result?'Résultat':closed?'En cours':'À la une')+' <small>Démo</small>'
    }
    buy.disabled=closed&&!result
    delete buy.dataset.buy
    delete buy.dataset.sport
    if(result)buy.dataset.sport='match/'+m.id
    else buy.dataset.buy=m.id
    buy.innerHTML=result?'Voir les statistiques':closed?'Vente fermée':icon('Ticket')+'Acheter dès '+price(m.prices[0])
    buy.setAttribute('aria-label',result?'Voir les statistiques':closed?'Vente fermée':`Acheter un billet pour ${m.home} contre ${m.away} dès ${price(m.prices[0])}`)
    const segments=el('.segments')
    if(!segments.children.length){
      segments.innerHTML=matches.map((item,i)=>hero?
        `<button data-jump="${i}" aria-label="${item.home} contre ${item.away}"><i></i></button>`:'<span><i></i></span>').join('')
    }
    Array.from(segments.children).forEach((segment,i)=>{
      segment.classList.toggle('seen',i<index)
      if(hero)segment.setAttribute('aria-pressed',String(i===index))
    })
    if(paused)stage.querySelector('.shot').classList.add('still')
    if(hero&&matches.length===1){
      controls()
      return
    }
    timeline=segments.children[index].firstElementChild.animate(
      [{transform:'scaleX(0)'},{transform:'scaleX(1)'}],
      {duration:intro?7600:6000,fill:'forwards'}
    )
    timeline.onfinish=()=>{
      if(hero||index<matches.length-1)show(index+1)
      else{ended=true;controls()}
    }
    controls()
  }

  function action(command){
    if(command==='close')dialog.close()
    if(command==='next')show(index+1)
    if(command==='previous')show(index-1)
    if(command==='toggle'){
      if(ended){paused=false;show(0,true)}
      else setPaused(!paused)
    }
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button')
    if(button===buy&&dialog)dialog.close()
    if(button?.dataset.jump!==undefined)show(Number(button.dataset.jump))
    if(button?.dataset.reel)action(button.dataset.reel)
    if(event.target===dialog){
      const r=dialog.getBoundingClientRect()
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close()
    }
  })
  root.addEventListener('keydown',event=>{
    if(matches.length<2)return
    if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
      event.preventDefault()
      action(event.key==='ArrowLeft'?'previous':'next')
    }
  })
  // Ne jamais changer le match sous le pointeur ou pendant un achat.
  if(hero){
    const holdBuy=()=>{
      overBuy=buy.matches(':hover, :focus-visible')&&!buy.disabled
      syncPlayback()
    }
    for(const type of ['pointerenter','pointerleave','focus','blur'])buy.addEventListener(type,holdBuy)
    new IntersectionObserver(([entry])=>{
      offscreen=!entry.isIntersecting
      syncPlayback()
    }).observe(hero)
    const observer=new MutationObserver(syncPlayback)
    for(const modal of document.querySelectorAll('dialog'))observer.observe(modal,{attributes:true,attributeFilter:['open']})
    document.addEventListener('visibilitychange',syncPlayback)
  }else{
    buy.addEventListener('pointerenter',()=>setPaused(true))
    buy.addEventListener('focus',()=>setPaused(true))
    document.addEventListener('visibilitychange',()=>{if(document.hidden)setPaused(true)})
    dialog.addEventListener('close',()=>{
      stop()
      stage.replaceChildren()
      matches=[]
    })
  }
  reduced.addEventListener('change',()=>{if(reduced.matches)setPaused(true)})
  return (fixtures,period)=>{
    stop()
    matches=fixtures
    el('.segments').replaceChildren()
    if(hero&&!period){
      stage.replaceChildren()
      return
    }
    el('.period').textContent=period
    const single=matches.length<2
    el('[data-reel="previous"]').hidden=el('[data-reel="next"]').hidden=single
    if(hero){
      el('.segments').hidden=el('.counter').hidden=single
      el('.reel-bottom').hidden=!matches.length
      overBuy=false
      if(!matches.length){
        el('.reel-top .inline').innerHTML=icon('Star')+'À la une <small>Démo</small>'
        stage.innerHTML=`<div class="shot no-film"><h1>Aucun match pour cette sélection</h1>
          <button class="btn" data-action="reset">Voir toute la semaine</button></div>`
        return
      }
    }
    if(dialog||reduced.matches)paused=reduced.matches
    show(0,true)
    if(dialog){
      dialog.showModal()
      dialog.scrollTop=0
    }
  }
}
