import test from 'node:test'
import assert from 'node:assert/strict'
import {matchdays} from './public/league.js'
import {during,officialGames,officialScore,phase,gameId,parseFixture} from './public/official.js'
import {matchClock,matchAt,matchStats} from './public/stats.js'
import {schedule} from './public/catalog.js'

test('Les fiches officielles reproduisent les scores archivés et distinguent un résultat manquant',()=>{
  for(const g of matchdays.flatMap(d=>d.games)){
    const m=officialGames.get(gameId(g))
    assert.equal(m.home,g.home)
    assert.equal(m.away,g.away)
    assert.equal(officialScore(m),g.x+' – '+g.y)
    assert.ok(m.sides.every(side=>!side.players.length))
  }
  const pending=officialGames.get('leopards-vs-cheminots-2')
  assert.equal(officialScore(pending),'')
  assert.ok(during(pending,pending.kickoff))
  assert.equal(phase(pending,pending.kickoff+110*60000),'Score en attente')
})
test('Flux SportsPress · score nul, stats manquantes et joueur renseigné',()=>{
  const raw={teams:[7800,7802],slug:'test',date_gmt:'2026-12-30T15:00:00',main_results:['0','0'],performance:{7800:{123:{goals:'0',assists:'',yellowcards:'1',position:[35]}}}}
  const m=parseFixture(raw)
  assert.equal(officialScore(m),'0 – 0')
  assert.deepEqual(m.sides[0].players[0].fields,[['Buts',0],['Cartons jaunes',1]])
  assert.equal(m.sides[0].players[0].line,3)
  assert.equal(m.time,'16:00')
  assert.equal(parseFixture({...raw,slug:'<html>'}),undefined)
})
test('Démo · déroulement, mi-temps, score et stats individuelles concordent sans révéler les buts à venir',()=>{
  for(const m of schedule(Date.UTC(2026,11,28))){
    const at=n=>m.kickoff+n*60000
    assert.equal(matchClock(m,at(0)).label,'00:00')
    assert.equal(matchClock(m,at(45)).label,'Mi-temps')
    assert.equal(matchClock(m,at(60)).label,'45:00')
    assert.deepEqual(matchAt(m,at(53)),matchAt(m,at(45)))
    for(const minute of [0,15,32,46,67,78,104,105]){
      const sides=matchAt(m,at(minute))
      assert.equal(sides[0].possession+sides[1].possession,100)
      for(const team of sides){
        assert.equal(team.goals,team.players.reduce((n,p)=>n+p.goals,0))
        assert.equal(team.goals,team.players.reduce((n,p)=>n+p.assists,0))
        assert.ok(team.events.every(e=>e.minute<=matchClock(m,at(minute)).minute))
        assert.ok(team.players.every(p=>p.shots>=p.onTarget&&p.onTarget>=p.goals))
      }
    }
    assert.deepEqual(matchAt(m,at(105)),matchStats(m))
  }
})
