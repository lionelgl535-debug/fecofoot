import {PDFDocument, StandardFonts, rgb} from './vendor/pdf-lib.js'
import {categories, longDate, price} from './catalog.js'
import {operators, purchaseTime} from './payment.js'

function receiptCode(order){
  const {receipt:r,fixture:m,ref,payment,category,qty,total}=order
  const payload=[
    'FECOFOOT - SIMULATION',
    'Non valable au stade',
    ref,
    m.home+' - '+m.away,
    longDate(m.date)+' '+m.time,
    m.stadium+', '+m.city,
    qty+' x '+categories[category],
    operators[payment].name+' - '+price(total),
    r && purchaseTime(r.created),
    r?.includeContact && r.buyer,
    r?.includeContact && r.phone
  ].filter(Boolean).join('\n')
  const qr=qrcode(0,'M')
  qr.addData(String.fromCharCode(...new TextEncoder().encode(payload)))
  qr.make()
  const n=qr.getModuleCount()
  const canvas=document.createElement('canvas')
  const scale=8
  canvas.width=canvas.height=(n+8)*scale
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.fillStyle='black'
  for(let row=0;row<n;row++)for(let col=0;col<n;col++){
    if(qr.isDark(row,col))ctx.fillRect((col+4)*scale,(row+4)*scale,scale,scale)
  }
  return canvas.toDataURL()
}

export async function receiptPDF(order){
  const {ref,fixture:m,receipt:r,category,payment,qty,total}=order
  const doc=await PDFDocument.create()
  doc.setTitle('Reçu FECOFOOT · '+m.home+' – '+m.away)
  doc.setAuthor('Billetterie FECOFOOT · Démonstration')
  if(r)doc.setCreationDate(new Date(r.created))
  const regular=await doc.embedFont(StandardFonts.Helvetica)
  const bold=await doc.embedFont(StandardFonts.HelveticaBold)
  const width=480, height=690
  const page=doc.addPage([width,height])
  const white=rgb(1,1,1),ink=rgb(.055,.12,.1),muted=rgb(.29,.36,.33)
  const deep=rgb(0,.23,.16),green=rgb(0,.4,.26),yellow=rgb(1,.85,.14),grey=rgb(.93,.95,.94)
  const rect=(x,top,w,h,color)=>page.drawRectangle({x,y:height-top-h,width:w,height:h,color})
  const characters=new Set(regular.getCharacterSet())
  function text(value,x,top,size=11,heavy=false,color=ink,right=false,maxWidth=424){
    const font=heavy?bold:regular
    const str=Array.from(value.normalize().replace(/[\u00a0\u202f]/g,' '),ch=>characters.has(ch.codePointAt(0))?ch:'?').join('')
    if(!str)return
    const fit=Math.min(size,maxWidth/font.widthOfTextAtSize(str,1))
    page.drawText(str,{x:right?x-font.widthOfTextAtSize(str,fit):x,y:height-top,font,size:fit,color})
  }
  const amount=(value,top)=>text(price(value),442,top,11,true,ink,true,102)
  const logo=await doc.embedPng(await (await fetch('images/fecofoot.png')).arrayBuffer())
  rect(0,0,480,6,green)
  rect(160,0,160,6,yellow)
  rect(320,0,160,6,rgb(.82,.16,.18))
  text('Reçu',28,52,28,true)
  text('N° '+ref.toUpperCase(),28,75,9,false,muted)
  page.drawImage(logo,{x:304,y:height-68,width:42,height:45})
  text('FECOFOOT',452,45,18,true,deep,true)
  text('BILLETTERIE',452,60,9,true,green,true)
  rect(28,91,424,1,deep)
  text('SIMULATION · NON VALABLE À L’ENTRÉE',28,113,10,true)
  if(r)text(purchaseTime(r.created),452,113,10,false,muted,true,190)
  rect(28,132,424,108,deep)
  rect(28,132,5,108,yellow)
  text(m.home+' – '+m.away,44,163,20,true,white,false,392)
  text(longDate(m.date)+'  ·  '+m.time.replace(':','h')+'  ·  '+m.competition,44,190,13,true,yellow,false,392)
  text(m.stadium+'  ·  '+m.city,44,218,12,false,white,false,315)
  text(qty+' place'+(qty>1?'s':''),436,218,12,true,white,true)
  text(categories[category]+'  ·  Placement libre',38,259,11,true)
  rect(28,271,424,28,grey)
  text('TARIF',38,289,9,true,muted)
  text('PRIX UNITAIRE',273,289,9,true,muted,true)
  text('QTÉ',326,289,9,true,muted,true)
  text('MONTANT',442,289,9,true,muted,true)
  text(categories[category],38,320,11,false,ink,false,139)
  text(price(m.prices[category]),273,320,11,false,ink,true)
  text(String(qty),321,320,11,false,ink,true)
  amount(r?.subtotal??total,320)
  rect(28,333,424,1,grey)
  text('RÈGLEMENT SIMULÉ',28,358,9,true,muted)
  text(operators[payment].name,28,381,13,true)
  if(r)text(r.phone,28,401)
  text('Aucun débit effectué',28,424,10,false,muted)
  text('Billets',232,358)
  amount(r?.subtotal??total,358)
  text('Frais',232,381)
  amount(r?.fees??0,381)
  rect(222,396,230,37,yellow)
  text('Total payé',232,420,13,true)
  text(price(total),442,420,14,true,ink,true,120)
  for(let x=28;x<452;x+=8)rect(x,518,4,1,muted)
  if(r?.buyer)text('Acheteur · '+r.buyer,28,546,12,true,ink,false,270)
  text('CONTACT FECOFOOT',28,571,9,true,muted)
  text('contact@fecofoot.cg',28,594,16,true,deep)
  text('Ce reçu de simulation ne donne pas accès au stade.',28,623,10)
  text(r?.includeContact?'Le QR code contient vos coordonnées et l’heure d’achat.':'Le QR code contient les détails de la commande.',28,644,9,false,muted)
  const code=await doc.embedPng(receiptCode(order))
  page.drawImage(code,{x:309,y:17,width:150,height:150})
  return new Blob([await doc.save()],{type:'application/pdf'})
}
