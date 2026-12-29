import {createServer} from 'node:http'
import {mkdirSync} from 'node:fs'
import {readFile} from 'node:fs/promises'
import {extname, resolve, sep} from 'node:path'
import {randomUUID} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {quoteOrder} from './public/order.js'

const root = resolve('public')
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.ttf':'font/ttf','.txt':'text/plain'}
mkdirSync('data',{recursive:true})
const db = new DatabaseSync(process.env.TICKET_DB || 'data/tickets.sqlite')
db.exec(`CREATE TABLE IF NOT EXISTS orders (
  ref TEXT PRIMARY KEY, session TEXT, request TEXT, match TEXT, category INTEGER,
  qty INTEGER, payment INTEGER, total INTEGER, snapshot TEXT, UNIQUE(session,request)
)`)
// Les billets déjà émis gardent leur prix initial, sans frais rétroactifs.
if (!db.prepare('PRAGMA table_info(orders)').all().some(col=>col.name==='receipt'))
  db.exec('ALTER TABLE orders ADD COLUMN receipt TEXT')
const fields = 'ref, match, category, qty, payment, total, snapshot, receipt'
const readOrders = db.prepare(`SELECT ${fields} FROM orders WHERE session=? ORDER BY rowid DESC`)
function orderView({snapshot,receipt,...order}) {
  return {...order,fixture:JSON.parse(snapshot),receipt:receipt?JSON.parse(receipt):null}
}
const stock = db.prepare('SELECT coalesce(sum(qty),0) AS sold FROM orders WHERE match=? AND category=?')
const previous = db.prepare(`SELECT ${fields} FROM orders WHERE session=? AND request=?`)
const save = db.prepare('INSERT INTO orders (ref,session,request,match,category,qty,payment,total,snapshot,receipt) VALUES (?,?,?,?,?,?,?,?,?,?)')
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

function purchase(session, data) {
  const {match,category,qty,payment,request} = data
  if (typeof request !== 'string' || !uuid.test(request)) return [400,{error:'Référence incorrecte.'}]
  const retry = previous.get(session,request)
  if (retry) return [200,orderView(retry)]
  const [status,order]=quoteOrder(data)
  if(status!==201)return [status,order]
  const {fixture,total,receipt}=order
  db.exec('BEGIN IMMEDIATE')
  try {
    if (stock.get(match,category).sold + qty > fixture.capacity[category]) {
      db.exec('ROLLBACK')
      return [409,{error:'Il ne reste pas assez de places dans cette tribune. Modifiez votre sélection.'}]
    }
    const ref = randomUUID()
    save.run(ref,session,request,match,category,qty,payment,total,JSON.stringify(fixture),JSON.stringify(receipt))
    db.exec('COMMIT')
    return [201,{ref,match,category,qty,payment,total,fixture,receipt}]
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

const app = createServer(async (req,res)=>{
  const answer = (status,data) => {
    res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'})
    res.end(JSON.stringify(data))
  }
  try {
    const {pathname} = new URL(req.url,'http://localhost')
    if (pathname.startsWith('/api/')) {
      const token = req.headers.cookie?.match(/(?:^|; *)tickets=([^;]+)/)?.[1]
      const session = token && uuid.test(token) ? token : randomUUID()
      if (session !== token) res.setHeader('Set-Cookie','tickets='+session+'; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000')
      if (pathname==='/api/orders' && req.method==='GET')
        return answer(200,readOrders.all(session).map(orderView))
      if (pathname==='/api/orders' && req.method==='POST'){
        if (session !== token) return answer(403,{error:'Session expirée. Rechargez la page et autorisez les cookies.'})
        if (req.headers['content-type']!=='application/json') return answer(415,{error:'Format incorrect.'})
        let body=''
        for await (const chunk of req) {
          body+=chunk
          if (body.length>2048) return answer(413,{error:'Requête trop longue.'})
        }
        let data
        try {data=JSON.parse(body)} catch {return answer(400,{error:'Données illisibles.'})}
        return answer(...purchase(session,data || {}))
      }
      return answer(404,{error:'Introuvable.'})
    }
    const file = resolve(root,pathname==='/'?'index.html':'.'+pathname)
    const mime = types[extname(file)]
    if (!file.startsWith(root+sep) || !mime) return answer(404,{error:'Introuvable.'})
    const content = await readFile(file)
    res.writeHead(200,{'Content-Type':mime,'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'})
    res.end(content)
  } catch (error) {
    if (error.code==='ENOENT') return answer(404,{error:'Introuvable.'})
    console.error(error)
    answer(500,{error:'Service temporairement indisponible.'})
  }
})
app.listen(Number(process.env.PORT || 3000),process.env.HOST || '127.0.0.1',()=>{
  console.log('Billetterie sur http://localhost:'+app.address().port)
})
