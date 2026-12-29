import test from 'node:test'
import assert from 'node:assert/strict'
import {parseTable,synchronize,key} from './cloudflare/ranking.js'
import worker from './cloudflare/worker.js'
import initial from './public/initial-ranking.js'
import {applyRanking,standings,checkedAt} from './public/live.js'

const fields=['rank','name','p','w','d','l','gd','pts']
function table(rows){
  return '<table class="sp-league-table sp-league-table-11624"><tbody>'+rows.map((r,i)=>{
    const data=[i+1,'<span><img src="test.png"></span>'+r.name,r.played,r.wins,r.draws,r.losses,r.diff,r.points]
    return '<tr>'+data.map((v,j)=>`<td class="data-${fields[j]} other" data-label="test">${v}</td>`).join('')+'</tr>'
  }).join('')+'</tbody></table>'
}

test('Ligue 1 · clubs et ordre officiel, y compris en cours de journée',()=>{
  const html=table(initial.rows).replace('AS Otohô','As Otôho').replace('JS Talangaï','Jst').replace('Diables Noirs','DNS')
  assert.deepEqual(parseTable(html),initial.rows)
  assert.equal(standings.length,18)
  assert.equal(standings[0].played,5)
  assert.equal(standings[0].games.length,5)
  assert.equal(standings[7].played,4)
  assert.ok(standings.every(t=>t.form&&t.scored-t.conceded===t.diff&&t.points===3*t.wins+t.draws))
  assert.equal(standings[2].name,'Diables Noirs')
})

test('Ligue 1 · rejet des données partielles, anciennes ou incohérentes',()=>{
  const html=table(initial.rows)
  for(const bad of ['',table(initial.rows.slice(0,17)),html.replace('KFA','RCB'),html.replace('KFA','inconnu'),
    html.replace('>11<','>NaN<'),html.replace('>5<','>6<'),html.replace('>-6<','>-2<')]){
    assert.throws(()=>parseTable(bad))
  }
  assert.throws(()=>parseTable(html,{rows:[{played:100}]}))
})

test('Ligue 1 · le stockage ne change qu’après une vérification réussie',async t=>{
  const store={get:async()=>initial,put:t.mock.fn()}
  const mock=t.mock.method(globalThis,'fetch',async()=>new Response('indisponible',{status:503}))
  await assert.rejects(synchronize(store))
  mock.mock.mockImplementation(async()=>new Response(table(initial.rows.slice(0,15))))
  await assert.rejects(synchronize(store))
  assert.equal(store.put.mock.callCount(),0)
  mock.mock.mockImplementation(async()=>new Response(table(initial.rows)))
  await worker.scheduled({},{LIGUE1:store})
  const [id,json]=store.put.mock.calls[0].arguments
  assert.equal(id,key)
  assert.deepEqual(JSON.parse(json).rows,initial.rows)
  const endpoint='https://fecofoot.yano.app/api/classement'
  const res=await worker.fetch(new Request(endpoint),{LIGUE1:{get:async()=>json}})
  assert.equal(await res.text(),json)
  assert.equal((await worker.fetch(new Request(endpoint,{method:'POST'}))).status,405)
  assert.equal((await worker.fetch(new Request('https://yano.app/api/classement'))).status,404)
})

test('Ligue 1 · la page conserve le dernier tableau valide et le lien avec les fiches',()=>{
  const date=checkedAt
  const next=structuredClone(initial)
  next.checkedAt=new Date(date+300000).toISOString()
  next.rows.splice(0,2,next.rows[1],next.rows[0])
  assert.equal(applyRanking(next),true)
  assert.equal(standings[0].name,'JS Talangaï')
  assert.equal(standings[0].points,11)
  assert.ok(standings[0].games.every(g=>g.home==='JS Talangaï'||g.away==='JS Talangaï'))
  assert.equal(applyRanking(initial),false)
  assert.equal(applyRanking({checkedAt:new Date(date+600000).toISOString(),rows:[]}),false)
  assert.equal(checkedAt,date+300000)
})

test('Ligue 1 · le relais garde la date du contrôle GitHub quand la fédération renvoie une erreur 520',async t=>{
  const store={get:async()=>initial,put:t.mock.fn()}
  const copy=structuredClone(initial)
  copy.checkedAt=new Date(Date.parse(initial.checkedAt)+600000).toISOString()
  t.mock.method(globalThis,'fetch',async url=>url.startsWith('https://fecofoot.cg/')?
    new Response('',{status:520}):Response.json(copy))
  assert.deepEqual(await synchronize(store),copy)
  assert.equal(store.put.mock.callCount(),1)
  copy.rows.pop()
  await assert.rejects(synchronize(store))
  assert.equal(store.put.mock.callCount(),1)
})
