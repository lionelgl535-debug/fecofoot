// Saison 2026-2027. Feuilles de match de la FECOFOOT.
// https://fecofoot.cg/linafoot-saison-2023-2024/ (J1 à J3) et accueil (J4 et J5).
import {fourthRound} from './archives.js'

const rounds=[
  [11,[
    [21,'JS Talangaï','Inter Club',1,1,'jst-vs-inter-2'],
    [21,'AS Cheminots','KFA',1,0,'cheminots-vs-kfa'],
    [21,'AC Léopards','ASP',0,2,'leopards-vs-asp'],
    [21,'CARA Brazzaville','AS BNG',1,1,'cara-vs-bng'],
    [21,'V. Club','FC Nathalys',1,1,'v-club-vs-nathalys-2'],
    [22,'AS Otohô','Real Kondzo',2,0,'as-otoho-vs-kondzo-2'],
    [22,'AS Juk','AS Vegas',0,0,'juk-vs-as-vegas-3'],
    [25,'RCB','Étoile du Congo',0,1,'rcb-vs-etoile'],
    [25,'Red Stars','Diables Noirs',0,0,'red-stars-vs-dns']
  ]],
  [11,[
    [27,'AS BNG','Real Kondzo',1,3,'bng-vs-kondzo-2'],
    [27,'AS Vegas','JS Talangaï',0,1,'as-vegas-vs-jst-2'],
    [28,'KFA','AC Léopards',0,1,'11650'],
    [28,'Diables Noirs','AS Juk',1,0,'dns-vs-juk-2'],
    [28,'Étoile du Congo','CARA Brazzaville',0,0,'etoile-vs-cara-2'],
    [28,'FC Nathalys','ASP',1,0,'nathalys-vs-asp'],
    [29,'Red Stars','RCB',4,1,'red-stars-vs-rcb'],
    [29,'V. Club','AS Cheminots',1,0,'v-club-vs-cheminots-2'],
    [29,'Inter Club','AS Otohô',1,1,'inter-vs-as-otoho-2']
  ]],
  [12,[
    [1,'Real Kondzo','Étoile du Congo',2,1,'kondzo-vs-etoile-2'],
    [1,'JS Talangaï','Diables Noirs',1,0,'jst-vs-dns-2'],
    [5,'Inter Club','AS Vegas',2,2,'inter-vs-as-vegas-2'],
    [5,'AC Léopards','FC Nathalys',0,0,'leopards-vs-nathalys-2'],
    [5,'AS Juk','RCB',1,1,'juk-vs-rcb'],
    [6,'CARA Brazzaville','Red Stars',2,0,'cara-vs-red-stars'],
    [6,'KFA','V. Club',2,0,'kfa-vs-v-club'],
    [6,'ASP','AS Cheminots',1,3,'asp-vs-cheminots'],
    [6,'AS Otohô','AS BNG',3,1,'as-otoho-vs-bng-2']
  ]],
  [12,fourthRound],
  [12,[
    [17,'V. Club','ASP',2,2,'v-club-vs-asp'],
    [17,'FC Nathalys','KFA',1,2,'nathalys-vs-kfa'],
    [18,'AS Otohô','Étoile du Congo',2,1,'as-otoho-vs-etoile-2'],
    [18,'Real Kondzo','AS Juk',2,1,'kondzo-vs-juk-2'],
    [19,'AS Vegas','Diables Noirs',0,1,'as-vegas-vs-dns'],
    [19,'AS BNG','Red Stars',1,0,'bng-vs-red-stars'],
    [20,'JS Talangaï','CARA Brazzaville',3,1,'jst-vs-cara-2'],
    [20,'Inter Club','RCB',3,1,'inter-vs-red-stars']
  ]]
]
export const matchdays=rounds.map(([month,rows],i)=>({
  number:i+1,
  games:rows.map(([day,home,away,x,y,slug])=>({
    date:Date.UTC(2026,month-1,day),home,away,x,y,url:'https://fecofoot.cg/event/'+slug+'/'
  })).sort((a,b)=>b.date-a.date)
})).reverse()

// L’ordre des ex æquo suit https://fecofoot.cg/championnat-national-l1/
const order=['AS Otohô','JS Talangaï','FC Nathalys','Diables Noirs','AC Léopards',
  'AS Cheminots','KFA','Real Kondzo','AS Vegas','CARA Brazzaville','Étoile du Congo',
  'AS Juk','Inter Club','Red Stars','V. Club','ASP','AS BNG','RCB']
export function archivedStandings(days){
  return order.map(name=>{
    const games=days.flatMap(d=>d.games).filter(g=>g.home===name||g.away===name)
    let scored=0,conceded=0
    const form=games.map(g=>{
      const [a,b]=g.home===name?[g.x,g.y]:[g.y,g.x]
      scored+=a
      conceded+=b
      return a>b?'V':a===b?'N':'D'
    })
    const wins=form.filter(r=>r==='V').length
    const draws=form.filter(r=>r==='N').length
    return {name,games,form,wins,draws,losses:games.length-wins-draws,scored,conceded,
      diff:scored-conceded,points:wins*3+draws}
  }).sort((a,b)=>b.points-a.points||b.diff-a.diff)
}
