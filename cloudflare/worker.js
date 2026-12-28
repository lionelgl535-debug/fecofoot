export default {
  async fetch(request) {
    const url = new URL(request.url)
    if (url.hostname !== 'fecofoot.yano.app') return new Response('Introuvable', {status:404})
    if (url.protocol !== 'https:') {
      url.protocol='https:'
      return Response.redirect(url.toString(),308)
    }
    if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405})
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
