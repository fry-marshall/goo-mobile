# Écarts entre l'app (main d7d81dd) et le prototype « GoO, l'app »

## Cause n°1 : la police
Instrument Sans est déclarée dans src/theme/tokens.ts mais jamais chargée (aucun useFonts) ni utilisée : toute l'app est en police système. Couleurs et rayons sont conformes.

## Écarts transverses
1. Bandeau d'en-tête absent (accueil, « Demande envoyée », accueil propriétaire) : panneau blanc pleine largeur, coins bas arrondis, ombre, message clé centré.
2. Retour + titre sur la même ligne avec sous-titre gris dans le prototype ; dans l'app le retour est seul au-dessus.
3. Avatar : 44 px gris dans le prototype ; plus grand et pêche dans l'app.
4. Icônes : liste / voiture / bulle dans le prototype ; camion et « ? » dans l'app.
5. Pastilles lieu, date, « Filtres » sans icône dans l'app.

## Écran par écran
- Accueil locataire : bandeau « Voitures libres près de vous », quartier, bouton orange « Trouver une voiture » avec loupe. Tes décisions priment (pas de compteur, ronds dans une carte). ✅ Corrigé (main 82cce88, capture apres-accueil-client.png) : la bannière « à payer » est le panneau blanc du prototype (pleine largeur sous la barre d'état, coins bas arrondis, ombre, textes centrés, « + N autres locations » avec vignettes et état), icônes SVG du prototype.
- Choix de la date : tuiles jour/numéro/mois, tuile « Autre date » en pointillés, bouton désactivé « Touchez le jour du départ » ; étape durée avec lien « ‹ Départ : … », compteur sur fond gris, « Vous la rendez le… ». ✅ Étape durée corrigée (main 82cce88, capture apres-jours.png) : « ‹ Départ : … » au-dessus de la question, plus de ✕, une seule feuille.
- Liste : retour + pastille lieu sur une ligne, pastille date avec « Changer » orange, puce « Filtres », « 8 voitures », badge « quartier · distance » sur chaque carte. L'app : lignes séparées, texte brut, ni nombre ni distance.
- Filtres : boîte en 2 tuiles égales, places « 5 places » / « 7 places et + » avec icône, prix en 3 tuiles avec sous-titre. L'app : puces inégales, « Automatique » passe à la ligne. (Pas de grisé : ta décision.)
- Fiche voiture : fiche enrichie faite. Manquent la carte des dates mise en avant, les tuiles « Qui conduit ? » / « Vous sortez d'Abidjan ? » avec prix par jour, le pied de page bordé avec le bouton seul. ✅ « Rien à payer maintenant » retiré (main 4950bd7, capture apres-fiche.png).
- Pièce d'identité : tuiles Recto/Verso en pointillés, note avec cadenas, « Envoyer ma demande » + « Plus tard, envoyer ma demande ».
- Demande envoyée / Mes locations : bandeau voiture en grand + dates + statut orange, lignes avec vignette et badge. L'app ne nomme pas la voiture, ordre « À venir » / « À faire » inversé.
- Ma location : ✅ lignes séparatrices, libellés et valeurs en 15, total en 18, pastille « À payer » aux couleurs et tailles du prototype (main 4950bd7, capture apres-ma-location.png).
- Accueil propriétaire : bandeau « Demandes de location / Jusqu'à … pour vous / Répondre », 6 ronds, « À répondre » en rouge. ✅ Sans demande à traiter, l'en-tête « Des voitures près de vous » est maintenant le panneau blanc du prototype (pleine largeur, coins bas arrondis, ombre, avatar dedans) ; 5 ronds comme le prototype (« Louer » s'efface quand « Trouver une voiture » est affiché) (main cf6dad5, capture apres-accueil-proprio.png). ✅ Avec une demande (envoyée depuis Awa) : bandeau « Demande de location / 1 / Jusqu'à … pour vous / Répondre » conforme ; la ligne « + N autres locations » ne s'affiche plus sous ce bandeau, comme dans le prototype ; états des lignes colorés (« À répondre » et « À payer » en rouge, « Attend le paiement » / « En attente » en brun, « Payée » en vert), titre 15 gras, état 14 (main d18d53e, capture apres-accueil-proprio-demande.png). Ronds : 4 par ligne comme le prototype (6 → 4 + 2 chez le propriétaire, 5 → 4 + 1 chez le locataire), et l'ordre du prototype (locataire : Louer, Locations, Mes voitures ; propriétaire : Louer, Mes voitures, Locations, Mes gains) (main d4e5ebc). ✅ Animation du bouton d'action : anneau sombre qui pulse autour de « Répondre » / « Payer » et du bouton du rappel, non coupé par le panneau (main db54b1a, captures apres-pulse-proprio.png et apres-pulse-client.png, prises au moment où l'anneau est visible).
- Demandes reçues : ✅ vérifié à l'écran avec une vraie demande : fond gris, ligne compacte, montant vert 17, « Awa · 8 déc. → 9 déc. », ✕ bordé et « Oui » noir conformes ; espace entre lignes passé à 10 (main d18d53e, capture apres-demandes.png). L'app ajoute le nom de la voiture sous la ligne (utile avec plusieurs voitures). Avant : lignes compactes, montant vert, « Nom · dates » sur une ligne, × et « Oui » NOIR. L'app : cartes hautes, « Oui » orange, « Awa accepté ».
- Mes voitures : le plus fidèle. L'app ajoute recherche + filtres par état (utile pour un pro). Vérifié à l'écran : liste, prix, pastilles d'état et « + Ajouter une voiture » conformes.
- Photos (voiture › Photos) : ✅ tuiles de 170 px, coins 20, pointillés 2 px #D3CEC6, icône appareil 34, libellé 16 ; bouton « Enregistrer » au lieu de « Terminé » (main 23607a2, capture apres-photos.png).
- Téléphone, code, PIN : même structure ; écart = police + retour seul en haut. ✅ Code SMS : « Il se remplit tout seul quand le SMS arrive » retiré (main 4950bd7, vérifié par les tests, pas à l'écran : il faudrait envoyer un vrai SMS).
- Vie privée : ✅ « Vos données et confidentialité » et le lien de l'inscription ouvrent https://goo.rentals/terms-and-conditions ; la page interne est supprimée (main 4950bd7, capture apres-vie-privee.png).

## Hors design, encore ouverts
- BUG : depuis la fiche, 2 jours englobant un jour fermé sont réservables (la recherche l'exclut).
- « Avec chauffeur » coche tout seul « hors de la ville ».
- Le clavier cache le reçu.
- VoiceOver ne lit pas les cases ni les choix.
- « Voir 0 voiture » reste actif.

## Ordre conseillé
1. Charger Instrument Sans.
2. Composants « bandeau d'en-tête » et « retour + titre + sous-titre », réutilisés partout.
3. Reprendre fiche voiture, liste, demandes reçues.

## Lot du 2/12 au soir (retours de Shallmar)
- ✅ « Plus proches » trie par la position au lieu d'ouvrir la fenêtre du lieu (main, capture apres-plus-proches.png).
- ✅ Aide ouvre le WhatsApp de GoO (+225 01 70 95 99 28).
- ✅ Accueil : photos rondes avec flèche entrante (verte) ou sortante (noire), séparateurs entre les lignes (captures apres-accueil-lignes-proprio.png, apres-accueil-lignes-client.png).
- ✅ Rappel dans l'app comme le prototype : carte du bas, rond orange avec cloche ou carte et pastille rouge, bouton qui pulse, « Plus tard » (capture apres-notif.png). « 2 demandes pour votre RAV4 » quand c'est la même personne.
- ✅ Demande de location : loader sur le bouton, toast « Demande envoyée », retour à l'accueil, « Changer les dates » plus clair, mention « Pas de sortie d'Abidjan » quand la formule ne sort pas (capture apres-demande-loader.png). Loader sur tous les boutons qui envoient une requête.
- ✅ Confirmation avant chaque action, puis toast : accepter, refuser, annuler ma demande, j'ai rendu la voiture, la voiture est rendue (capture apres-confirmation-accepter.png).
- ✅ Mes locations comme le prototype : un titre par état puis une carte de lignes, « Toyota RAV4 · 2 jours », « Le 3 déc. », montant signé, petit « Payer » à droite (capture apres-mes-locations.png).
- ✅ Détail d'une location : le propriétaire voit le même design que le client « à payer » (photo, puce colorée, carte, « Pour vous » en vert, contact en carte avec appeler / WhatsApp) (captures apres-detail-client.png, apres-detail-proprio.png).
- ✅ BUG paiement annulé : le « × Fermer » de Jeko ne faisait rien dans l'app, et en fermant on restait bloqué sur « Paiement en cours de confirmation ». Fermer mène maintenant à « Le paiement n'est pas passé » avec Payer / Plus tard ; l'attente est l'écran du prototype « Validez sur votre téléphone » avec « Choisir un autre moyen » et « Plus tard » (capture apres-paiement-attente.png).
- Prix : RAV4 de Koffi à 100 F / jour sans chauffeur sur le staging, pour un vrai test de paiement.

## Captures demandées par le coordinateur (main 2f29328)
cap-mes-voitures-vide.png, cap-ajout-etape1-avant.png, cap-ajout-etape1-apres.png, cap-prix-chauffeur.png, cap-adresse-voiture.png, cap-code-route-question.png, cap-code-route-resultat.png, cap-compte.png, cap-fiche-voiture.png.

## Lot du 2/12, 23 h (main 85c25ef)
- ✅ Écran « Payer X avec » au prototype : lignes de 70 px, pastille de couleur, chevron (lot3-payer.png). Les vrais logos attendent le « oui logos » de Shallmar.
- ✅ Pendant les 20 à 30 s de Jeko : « Connexion à Wave… » à la place de la liste (testé ; sur le simulateur Jeko a répondu trop vite pour la capture).
- ✅ BUG : « Payer » sur la fenêtre « Koffi a dit oui ! » ouvrait le choix du paiement en dessous de la fenêtre, qui restait affichée. La fenêtre se ferme maintenant d'abord.
- ✅ Temps réel côté app : le socket se reconnecte au retour dans l'app et recharge ce qui a changé pendant la coupure.
- ~~Temps réel côté API~~ : faux diagnostic de ma part, staging tourne en NODE_ENV=prod et l'API envoyait bien le WebSocket. PR goo-api #11 fermée.
- Captures demandées par le coordinateur : lot3-fiche-voiture.png, lot3-ajout-voiture.png, lot3-ajout-voiture-modele.png, lot3-quiz-intro.png, lot3-quiz-question.png.

## Logos des opérateurs (main 43e5d91)
- ✅ Logos envoyés par Shallmar (Wave, Orange Money, Moov Money, Djamo) sur l'écran Payer et sur « Où recevoir mon argent ». MTN garde un carré jaune « MTN » en attendant son logo (lot4-payer-logos.png, lot4-numeros-logos.png).

## Temps réel vérifié de bout en bout (main 43e5d91, staging)
- ✅ Koffi accepte la demande d'Awa : le bandeau « Koffi Auto a dit oui ! Payez 100 F… » apparaît chez Awa en moins de 2 s, et son accueil passe à « À payer » (lot4-temps-reel-awa.png).
- ✅ Awa annule : le bandeau « Demande annulée » apparaît chez Koffi en moins de 2 s (lot4-temps-reel-koffi.png).
- La demande de test (RAV4, 7 → 8 déc., 100 F) a été annulée, rien n'a été payé.

- ✅ Logo MTN Mobile Money ajouté (main 22ba422) : les cinq opérateurs ont leur logo sur l'écran Payer (lot4-payer-logos-mtn.png).

- ✅ Fiche voiture du propriétaire (main c0c57c5) : chaque ligne a son icône à gauche, ses textes au milieu et « Changer » à droite, avec un trait entre les lignes (lot4-fiche-proprio.png).

- ✅ Bandeau de notification (main fbbd57d) : à l'arrivée de la demande de Koffi, Awa voit le bandeau du prototype (.toast) : carré GoO orange, titre en gras « Nouvelle demande de Koffi Auto », texte gris (lot4-bandeau-notif.png). La demande de test (Camry, 9 → 10 déc., 100 F) a été annulée par Koffi, rien n'a été payé.

- ✅ Modifier un numéro de retrait (main 2fee0fc) : le formulaire « Modifier le numéro » est prérempli, l'enregistrement affiche le toast « Numéro modifié » et la liste se met à jour (lot4-modifier-numero.png). Test fait en changeant seulement l'opérateur du 07 00 00 00 11 (Orange Money → Moov Money), puis remis en Orange Money. Le numéro lui-même n'a pas été touché.

- ✅ Notification reçue app ouverte (main 801ad1d) : elle s'affiche dans la carte du bas (cloche, titre, texte, « Voir », « Plus tard »), comme Shallmar l'a demandé. « Voir » ouvre la demande, « Plus tard » ferme la carte. L'annulation arrive aussi dans cette carte (lot4-notif-en-bas.png, lot4-notif-en-bas-annulee.png). Petit écart : sur la première capture, une bande grise entoure « Voir » (absente sur la seconde). Demande de test (Camry, 9 → 10 déc., 100 F) annulée par Koffi, rien payé.

## Lot 5, retours TestFlight du 5/12 (main 3aecf89)

- ✅ Icône de l'app : le volant GoO sur orange, comme l'app du store (lot5-icone.png, build Release natif).
- ✅ Écran de démarrage : « GoO » et « Louez une voiture, simplement. » sur fond orange, comme le prototype, sans les trois points animés (lot5-splash.png).
- ✅ Icône voiture de Mon compte : une voiture vue de face (lot5-g-mon-compte.png).
- ✅ Où recevoir mon argent : un chevron sur chaque numéro, et le détail « Mon numéro » propose « Modifier » et « Supprimer ce numéro » (lot5-d-liste.png, lot5-d-detail.png).
- ✅ Sa propre voiture : « C'est votre voiture : vous ne pouvez pas la louer. » et « Voir ma voiture » (lot5-c-ma-voiture.png). Écart : les jours et « Qui conduit ? » restent affichés au-dessus.
- ✅ Choix des jours : aucun jour n'est présélectionné, même en rouvrant après avoir choisi le 9 déc. (lot5-b-jours-1.png, lot5-b-jours-2.png). Écart : après « Valider », la fiche reste blanche 1 à 2 s avant de réapparaître.
- ✅ « Vous sortez de la ville ? » (lot5-e-ville.png).
- ⚠️ Tirer pour recharger : sur la fiche voiture et l'accueil, la page suit le geste et revient, mais je ne vois pas la roue de chargement sur la vidéo (lot5-f-fiche.png, lot5-f-accueil.png). Mes locations et Mes voitures ne sont pas vérifiés. À confirmer sur le téléphone.
- Écart : une bande grise entoure parfois le bouton principal de la carte du bas (« Voir les demandes »).

## Lot 6, filtres uniformes (main 0bd4040)

- ✅ Rangée de la recherche : le tri choisi « Les moins chères » est en orange, bordure orange et fond orange clair (lot6-recherche-tri.png).
- ✅ Feuille Filtres : « SUV » et « Automatique » choisis, même orange (lot6-feuille-filtres.png).
- ✅ Calendrier : le jour choisi (15 déc.) est en orange (lot6-jour-choisi.png). Une tuile de jour proche passe tout de suite à « Vous la gardez combien de jours ? », donc son état choisi ne se voit pas.
- ✅ Calendrier « Autre date » (main e0485ac) : 7 colonnes L M M J V S D, le samedi 5 déc. est sous « S » et le 1er déc. (mardi) sous le 2e « M » (lot6-calendrier-colonnes.png).
- ✅ Feuille Filtres (main e0485ac) : « Quelle marque ? » est là dès l'ouverture, et les choix ne bougent plus quand on en sélectionne un (lot6-feuille-filtres.png). Le haut de la feuille monte encore un peu quand « Tout effacer » apparaît.
- ✅ Feuille Filtres espacée (main b931584) : 20 pt entre les sections, 12 pt sous les titres, 8 pt entre les choix. Avec « Tout effacer » affiché, toute la feuille tient sur un iPhone 17 (874 pt) avec « Voir 1 voiture » visible et aucun choix coupé (lot6-feuille-filtres-espacee.png).
- ✅ « Tout effacer » (main c87d7f3) : avec « SUV » choisi, le haut de la feuille ne bouge plus (« Filtres » et la croix restent à la même hauteur, « Tout effacer » s'ajoute à côté de la croix) et le bouton passe à « Voir 1 voiture » (lot6-tout-effacer.png). La liste affiche « 1 voiture » (RAV4) avec le badge 1 sur Filtres ; « Tout effacer » de la liste remet les 3 voitures. Pagination de l'API staging vérifiée (limit=1, pages 1 à 3 : 3 voitures différentes, total=3) ; le chargement page après page n'est pas testable avec 3 voitures.
- ✅ Puce « Filtres » (main 42f5dc8) : avec un filtre actif, l'icône est foncée et se voit sur le fond orange clair, à côté du badge 1 (lot6-puce-filtres.png).
- ✅ Pagination de la recherche avec 503 voitures sur staging (500 voitures de test TEST-0001 à TEST-0500 au nom de Koffi Auto) : la liste annonce « 503 voitures », charge 20 voitures par page et en a chargé 4 pages en faisant défiler, sans doublon ni saut (lot6-pagination.png, voitures vers la 71e à 4,7 km). Temps de réponse de /vehicles/available : 0,8 à 1,2 s par page, alors que l'API charge toutes les voitures en mémoire à chaque page.
- ✅ Choix des jours en une seule feuille (main c34201b) : « Vous prenez la voiture quel jour ? » avec les 7 tuiles et « Autre date » (lot7-jours-avant-choix.png) ; le jour touché reste orange et « Vous la gardez combien de jours ? » avec − / + et « Vous la rendez le … » apparaît dessous, avec « Voir les voitures » (lot7-jours-apres-choix.png). Avec « Autre date », le calendrier, le compteur et le bouton tiennent dans la feuille sur un iPhone 17, même pour un mois de 6 semaines (mai 2027) (lot7-jours-calendrier.png). Depuis une fiche voiture, le bouton s'appelle « Valider » et les dates de la fiche sont mises à jour.
- ⚠️ Le haut de la feuille saute de 46 pt quand on change de mois et que le nombre de semaines change (4, 5 ou 6 rangées), et depuis une fiche voiture la feuille s'ouvre d'abord vide puis grandit quand les jours bloqués arrivent. En décembre, la rangée du 7 est décalée de 2 à 3 pt par rapport aux autres.
- ✅ / ⚠️ Feuille des jours (main 611c750) : depuis une fiche voiture, les tuiles s'affichent tout de suite, grisées le temps du chargement, et la feuille ne grandit plus. La rangée du 7 déc. est maintenant alignée, même avec un jour choisi (lot7-jours-calendrier.png, refaite). En revanche, le haut de la feuille saute encore entre les mois (y=241 en décembre, 285 en février) : les rangées vides ajoutées n'ont pas de hauteur.
- ✅ Calendrier sans saut (main efce340) : le calendrier réserve toujours 6 semaines, et le haut de la feuille reste à la même place en décembre, février (4 semaines) et mai 2027 (6 semaines). Le compteur et « Valider » restent visibles (lot7-jours-calendrier.png, refaite).
