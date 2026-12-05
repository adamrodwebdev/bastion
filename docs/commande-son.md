# Commande de son produit

Rédigée le 5 décembre 2026 pour la session Quiet Orbit, qui produit la musique et les bruitages.
Décision du propriétaire du même jour : Bastion passe à du **son produit**, livré en fichiers. Il
remplace le son synthétisé en direct dans le navigateur (`src/services/audio/`), que Playgama
refuse désormais (règle 3.3.2).

## Le monde à faire entendre

Un royaume médiéval assiégé : le duc Mordrac marche sur la capitale de la reine Ysolde. C'est le
même royaume que Catapulte Mania. Les instruments du jeu actuel donnent la couleur : vielle à roue
en bourdon, luth, flûte à bec, tambourin, chalemie, cors de guerre. Musique modale (dorien,
éolien).

- Rien qui rappelle la musique ou les sons d'un autre jeu de tower defense (Kingdom Rush en
  premier), ni un air connu.
- Le thème du menu actuel est électronique : il doit devenir médiéval, comme le reste.

## Lot 1, pour la version 2.2 (avant le 4 janvier 2027 environ)

Il remplace un par un les sons d'aujourd'hui, pour que la Sandbox reste acceptable.

### Musique

Chaque pièce est livrée en **quatre couches** (stems) de même longueur, qui bouclent ensemble. Le
jeu les ouvre et les ferme selon l'action :

| Couche | Intensité | Ce qu'elle porte |
|---|---|---|
| 0 | calme | bourdon, luth clairsemé, flûte douce (menus, préparation) |
| 1 | visée | le tambourin marque les temps |
| 2 | action | basse, luth en croches, tambour plus serré |
| 3 | sommet | contre-chant de chalemie, roulements |

| Pièce | Usage | Tempo et mode |
|---|---|---|
| Thème du menu | écran-titre, carte | 100 BPM, éolien (à refaire en médiéval) |
| Marche | chapitres 1, 2, 5, 7 | 96 BPM, dorien |
| Siège | chapitres 3, 4, 6, 8, 9 | 104,3478 BPM, éolien |
| Final | chapitre 10, Mordrac | 112,5 BPM, éolien harmonique |

Les tempos du Siège et du Final sont retouchés (104 et 112 aujourd'hui) pour que chaque mesure
tombe sur un nombre entier de blocs de 160 images à 48 kHz ; le jeu ne dépend d'aucun tempo. Les
boucles gardent une longueur musicale naturelle (8 ou 16 mesures), et **les quatre couches d'une
pièce ont exactement la même longueur**.

Plus trois courts motifs, qui jouent une seule fois : victoire, défaite, chute d'un boss.

### Bruitages

| Identifiant | Moment |
|---|---|
| `hit-archer` | une flèche touche |
| `hit-cannon` | un boulet explose |
| `hit-catapult` | une pierre de catapulte s'écrase |
| `hit-frost` | un orbe de givre touche |
| `hit-ballista` | un carreau de baliste touche |
| `hit-fire` | le feu du brasero touche |
| `hit-storm` | un éclair frappe |
| `hit-power` | un pouvoir touche |
| `kill` | un ennemi tombe |
| `bossDown` | un boss tombe |
| `build` | une tour est construite |
| `upgrade` | une tour est améliorée |
| `sell` | une tour est vendue (pièces) |
| `leak` | un ennemi passe la porte, une vie perdue |
| `horn` | une vague commence (cor de guerre de Mordrac) |
| `heal` | un prêtre soigne |
| `power-freeze` | pouvoir Gel |
| `power-meteor` | pouvoir Météores |
| `power-quake` | pouvoir Séisme |
| `power-wrath` | pouvoir Colère |
| `click` | bouton de l'interface |
| `error` | action refusée (pas assez d'or) |

Ces sons jouent souvent : le jeu limite leur cadence (un `kill` toutes les 60 ms au plus, un
`hit-` toutes les 70 ms) et le nouveau lecteur fera varier leur hauteur de ±1 demi-ton au plus
(taux de lecture entre 0,94 et 1,06). `kill`, `hit-archer` et `hit-cannon`, les plus fréquents,
viennent en 3 variantes ; les autres en une seule. Ils doivent rester courts (moins de 0,6 s, sauf
`horn`, `bossDown` et les pouvoirs) et ne pas fatiguer sur une partie de 10 minutes. Les sons de
coups et `kill` restent discrets ; les impacts lourds et le boss passent devant.

## Lot 2, pour la version 3 (à préciser après le prototype)

- **Une musique par chapitre**, 10 au total, toujours en quatre couches, plus un thème de Mordrac.
- **Fortifications** : herse qui tombe et qui se relève, écluse qui s'ouvre et l'eau qui monte,
  pont jeté par l'ennemi, brèche ouverte par les sapeurs.
- **Réactions entre états** : trempé, huilé, gelé net, armure brisée, chaîne d'éclairs dans l'eau,
  brasier.
- **Nouveaux ennemis** : bélier contre une herse, escouade d'échelles, incendiaire qui met le feu à
  une tour (et la tour qu'on éteint), porte-pavois.
- **Répétition** : un son discret pour la simulation de la vague.

La liste exacte suivra la maquette.

## Format de livraison

Le format des autres jeux de la maison (`.helpers/sound-design`, « Game-ready files ») :

- deux encodages de chaque fichier : Opus dans WebM (premier choix) et AAC en `.m4a` (repli,
  Safari) ;
- les boucles gardent leurs marges, et leurs longueurs sont des multiples de 160 images à
  48 kHz (boucles entières à 44,1 kHz) ;
- la musique fait environ −18 LUFS une fois les couches additionnées, sans dépasser −1 dBTP ;
- un `game-manifest.json` qui donne pour chaque fichier son identifiant, sa durée, son niveau et ses
  points de boucle ;
- le poids compte (portails web, téléphones) : au plus environ 1,2 Mo d'Opus par pièce (ses
  quatre couches ensemble), et au plus 400 Ko pour tous les bruitages et motifs du lot 1. La
  musique se charge une pièce à la fois, jamais au démarrage.

## Propriété et licences

- Chaque son nous appartient ou est sous une licence notée dans le dépôt. Un son venu d'ailleurs
  (banque de sons, enregistrement) demande d'abord l'accord du propriétaire, avec la source, la
  taille et la licence.
- Le dépôt de Bastion est **public**. Les fichiers sources et les masters restent dans un dépôt
  privé, avec leur historique daté. Le dépôt public ne reçoit que les fichiers encodés dont le
  jeu a besoin, ignorés par git et copiés au moment du build. Le build échoue clairement s'ils
  manquent. Une notice de licence les accompagne.
