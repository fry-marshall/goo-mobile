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
