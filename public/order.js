import {findMatch, monday, today, weekMs} from './catalog.js'
import {breakdown, mobileNumber, operators} from './payment.js'

// Contrôles communs au serveur SQLite et à la démo autonome de GitHub Pages.
export function quoteOrder({match,category,qty,payment,buyer='',phone,includeContact=false}){
  const fixture = findMatch(match)
  if (!fixture || fixture.kickoff <= Date.now() || fixture.date >= monday(today()) + 5*weekMs)
    return [409,{error:'La vente est fermée pour ce match.'}]
  if (![category,qty,payment].every(Number.isInteger) || !fixture.prices[category] || qty < 1 || qty > 6 || !operators[payment])
    return [400,{error:'Vérifiez la tribune, la quantité et le mode de paiement.'}]
  const wallet = mobileNumber(phone)
  if (!wallet.formatted || wallet.network!==payment)
    return [400,{error:'Vérifiez le numéro Mobile Money et son opérateur.'}]
  if (typeof buyer!=='string' || buyer.length>64 || /[\u0000-\u001f\u007f]/.test(buyer) || typeof includeContact!=='boolean')
    return [400,{error:'Vérifiez les coordonnées de l’acheteur.'}]
  const {subtotal,fees,total}=breakdown(fixture.prices[category] * qty)
  const receipt={buyer:buyer.trim(),phone:wallet.formatted,includeContact,created:Date.now(),subtotal,fees}
  return [201,{match,category,qty,payment,total,fixture,receipt}]
}
