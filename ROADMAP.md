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

### Maquette et prototype (3 à 5 jours)

- Maquette des écrans clés : combat avec herses et écluses, choix d'une branche, aperçu de vague
  avec les changements de route, Répétition. Téléphone 320 × 568 d'abord, puis bureau, clair et
  sombre.
- Prototype jouable d'une carte : une herse, une écluse, deux réactions.

**Terminé quand** le propriétaire l'a joué sur son téléphone et a tranché.

### 3.0 « Le bastion se défend » (3 à 4 semaines)

- Routes en réseau avec carrefours ; herses et écluses ; les quatre états et leurs réactions.
- Les 8 tours et leurs branches ; les nouveaux ennemis ; la Répétition.
- Chapitres 1 à 3 faits à la main (9 niveaux), avec une fiche d'intention par niveau.
- Le robot manœuvre les herses et gagne chaque niveau en Facile et en Normal sans la Répétition.
- Nouveau format de sauvegarde (`Game.SAVE_VERSION`), version majeure.

### 3.1 (2 à 3 semaines)

- Chapitres 4 à 7 ; brèches et ponts ; remparts.

### 3.2 (2 à 3 semaines)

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
