# Billetterie FECOFOOT

Application de démonstration en français, adaptée aux ordinateurs et aux téléphones. Le calendrier, les tarifs, les capacités et les paiements sont fictifs. Aucun compte marchand n'est utilisé.

## Démonstration en ligne

[Voir le site](https://fecofoot.yano.app/) · [Accès direct GitHub Pages](https://lionelgl535-debug.github.io/fecofoot/)

Le Worker Cloudflare `fecofoot` dessert uniquement `fecofoot.yano.app/*` et lit les ressources publiques de GitHub Pages en HTTPS sous `/fecofoot/`. Laisser le champ « Custom domain » de GitHub Pages vide pour éviter une boucle de redirection. Le code du relais se trouve dans `cloudflare/worker.js`. Sa configuration se gère séparément de la publication du contenu sur GitHub. Les deux adresses ont des espaces de stockage distincts pour les billets.

Le workflow GitHub Pages lance les tests et publie une copie de `public/` à chaque envoi sur `main`. Il vérifie aussi le classement toutes les quinze minutes. La commande `node build-pages.js` prépare cette version dans `dist/`. Sur ce site statique, IndexedDB conserve les commandes de démonstration dans le navigateur. Les capacités sont simulées séparément dans chaque navigateur. Effacer les données du site efface les billets de cette version. Utiliser uniquement des noms et numéros fictifs.

## Lancement local

Utiliser Node.js 24. Le projet embarque ses ressources et utilise le module SQLite intégré à Node.js. Aucune installation de paquet n'est nécessaire.

```sh
node server.js
```

Ouvrir [la billetterie](http://127.0.0.1:3000). Le serveur utilise par défaut le port 3000 et l'adresse de boucle locale. Les variables `PORT`, `HOST` et `TICKET_DB` permettent de modifier sa configuration.

Pour lancer les tests du calendrier et de l'API sur une base SQLite en mémoire, utiliser `node --test`.

## Calendrier de la semaine

Le [calendrier](http://127.0.0.1:3000/#calendrier) s’ouvre depuis le bouton vert « Calendrier » ou la période affichée sur l’accueil. Le bouton vert ouvre le calendrier depuis toutes les pages. Les billets et les reçus restent disponibles dans « Mes achats » du menu principal. Il reprend le principe du programme de Culture Parc Mfoa. Chaque ligne représente une rencontre, et chaque colonne un jour de la semaine. La date du jour est surlignée en jaune.

Sélectionner les équipes pour consulter le stade et les tarifs, ou l’heure du coup d’envoi pour choisir directement la tribune. Les horaires passés sont désactivés. Sur petit écran, « Agrandir » permet de parcourir les jours en gardant les équipes visibles. Le bandeau des tarifs indique les prix de départ des matchs affichés.

## Essayer la billetterie

1. Choisir un jour ou laisser « Tous les jours ». Les points verts signalent les jours de match. Utiliser les flèches pour naviguer entre les semaines.
2. Filtrer par stade ou compétition, ou utiliser la loupe pour retrouver une équipe. Les horaires sont ceux de Brazzaville.
3. Sélectionner un match à venir, puis une tribune et de un à six billets.
4. Saisir éventuellement un nom fictif et indiquer un numéro de test à neuf chiffres. Le préfixe 06 sélectionne MTN MoMo, 05 ou 04 sélectionne Airtel Money. L’indicatif +242 est accepté.
5. Vérifier le récapitulatif avant de simuler le paiement. « Modifier ma sélection » ramène aux coordonnées, puis « Modifier » permet de retourner au choix de la tribune et de la quantité.
6. Télécharger le reçu PDF de la commande et les billets individuels en PNG. Ces documents restent accessibles dans « Mes billets » avec le même navigateur et, pour la version Node.js, le même cookie.

## Frais et reçus de démonstration

Le barème repris de Culture Parc est un exemple. La simulation calcule 3,5 % du sous-total, arrondis au franc le plus proche, et ajoute un seul forfait par commande. Ce forfait vaut 50 FCFA jusqu’à 10 000 FCFA inclus et 100 FCFA au-delà. Pour un sous-total de 2 500 FCFA, les frais sont de 138 FCFA et le total de 2 638 FCFA. Le serveur recalcule les frais et le total et contrôle les capacités disponibles.

Utiliser uniquement des coordonnées fictives. Sur le serveur Node.js, le nom facultatif et le numéro de démonstration sont enregistrés avec la commande dans la base locale `data/tickets.sqlite` et imprimés sur le reçu. La case du récapitulatif permet également d’inclure ces données dans le QR code du reçu. Elle est décochée par défaut. Le QR code de chaque billet PNG contient uniquement sa référence de démonstration. Les commandes antérieures à cet ajout conservent leur montant sans frais supplémentaires et sans données d’acheteur inventées.

## Passage à des ventes réelles

- Remplacer les exemples générés dans `public/catalog.js` par un programme validé par la fédération, avec des identifiants stables, des prix et des quotas par tribune. Le programme actuel couvre deux semaines passées, la semaine courante et quatre semaines à venir.
- Raccorder un compte marchand, gérer les réservations temporaires et ne délivrer les billets qu'après confirmation du prestataire côté serveur. Le bouton de simulation crée directement une commande de test.
- Prévoir une récupération des billets hors du navigateur d'origine et un service de contrôle des entrées capable de refuser une réutilisation. Les QR codes de démonstration ne sont pas des titres d'accès.
- Préparer l'hébergement, la gestion des accès et les sauvegardes. Confirmer les droits d'utilisation des éléments de marque avant diffusion publique.

## Ressources

- Écusson de la fédération et emblèmes des clubs issus du [site de la FECOFOOT](https://fecofoot.cg/). La fédération publie notamment le [calendrier de Ligue 2](https://fecofoot.cg/2026/12/19/ligue-2-calendrier-phase-aller/). Les exemples de billetterie ne reproduisent pas ce programme.
- [Visuel du stade](public/images/stade.webp) créé avec l'outil intégré ImageGen. [Consigne de génération](VISUEL.md).
- Polices Anton et DM Sans sous licence OFL dans `public/fonts`. Icônes Lucide, licence dans `public/LICENSE-lucide.txt`.
- [QR Code Generator 1.4.4](https://github.com/kazuhikoarase/qrcode-generator) de Kazuhiko Arase, sous licence MIT.

- Logos des opérateurs repris de la planche de Culture Parc Mfoa. Génération des reçus dans le navigateur avec [pdf-lib](https://github.com/Hopding/pdf-lib), licence dans `public/vendor/LICENSE-pdf-lib.txt`.

## Animations, résultats et effectifs

Sur l’accueil, la cinématique passe au match suivant toutes les trois secondes et recommence après la dernière affiche. Les points de navigation permettent de sélectionner un match. Le survol du bouton d’achat, la navigation au clavier sur ce bouton et l’ouverture d’une fenêtre de réservation suspendent le défilement. La réduction des animations du système désactive le démarrage automatique.

Le bandeau suit les filtres du calendrier. Sans filtre, il présente d’abord les matchs en cours, puis les rencontres à venir de la semaine. Il passe à la semaine suivante après le dernier match. La sélection d’une journée passée permet de revoir les scores simulés. L’heure de Brazzaville détermine les changements de date, les fermetures de vente et la fin des matchs. Le programme reste celui de démonstration défini dans `public/catalog.js`.

Le bouton « Voir la bande-annonce » anime les matchs filtrés de la semaine, sans son. Chaque affiche dure trois secondes. Un clic ou un toucher sur l’affiche suspend ou reprend la lecture. Les points de navigation et les touches gauche et droite permettent de changer de match. Avec la préférence système de réduction des animations, la lecture commence en pause et les effets de mouvement sont désactivés. Les horaires restent accessibles sans lancer la bande-annonce.

Une rencontre de démonstration passe au statut terminé 105 minutes après son coup d’envoi. Son score donne accès aux buteurs, aux statistiques comparées et au détail des joueurs pour chaque équipe. Le nom ou l’écusson de chaque club ouvre la fiche de l’équipe. Les bilans des 14 effectifs fictifs cumulent les matchs terminés de la semaine en cours et des deux précédentes. Les données calculées par `public/stats.js` et les [portraits de démonstration](VISUEL.md) ne sont pas des informations officielles.

## Résultats, équipes et classements

Les rubriques sont accessibles depuis le menu et par lien direct. Les archives de la FECOFOOT sont statiques et séparées des résultats simulés.

- « Résultats » (`#resultats`) présente les 44 matchs des [trois premières journées](https://fecofoot.cg/linafoot-saison-2023-2024/) et des [4ᵉ et 5ᵉ journées](https://fecofoot.cg/) de Ligue 1 Agrima 2026–2027 par date décroissante. Choisir une journée pour la filtrer, un club pour son bilan ou un score pour ouvrir les statistiques du match et le lien vers la feuille officielle. « Démo » conserve les statistiques simulées du calendrier.
- « Classement » puis « Ligue 1 Agrima » (`#classements`) affiche les 18 clubs dans l’ordre du [classement de la FECOFOOT](https://fecofoot.cg/championnat-national-l1/). Les points, matchs joués, victoires, nuls, défaites et différences de buts viennent du tableau officiel. La date indiquée est celle du dernier contrôle réussi, en heure de Brazzaville. Les buts pour et contre et la forme sur cinq matchs sont affichés seulement quand les résultats archivés dans `public/league.js` concordent avec les bilans publiés.
- En l’absence de statistiques individuelles complètes dans ces archives, les onglets « Meilleurs buteurs » et « Meilleurs passeurs » utilisent uniquement les rencontres de démonstration terminées de Ligue 1 des trois semaines du calendrier. Les joueurs à égalité partagent le même rang.
- « Classement » puis « Coupe du Congo » (`#classements/coupe`) affiche le tableau final masculin 2026, des quarts à la finale, avec les scores des tirs au but. Les résultats proviennent des [archives de Karel Stokkermans, RSSSF](https://www.rsssf.org/tablesk/kong2026.html).
- « Équipes » puis « Clubs » (`#equipes`) permet de chercher les 18 clubs et de consulter leurs résultats. Les 12 clubs présents dans le calendrier disposent également d’un effectif de démonstration.
- « Équipes » puis « Sélection nationale » (`#equipes/selection`) présente les 23 joueurs et 4 membres du staff cités par la [FECOFOOT](https://fecofoot.cg/team/congo/), avec les photos disponibles sur leurs fiches. Les données historiques de 19 joueurs ont été rapprochées des [sélections](https://www.11v11.com/teams/congo/tab/stats/option/appearances/season/2025/) et [buts](https://www.11v11.com/teams/congo/tab/stats/option/scorers/season/2025/) publiés par 11v11 pour la saison 2024-2025. Les statistiques non confirmées sont indiquées comme indisponibles.

## Suivi des matchs

Les fiches de Ligue 1 consultent [SportsPress sur le site de la FECOFOOT](https://fecofoot.cg/wp-json/sportspress/v2/events?leagues=177&seasons=172&per_page=100) à l’ouverture, au retour au premier plan et toutes les 60 secondes lorsque la page est visible. Si le navigateur ne peut pas consulter la FECOFOOT, il utilise `rencontres.json` et réessaie l’accès direct après cinq minutes. GitHub Actions contrôle cette copie toutes les quinze minutes et la publie en cas de changement ou pendant la plage prévue d’un match. La date de collecte reste affichée. Les identifiants de clubs, les postes et les stades sont associés dans `public/official.js`. La copie de secours `public/fixture-data.js` du 30 décembre 2026 contient 45 rencontres dont 44 scores. Les nouvelles fiches apparaissent dans « Suivi FECOFOOT » au-dessus des journées archivées.

Une rencontre programmée pendant les 105 dernières minutes peut apparaître sur l’accueil avec sa dernière information disponible. L’heure prévue ne confirme pas le coup d’envoi. Un score absent reste en attente. Le classement actuel est distinct des chiffres de la rencontre. La composition est représentée par poste si les deux onze sont disponibles. Les statistiques manquantes sont signalées.

Dans le calendrier de démonstration, « Suivre le match » donne accès au chronomètre, aux statistiques progressives, au terrain interactif et aux fiches des 22 joueurs fictifs. Les deux périodes de 45 minutes sont séparées par une pause de 15 minutes. Ces données ne sont jamais utilisées pour compléter une fiche officielle.

## Actualisation du classement

Le Worker Cloudflare `fecofoot` exécute `cloudflare/worker.js` avec le module `cloudflare/ranking.js`. Le déclencheur planifié `*/5 * * * *` consulte la page toutes les cinq minutes, même en l’absence de visiteurs. La liaison KV `LIGUE1` pointe vers `fecofoot-classement-ligue1`. La clé `ligue-1-2026-2027` conserve la dernière table complète. Le Worker vérifie les clubs, les positions, les totaux, le nombre de matchs et la cohérence des bilans avant de remplacer les données. Si la FECOFOOT est inaccessible depuis Cloudflare, le Worker consulte la copie de secours GitHub Pages et conserve l’heure de sa collecte. Si aucune des sources ne fournit de nouvelles données valides, il garde la dernière vérification réussie. Une consultation après plus de six minutes peut relancer le contrôle en arrière-plan.

En parallèle, le workflow `.github/workflows/pages.yml` appelle `publish-ranking.js` toutes les quinze minutes. Il vérifie la même page officielle depuis GitHub Actions et publie `classement.json` quand les données changent, lors d’un envoi sur `main` et au premier contrôle réussi de chaque jour à Brazzaville. Hors plage de match, les vérifications sans changement au cours de la même journée ne déclenchent pas de nouveau déploiement. Le délai dépend de la disponibilité de la source et de la file d’attente GitHub.

Le navigateur consulte [le classement JSON](https://fecofoot.yano.app/api/classement) à l’ouverture des rubriques concernées, à leur retour au premier plan et chaque minute tant qu’elles sont visibles. Il conserve localement la dernière réponse valide. Une copie de secours figure dans `public/initial-ranking.js`. Les résultats détaillés et les statistiques individuelles suivent leurs propres sources.

Pour un changement de saison, vérifier l’identifiant SportsPress et les noms dans `cloudflare/ranking.js`, la liste des clubs, les clés de saison et la copie de secours. Publier les deux modules du Worker ensemble en conservant la liaison KV et le déclencheur. Les déploiements GitHub Pages restent distincts du Worker.
