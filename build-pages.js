import {cpSync,readFileSync,writeFileSync} from 'node:fs'

// L’API SQLite reste disponible avec le serveur Node. Pages ne publie que le client.
cpSync('public','dist',{recursive:true})
const index=readFileSync('public/index.html','utf8')
writeFileSync('dist/index.html',index.replace('<html lang="fr">','<html lang="fr" data-orders="browser">'))
