// SportsPress publie les colonnes du classement même lorsque la pagination est activée.
export const source='https://fecofoot.cg/championnat-national-l1/'
export const backup='https://lionelgl535-debug.github.io/fecofoot/classement.json'
export const key='ligue-1-2026-2027'
const names=[
  ['AS Otohô','AS Otôho'],['JS Talangaï','JST'],['FC Nathalys','Nathalys'],['Diables Noirs','DNS'],
  ['AC Léopards','Léopards'],['AS Cheminots','Cheminots'],['KFA'],['Real Kondzo','Kondzo'],
  ['AS Vegas'],['CARA Brazzaville','CARA'],['Étoile du Congo','Etoile'],['AS Juk','Juk'],
  ['Inter Club','Inter'],['Red Stars'],['V. Club','V Club Mokanda'],['ASP'],['AS BNG','BNG'],['RCB']
]
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[.\s-]/g,'')
const aliases=new Map(names.flatMap(group=>group.map(alias=>[normalize(alias),group[0]])))

export function parseTable(html,previous){
  const table=html.match(/<table\b[^>]*\bsp-league-table-11624\b[^>]*>([\s\S]*?)<\/table>/i)?.[1]
  if(!table)throw Error('Tableau FECOFOOT introuvable')
  const rows=[]
  for(const [,row] of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){
    const cells=new Map()
    for(const [,field,content] of row.matchAll(/<td\b[^>]*\bclass=["'][^"']*\bdata-([a-z]+)\b[^"']*["'][^>]*>([\s\S]*?)<\/td>/gi)){
      cells.set(field,content.replace(/<[^>]*>/g,'').replace(/&nbsp;|&#160;/gi,' ').trim())
    }
    if(!cells.size)continue
    const name=aliases.get(normalize(cells.get('name')||''))
    const [rank,played,wins,draws,losses,diff,points]=['rank','p','w','d','l','gd','pts'].map(field=>{
      const value=cells.get(field)?.replace('−','-')
      if(!/^[+-]?\d{1,3}$/.test(value))throw Error('Valeur manquante ou illisible')
      return Number(value)
    })
    if(rank!==rows.length+1)throw Error('Position manquante')
    rows.push({name,played,wins,draws,losses,diff,points})
  }
  return validateRows(rows,previous)
}

export function validateRows(rows,previous){
  const expected=new Set(names.map(group=>group[0]))
  for(const [i,{name,played,wins,draws,losses,diff,points}] of rows.entries()){
    if(!expected.delete(name))throw Error('Club inconnu ou dupliqué')
    if(![played,wins,draws,losses,diff,points].every(Number.isSafeInteger)||
      played!==wins+draws+losses||Math.min(wins,draws,losses)<0||played>34||
      points>102||points>(rows[i-1]?.points??Infinity))throw Error('Classement incohérent')
  }
  const sum=(list,field)=>list.reduce((total,r)=>total+r[field],0)
  if(rows.length!==names.length||sum(rows,'diff')!==0||sum(rows,'wins')!==sum(rows,'losses')||
    sum(rows,'draws')%2||sum(rows,'played')<sum(previous?.rows||[],'played'))throw Error('Classement incomplet ou antérieur')
  return rows
}

export async function collectRanking(previous){
  const response=await fetch(source,{redirect:'manual',signal:AbortSignal.timeout(15000),
    headers:{Accept:'text/html','User-Agent':'Fecofoot-Classement/1.0 (+https://fecofoot.yano.app/)'}})
  if(!response.ok)throw Error('FECOFOOT HTTP '+response.status)
  const text=new TextDecoder()
  let html='',size=0
  for await(const chunk of response.body){
    size+=chunk.length
    if(size>2000000)throw Error('Page trop volumineuse')
    html+=text.decode(chunk,{stream:true})
  }
  const rows=parseTable(html+text.decode(),previous)
  return {checkedAt:new Date().toISOString(),rows}
}

export async function synchronize(store){
  const previous=await store.get(key,'json')
  let snapshot
  try{
    snapshot=await collectRanking(previous)
  }catch(error){
    const response=await fetch(backup,{redirect:'manual',signal:AbortSignal.timeout(12000)})
    if(!response.ok)throw error
    const {rows,checkedAt}=await response.json()
    if(!Number.isFinite(Date.parse(checkedAt)))throw error
    if(previous&&Date.parse(checkedAt)<=Date.parse(previous.checkedAt))return previous
    snapshot={checkedAt,rows:validateRows(rows,previous)}
  }
  await store.put(key,JSON.stringify(snapshot))
  return snapshot
}
