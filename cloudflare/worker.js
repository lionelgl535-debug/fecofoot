import {key,synchronize} from './ranking.js'

async function collect(store){
  try{
    return await synchronize(store)
  }catch(error){
    const failure={at:new Date().toISOString(),reason:error.message}
    await store.put(key+'-last-error',JSON.stringify(failure),{expirationTtl:86400})
    throw error
  }
}

// Si le déclencheur tarde, une consultation peut relancer la collecte.
// Une seule tentative par centre de données sur une fenêtre de cinq minutes.
async function catchUp(store){
  const marker='https://fecofoot.yano.app/api/classement/sync-check'
  const cache=caches.default
  if(await cache.match(marker))return
  await cache.put(marker,new Response('1',{headers:{'Cache-Control':'public, max-age=300'}}))
  try{
    const snapshot=await collect(store)
    console.log({event:'classement-rattrapage',checkedAt:snapshot.checkedAt})
  }catch(error){
    console.error({event:'classement-erreur',message:error.message})
  }
}

export default {
  async scheduled(controller,env) {
    const snapshot=await collect(env.LIGUE1)
    console.log({event:'classement',clubs:snapshot.rows.length,checkedAt:snapshot.checkedAt})
  },
  async fetch(request,env,ctx) {
    const url = new URL(request.url)
    if (url.hostname !== 'fecofoot.yano.app') return new Response('Introuvable', {status:404})
    if (url.protocol !== 'https:') {
      url.protocol='https:'
      return Response.redirect(url.toString(),308)
    }
    if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405})
    if(url.pathname==='/api/classement'){
      const saved=await env.LIGUE1.get(key)
      if(!saved||Date.now()-Date.parse(JSON.parse(saved).checkedAt)>6*60000){
        ctx.waitUntil(catchUp(env.LIGUE1))
      }
      if(!saved)return new Response(null,{status:503,headers:{'Retry-After':'60'}})
      return new Response(request.method==='HEAD'?null:saved,{headers:{
        'Content-Type':'application/json; charset=utf-8',
        'Cache-Control':'public, max-age=60',
        'Access-Control-Allow-Origin':'https://lionelgl535-debug.github.io',
        'X-Content-Type-Options':'nosniff'
      }})
    }
    const source=new URL('https://lionelgl535-debug.github.io/fecofoot/')
    source.pathname='/fecofoot'+url.pathname
    source.search=url.search
    const response=await fetch(source,{method:request.method,redirect:'manual'})
    if(response.status>=300 && response.status<400) return new Response('Mise en ligne en cours',{status:503,headers:{'Retry-After':'30'}})
    const headers=new Headers(response.headers)
    headers.delete('set-cookie')
    return new Response(response.body,{status:response.status,headers})
  }
}
