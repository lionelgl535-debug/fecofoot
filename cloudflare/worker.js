import {key,synchronize} from './ranking.js'

export default {
  async scheduled(controller,env) {
    const snapshot=await synchronize(env.LIGUE1)
    console.log({event:'classement',clubs:snapshot.rows.length,checkedAt:snapshot.checkedAt})
  },
  async fetch(request,env) {
    const url = new URL(request.url)
    if (url.hostname !== 'fecofoot.yano.app') return new Response('Introuvable', {status:404})
    if (url.protocol !== 'https:') {
      url.protocol='https:'
      return Response.redirect(url.toString(),308)
    }
    if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405})
    if(url.pathname==='/api/classement'){
      const saved=await env.LIGUE1.get(key)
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
