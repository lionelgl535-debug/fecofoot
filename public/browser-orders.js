import {quoteOrder} from './order.js'

// Une transaction par commande évite les doublons entre onglets du même navigateur.
function connect(){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('fecofoot-demo',1)
    open.onupgradeneeded=()=>open.result.createObjectStore('orders',{keyPath:'request'})
    open.onerror=()=>reject(new Error('Stockage du navigateur indisponible.'))
    open.onsuccess=()=>resolve(open.result)
  })
}

export async function browserOrders(data){
  const db=await connect()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('orders',data?'readwrite':'readonly')
    const store=tx.objectStore('orders')
    const read=store.getAll()
    let result
    tx.oncomplete=()=>{db.close();resolve(result)}
    tx.onabort=()=>{
      db.close()
      reject(new Error('Impossible d’enregistrer les billets dans ce navigateur.'))
    }
    read.onsuccess=()=>{
      const orders=read.result
      if(!data){
        result=orders.sort((a,b)=>b.receipt.created-a.receipt.created)
        return
      }
      const previous=orders.find(o=>o.request===data.request)
      if(previous){result=previous;return}
      const [status,order]=quoteOrder(data)
      if(status!==201){reject(new Error(order.error));return}
      const sold=orders.filter(o=>o.match===order.match&&o.category===order.category)
        .reduce((sum,o)=>sum+o.qty,0)
      if(sold+order.qty>order.fixture.capacity[order.category]){
        reject(new Error('Il ne reste pas assez de places dans cette tribune.'))
        return
      }
      result={...order,request:data.request,ref:crypto.randomUUID()}
      store.add(result)
    }
  })
}
