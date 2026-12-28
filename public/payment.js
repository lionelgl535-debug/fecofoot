// Barème de démonstration par commande, commun au récapitulatif et au serveur.
export function breakdown(subtotal) {
  const fees = Math.round(subtotal * 35 / 1000) + (subtotal <= 10000 ? 50 : 100)
  return {subtotal, fees, total: subtotal + fees}
}

export const operators = [
  {name:'MTN MoMo', prefixes:['06'], logo:'68 54 66 66'},
  {name:'Airtel Money', prefixes:['05','04'], logo:'536 54 66 66'}
]

export function mobileNumber(value) {
  const compact = typeof value==='string' ? value.replace(/[\s.()\-]/g,'') : ''
  const local = compact.replace(/^(?:\+242|00242|242)/,'')
  const network = /^\d{2,9}$/.test(local)
    ? operators.findIndex(op=>op.prefixes.includes(local.slice(0,2)))
    : -1
  const partial = ['+242','00242','242'].some(code=>code.startsWith(compact))
  const invalid = !partial && (local.length>=2 ? network===-1 : !/^0?$/.test(local))
  const formatted = network>=0 && local.length===9
    ? '+242 '+[local.slice(0,2),local.slice(2,5),local.slice(5,7),local.slice(7)].join(' ')
    : ''
  return {network,formatted,invalid}
}

export function purchaseTime(created) {
  return new Intl.DateTimeFormat('fr-FR',{
    timeZone:'Africa/Brazzaville',day:'2-digit',month:'2-digit',year:'numeric',
    hour:'2-digit',minute:'2-digit',second:'2-digit'
  }).format(created)+' (UTC+1)'
}
