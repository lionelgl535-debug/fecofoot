import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { today, monday, weekMs, schedule, findMatch } from './public/catalog.js'

import { breakdown, mobileNumber } from './public/payment.js'

test('Frais par commande de démonstration',()=>{
  assert.deepEqual(breakdown(2500),{subtotal:2500,fees:138,total:2638})
  assert.equal(breakdown(10000).fees,400)
  assert.equal(breakdown(10001).fees,450)
})

test('Numéros locaux et internationaux de démonstration',()=>{
  for(const prefix of ['06','04','05']){
    for(const country of ['','+242 ','00242','242']){
      const {network,formatted}=mobileNumber(country+prefix+' 000 00 00')
      assert.equal(network,prefix==='06'?0:1)
      assert.equal(formatted,'+242 '+prefix+' 000 00 00')
    }
  }
  for(const invalid of ['06','05 123','+242 07 000 00 00','04 000 00 000','06abc0000000',42]){
    assert.equal(mobileNumber(invalid).formatted,'')
  }
})

const upcoming = schedule(monday(today()) + weekMs)[0]

test('Calendrier à cheval sur deux années et heure du Congo', () => {
  const matches = schedule(monday(Date.UTC(2027,0,1)))
  assert.equal(matches[0].id, '2026-12-30-0')
  assert.equal(matches[4].id, '2027-01-02-4')
  assert.equal(matches[4].kickoff,Date.UTC(2027,0,2,16))
  for (const match of matches) assert.deepEqual(findMatch(match.id), match)
  assert.equal(findMatch('2027-01-01-4'),undefined)
})

test('Commandes de démonstration', async t => {
  const server = spawn(process.execPath,['server.js'],{
    env:{...process.env,PORT:'0',HOST:'127.0.0.1',TICKET_DB:':memory:'},
    stdio:['ignore','pipe','inherit']
  })
  t.after(()=>server.kill())
  const [message] = await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Serveur arrêté')})])
  const url='http://127.0.0.1:'+message.toString().trim().split(':').pop()+'/api/orders'
  const start = await fetch(url)
  const cookie=start.headers.get('set-cookie').split(';')[0]
  const post = body => fetch(url,{method:'POST',headers:{cookie,'content-type':'application/json'},body:JSON.stringify(body)})
  const get = async()=> (await fetch(url,{headers:{cookie}})).json()
  const order={match:upcoming.id,category:1,qty:2,payment:0,phone:'060000000',buyer:'  Test  ',request:randomUUID(),total:1}
  await t.test('Rejet des données invalides et des matchs passés', async()=>{
    for (const patch of [{qty:0},{qty:7},{qty:1.5},{payment:3},{category:-1},{payment:1},{phone:''},{phone:'030000000'},{buyer:'X'.repeat(65)},{includeContact:1}])
      assert.equal((await post({...order,...patch})).status,400)
    const previous=schedule(monday(today())-weekMs)[0]
    assert.equal((await post({...order,match:previous.id})).status,409)
    assert.deepEqual(await get(),[])
  })
  await t.test('Total recalculé et absence de doublons après nouvelle tentative', async()=>{
    const a=await post(order)
    const b=await post(order)
    assert.equal(a.status,201)
    assert.equal(b.status,200)
    assert.deepEqual(await a.json(),await b.json())
    const list=await get()
    assert.equal(list.length,1)
    assert.equal(list[0].total,breakdown(upcoming.prices[1]*2).total)
    assert.equal(list[0].receipt.subtotal,upcoming.prices[1]*2)
    assert.equal(list[0].receipt.fees,190)
    assert.equal(list[0].receipt.includeContact,false)
    assert.equal(list[0].receipt.buyer,'Test')
    assert.equal(list[0].receipt.phone,'+242 06 000 00 00')
    assert.deepEqual(list[0].fixture,upcoming)
  })
  await t.test('Commandes privées par navigateur',async()=>{
    assert.deepEqual(await (await fetch(url)).json(),[])
  })
  await t.test('Capacité respectée en cas de commandes simultanées',async()=>{
    const results=await Promise.all(Array.from({length:17},()=>post({...order,qty:6,category:2,request:randomUUID()})))
    assert.equal(results.filter(r=>r.status===201).length,16)
    assert.equal(results.filter(r=>r.status===409).length,1)
    assert.equal((await post({...order,qty:4,category:2,request:randomUUID()})).status,201)
  })
})

import {clubs,matchStats,squad,staff,summary,finished} from './public/stats.js'
import {fourthRound,selection} from './public/archives.js'

test('Portraits et effectifs distincts du calendrier',()=>{
  const players=clubs.flatMap(squad)
  assert.equal(new Set(players.map(p=>p.id)).size,154)
  assert.equal(new Set(players.map(p=>p.name)).size,154)
  assert.equal(new Set(clubs.flatMap(staff).map(p=>p.id)).size,28)
  assert.equal(fourthRound.length,9)
  assert.equal(selection.length,23)
  assert.equal(selection.filter(row=>row[3]).length,20)
})

test('Les bilans individuels et collectifs reflètent les scores simulés',()=>{
  assert.equal(finished(upcoming,upcoming.kickoff),false)
  assert.equal(finished(upcoming,upcoming.kickoff+105*60000),true)
  for(const club of clubs){
    const data=summary(club)
    assert.equal(data.games.length,data.wins+data.draws+data.losses)
    assert.equal(data.goals,data.players.reduce((s,p)=>s+p.goals,0))
    for(const m of data.games){
      const sides=matchStats(m)
      assert.equal(sides[0].possession+sides[1].possession,100)
      for(const side of sides){
        assert.equal(side.players.length,11)
        assert.equal(side.goals,side.events.length)
        assert.ok(side.goals<=side.onTarget && side.onTarget<=side.shots)
      }
    }
  }
})

import {matchdays,archivedStandings} from './public/league.js'
const standings=archivedStandings(matchdays.filter(day=>day.number<=4))
import {leagueGames,leaders,recentGames} from './public/stats.js'

test('Archives de Ligue 1 · journées et dates décroissantes jusqu’à J1',()=>{
  const games=matchdays.flatMap(day=>day.games)
  assert.deepEqual(matchdays.map(d=>d.number),[5,4,3,2,1])
  assert.equal(new Set(games.map(g=>g.url)).size,44)
  assert.ok(games.every((game,i)=>!i||games[i-1].date>=game.date))
  for(const day of matchdays){
    if(day.number===5){
      assert.equal(day.games.length,8)
      assert.equal(new Set(day.games.flatMap(g=>[g.home,g.away])).size,16)
      continue
    }
    assert.equal(day.games.length,9)
    assert.deepEqual(day.games.flatMap(g=>[g.home,g.away]).sort(),standings.map(t=>t.name).sort())
  }
})

test('Classement de la FECOFOOT après la quatrième journée',()=>{
  assert.deepEqual(standings.map(t=>[t.name,t.points,t.diff]),[
    ['AS Otohô',8,4],['JS Talangaï',8,2],['FC Nathalys',8,2],['Diables Noirs',7,2],
    ['AC Léopards',7,0],['AS Cheminots',6,1],['KFA',6,1],['Real Kondzo',6,0],
    ['AS Vegas',5,0],['CARA Brazzaville',5,0],['Étoile du Congo',5,0],['AS Juk',5,0],
    ['Inter Club',4,0],['Red Stars',4,0],['V. Club',4,-2],['ASP',3,-2],['AS BNG',2,-4],['RCB',2,-4]
  ])
  for(const team of standings){
    assert.equal(team.wins+team.draws+team.losses,4)
    assert.equal(team.points,3*team.wins+team.draws)
    assert.equal(team.scored-team.conceded,team.diff)
  }
})

test('Buteurs et passeurs de démonstration · seuls les matchs terminés de Ligue 1 comptent',()=>{
  const matches=recentGames().filter(m=>m.competition==='Ligue 1 Agrima')
  assert.deepEqual(leagueGames(),matches)
  for(const stat of ['goals','assists']){
    const ranking=leaders(stat)
    const total=matches.flatMap(matchStats).flatMap(s=>s.players).reduce((a,p)=>a+p[stat],0)
    assert.equal(ranking.reduce((a,p)=>a+p[stat],0),total)
    for(const [i,p] of ranking.entries()){
      assert.ok(!i||p[stat]<=ranking[i-1][stat])
      assert.equal(p.rank,1+ranking.filter(other=>other[stat]>p[stat]).length)
      assert.equal(p[stat],summary(p.team,matches).players[p.index][stat])
    }
  }
})

import {highlights} from './public/catalog.js'

test('Accueil · passage au Nouvel An et retrait des matchs au coup d’envoi',()=>{
  const start=Date.UTC(2026,11,28)
  const games=schedule(start)
  assert.deepEqual(highlights(start,games,-1,start).matches,games)
  const now=games[0].kickoff
  assert.deepEqual(highlights(start,games,-1,now).matches,games.slice(1))
  assert.equal(highlights(start,games,-1,games[1].kickoff).matches[0].id,'2027-01-01-2')
  const next=highlights(start,games,-1,games.at(-1).kickoff)
  assert.equal(next.start,Date.UTC(2027,0,4))
  assert.deepEqual(next.matches,schedule(next.start))
  assert.equal(today(Date.parse('2027-01-03T22:59:59Z')),Date.UTC(2027,0,3))
  assert.equal(monday(today(Date.parse('2027-01-03T23:00:00Z'))),next.start)
})

test('Accueil · respect des filtres de jour, de lieu et de semaine',()=>{
  const start=Date.UTC(2026,11,28)
  const games=schedule(start)
  const now=games[1].kickoff
  const atStadium=games.filter(m=>m.venue===0)
  assert.deepEqual(highlights(start,atStadium,-1,now).matches,atStadium.slice(1))
  assert.deepEqual(highlights(start,[games[0]],2,now).matches,[games[0]])
  assert.deepEqual(highlights(start,[],0,now).matches,[])
  assert.deepEqual(highlights(start,games,-1,start+weekMs).matches,games)
})
