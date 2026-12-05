# Feuille de route

Validée par le propriétaire le 5 décembre 2026, après l'audit de la version 2.1.0. Elle mène à la
**version 3**, une refonte en profondeur du jeu. Les estimations de durée sont grossières : elles
servent à ordonner le travail, pas à promettre une date.

## Pourquoi une refonte

L'audit de la 2.1.0 a montré un jeu solide sur le plan technique (moteur indépendant de Vue et
déterministe, données lues à la porte, robot qui gagne les 100 niveaux), mais sans signature :

- les routes sont figées, et les 100 niveaux sont générés à partir de 31 tracés retournés en
  miroir, si bien que chaque tracé revient trois ou quatre fois ;
- les améliorations sont linéaires (3 niveaux puis l'élite), et l'Atelier donne des bonus en
  pourcentage ;
- il existe des contres (blindés, volants, invisibles, soigneurs), mais presque aucun combo entre
  les tours, et aucun ennemi ne s'en prend aux tours ni ne contourne une défense ;
- prise dans son ensemble, la formule reste proche de Kingdom Rush (tours de départ, soldats qui
  bloquent, drapeau d'appel, pouvoir « Renforts », étoiles comptées sur les vies) : rien que
  Bastion soit seul à faire ;
- le son est synthétisé dans le code, ce que Playgama refuse désormais (règle 3.3.2) ;
- sur un téléphone de 320 × 568, une case du plateau mesure environ 18 px.

La télémétrie de Playgama compte 2 joueurs du 5 novembre au 5 décembre 2026 : aucune donnée de
joueur ne permet encore de régler le jeu sur des chiffres. Il faut d'abord mesurer.

## La signature de la version 3 : un bastion qu'on manœuvre

Le joueur ne pose plus seulement des tours le long d'une route : il commande les fortifications.

- **Herses** sur les carrefours : on choisit la route que prend l'ennemi. Une route au moins reste
  toujours ouverte.
- **Écluses** : on inonde un fossé pour un temps (rechargement).
- **Quatre états** sur les ennemis, qui réagissent entre eux et avec les tours : *Trempé*,
  *Huilé*, *Gelé*, *Brisé* (armure fendue). Par exemple, trempé puis foudre : la chaîne d'éclairs
  porte plus loin et ne faiblit plus ; trempé puis givre : gelé net ; gelé puis boulet : armure
  brisée ; huilé puis feu : brasier.
- **Des branches au lieu de niveaux linéaires** : 8 tours, et au niveau 3 chacune choisit l'une de
  deux branches aux rôles distincts (contrôle, armure brisée, tueur de boss, économie), présentées
  comme des blasons.
- **Des ennemis à contrer** : le bélier enfonce les herses, le sapeur passe dessous, une escouade
  d'échelles franchit les remparts, un incendiaire met le feu à une tour (on l'éteint d'un
  toucher), un porte-pavois protège ceux qui le suivent.
- **Des routes qui changent en cours de partie**, annoncées une vague à l'avance : une brèche de
  sapeurs ouvre une entrée, l'ennemi jette un pont sur le fossé.
- **La Répétition** : avant une vague, le moteur simule la suivante sur une copie de la partie et
  montre les fuites prévues. Une fois par vague en Normal, sans limite en Facile, absente en
  Difficile.
- **Remparts** : quelques cases hautes et rares (+25 % de portée), sans calcul de ligne de vue.

## Décisions du 5 décembre 2026

| Sujet | Décision | Pourquoi |
|---|---|---|
| Signature | Herses et écluses avec les réactions d'états, pas de labyrinthes construits librement | Les routes restent l'ADN du jeu ; de grandes cibles se touchent bien sur téléphone ; pas d'abus de blocage ; le jeu s'éloigne de Kingdom Rush |
| Campagne | 30 niveaux faits à la main : les 10 chapitres, 3 niveaux chacun (on apprend, ça se complique, le boss) | La variété compte plus que le volume ; chaque niveau a une intention |
| Coopération et duel | Mis de côté pendant la refonte | Chaque nouvelle mécanique coûterait le double ; ils pourront revenir après la 3.3 |
| Son | Son produit (musique et bruitages en fichiers Opus et AAC), commandé à la session Quiet Orbit ; la commande est dans [docs/commande-son.md](docs/commande-son.md) | Playgama refuse le son synthétisé |
| Dépôt | `dev` créé au niveau de 2.1.0 (4bce74e), la chaîne de PR #6 à #13 et #15 marquée fusionnée | Garde l'historique complet |
| Sandbox Playgama | La garder avec la 2.2 avant le 4 janvier 2027 environ | Une version nouvelle avant la fin des 30 jours garde la page publiée |
| Pouvoirs | 5 au lieu de 10 | Les fortifications donnent déjà de quoi agir |
| Atelier | Des déblocages au lieu de bonus en pourcentage | Garder une puissance modeste et des enjeux |
| Plus tard | Mode roguelike « Expédition » (il recyclera le générateur de cartes actuel) ; pas de héros | Le héros coûte trop cher en animation |

## Décisions du 5 décembre 2026 (après-midi) : Bastion passe en 3D

| Sujet | Décision | Pourquoi |
|---|---|---|
| Rendu | **3D avec three.js** (WebGL2), à la place du canvas 2D | Choix du propriétaire, plutôt qu'une 2D en WebGL : le relief, l'eau du fossé, la lumière et les réactions entre états |
| Caméra | Fixe, de trois quarts, avec un zoom au pincement ou à la molette | Lisible, facile à toucher ; le zoom aide sur une petite fenêtre |
| Personnages | Animés : squelettes et clips (marche, coups, réactions, mort) | Choix du propriétaire, plutôt que des figurines rigides |
| Ligne visuelle | **La même que Catapulte Mania v7**, dont Bastion est la suite : monde réaliste (géométrie réelle, textures scannées CC0, ciel et lumière physiques), Fumivore pour les titres et le HUD, Mordrac qui industrialise son royaume à la vapeur (machines de fer riveté, cuivre, fumée), la gravure gardée pour les menus et les écrans d'histoire | Un seul royaume, une seule image ; les assets se partagent |
| Assets | Réutiliser ceux de Catapulte Mania v7 (unités réalistes déjà gréées et animées, textures, végétation, machines à vapeur) et partager ce que Bastion ajoute, par `private-assets/shared/` | « Payer une fois, réutiliser toujours » ; aucun crédit dépensé sans l'accord du propriétaire |
| Orientation | **Horizontale seulement sur téléphone** : tenu en portrait, un écran « Tournez votre téléphone » (lisible dès 320 × 568) met le jeu en pause ; le plancher de mise en page du combat devient 568 × 320. Tablettes et ordinateurs gardent les deux orientations, et la fenêtre carrée de Playgama (800 × 800) a sa mise en page | Comme Catapulte Mania : une caméra fixe de trois quarts sur un plateau en 16:9 serait minuscule en portrait. Android verrouille l'orientation en plein écran, iOS non : l'écran d'invite couvre les deux |
| Les défauts de mise en page de la 2.x | La fenêtre carrée et le téléphone à l'horizontale partent avec le nouvel écran de combat de la v3 | Le combat est entièrement redessiné en 3D |

### Ce que la 3D demande, et les garde-fous

- **Une foule animée sur un téléphone modeste.** Un niveau de tower defense montre des dizaines
  d'ennemis à la fois ; une unité réaliste de Catapulte Mania pèse jusqu'à 20 000 triangles. Il
  faut des versions légères (LOD, de l'ordre de 1 500 à 4 000 triangles en combat) et une
  animation de foule : clips cuits en texture (vertex animation textures) et instanciés, plutôt
  qu'un squelette calculé par ennemi.
- **La lumière cuite** autant que possible (la caméra est fixe), une seule ombre portée ou des
  ombres en disque, des textures compressées (KTX2) et des modèles compressés (meshopt).
- **Trois niveaux de qualité** qui se règlent seuls quand les images ralentissent ; cible basse :
  un Android de 4 Go à 30 images par seconde, haute : 60.
- **Lighthouse reste à 100** : l'écran titre reste en HTML, la 3D se charge par morceaux à
  l'entrée en combat ; son poids est mesuré à chaque version.
- **Les shaders préparés à l'avance**, un par image, avant que la scène ne s'affiche (leçon de
  Mesa : un programme se compile au premier dessin).
- **Sans WebGL2**, un écran clair le dit (WebKit et Chromium sans carte graphique gardent leurs
  tests) ; la 3D ne se replie pas en 2D.
- **Le moteur ne change pas de nature** : les règles restent sur leur grille et leurs routes,
  jouées sans écran par le robot ; la 3D n'est qu'un rendu. La hauteur (remparts) devient une
  donnée du niveau.
- **Licences** : clips Mixamo utilisables en jeu mais jamais redistribués bruts (seuls les
  fichiers cuits, copiés au build depuis `private-assets/`) ; textures CC0 notées dans les
  crédits ; nos générateurs Blender restent dans `private-sources/`.

## Versions

### 2.2 « Socle » (1 à 2 semaines)

- Branche `dev`, auto-merge et règle qui exige la CI sur `dev`.
- Contrôles ajoutés à la CI : lint, types (le JavaScript vérifié par `checkJs`), formatage, tests
  de bout en bout sous Chromium et WebKit (démarrage, une partie gagnée, balayage de 320 à
  2560 px sans défilement horizontal, réorganisation à 320 × 256).
- Les quatre risques relevés sur Playgama le 5 décembre : les défis qui défilent dans la zone de
  jeu à 800 × 800, le plateau trop petit sur un téléphone étroit à l'horizontale, le titre de
  l'onglet qui redevient celui du site, `level_started` envoyé au lieu de `level_resumed` après
  une seconde chance.
- Mesure du parcours niveau par niveau (lancé, gagné, perdu, abandonné, vague atteinte).
- Son produit branché s'il est prêt (sinon en 2.3).

**Terminé quand** la CI est verte avec les nouveaux contrôles, que le robot gagne en Facile et en
Normal, et que la Sandbox est mise à jour avant le 4 janvier 2027 environ, sur le feu vert du
propriétaire.

### Bible visuelle, maquette et prototype 3D (2 à 3 semaines)

- **La bible visuelle de Bastion**, prise dans celle de Catapulte Mania v7 : le bastion du
  chapitre 1 en Blender (remparts, herse, écluse et fossé, routes, tours), les tours du joueur et
  leurs branches, les machines de Mordrac, les ennemis, la palette par chapitre ; rendu à la
  caméra du jeu.
- **Budgets par niveau de qualité** mesurés : triangles, appels de dessin, mémoire, foule animée.
- **Maquette des écrans clés** : combat avec herses et écluses, choix d'une branche, aperçu de
  vague avec les changements de route, Répétition ; téléphone à l'horizontale d'abord (568 × 320),
  l'écran « Tournez votre téléphone » à 320 × 568, la fenêtre carrée, puis bureau, clair et sombre.
- **Prototype jouable en 3D** d'une carte : une herse, une écluse, deux réactions, une vague
  animée, le zoom ; mesuré sur un téléphone modeste.

**Terminé quand** le propriétaire a validé la bible et la maquette, et joué le prototype sur son
téléphone.

### 3.0 « Le bastion se défend » (5 à 7 semaines)

- **Socle 3D** : rendu three.js, trois niveaux de qualité, chaîne Blender vers glTF compressé,
  foule animée, chargement différé ; tests sans carte graphique et sous WebKit.
- Routes en réseau avec carrefours ; herses et écluses ; les quatre états et leurs réactions.
- Les 8 tours et leurs branches ; les nouveaux ennemis ; la Répétition.
- Chapitres 1 à 3 faits à la main (9 niveaux), avec une fiche d'intention par niveau.
- Le robot manœuvre les herses et gagne chaque niveau en Facile et en Normal sans la Répétition.
- Nouveau format de sauvegarde (`Game.SAVE_VERSION`), version majeure.

### 3.1 (3 à 4 semaines)

- Chapitres 4 à 7 ; brèches et ponts ; remparts.

### 3.2 (3 à 4 semaines)

- Chapitres 8 à 10 et Mordrac ; une musique par chapitre ; refonte de l'Atelier.

### 3.3 (environ 2 semaines)

- Finitions, relecture des traductions (français, anglais, indonésien).
- Niveaux d'accroche des portails, conçus en dernier, indépendants de la campagne.
- Versions des portails et examen comme le feraient leurs modérateurs.
- Publication sur le feu vert du propriétaire.

### Plus tard, en option

- Mode « Expédition » (roguelike).
- Retour de la coopération et du duel.

## Ce que Playgama demande désormais (lu le 5 décembre 2026)

- 3.3.2 : pas de son synthétisé dans le code.
- 3.2.1 : stockage par le Bridge uniquement (pas de `localStorage`).
- 1.5.2 : jamais la touche Échap.
- 3.4.2 : la langue vient seulement de `platform.language`.
- 1.4.7 : aucune indication de touche sur mobile ; 1.5.4 : aucune commande tactile sur ordinateur
  (selon `device.type`).
- 1.6.8 : une fenêtre carrée remplie.
- 3.1.3 : un tutoriel.
- Les publicités entre deux niveaux sont cadencées par le Bridge.

## Propriété intellectuelle

Examen du 5 décembre 2026 (analyse de risque, pas un avis juridique). Les mécaniques retenues
(herses, inondation, réactions entre éléments, branches, routes qui changent) sont libres. Le
risque vient de la somme des ressemblances avec Kingdom Rush ; la refonte les réduit, et en plus :

- le pouvoir « Renforts » change de nom ;
- le jeu ne démarre plus avec le quatuor archers, caserne, mage, artillerie ;
- aucun nom de réaction n'est repris d'un autre jeu ;
- chaque mot nouveau (états, blasons, ennemis, chapitres) est cherché comme titre de jeu avant
  d'entrer dans les traductions.

Aucune raison de consulter un avocat à ce stade (pas de mise en demeure, d'accord de licence ni de
revenus sur un store).

## Sources

- GameAnalytics, *The metrics behind successful tower defense games* (Sarah Impey, mis à jour le
  3 septembre 2026) : du temps pour préparer entre les vagues, des ennemis variés avec chacun sa
  faiblesse, des ressources limitées, et des combos entre tours ajoutés peu à peu.
  https://www.gameanalytics.com/blog/metrics-behind-successful-tower-defense-games
