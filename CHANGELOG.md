# Journal des versions

Toutes les modifications importantes du projet sont notées ici.

Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et les numéros de version suivent le [versionnage sémantique](https://semver.org/lang/fr/) :

- **MAJEUR** (2.0.0) : changement qui casse quelque chose, par exemple d'anciennes sauvegardes qui ne se chargent plus.
- **MINEUR** (1.1.0) : nouvelle fonctionnalité, comme un nouveau niveau, une nouvelle tour ou une nouvelle langue.
- **CORRECTIF** (1.0.1) : correction de bug ou réglage d'équilibrage.

## [Non publié]

### Ajouté

- **Version Playgama : mesurer où les joueurs s'arrêtent.** Les messages de niveau envoyés à la plateforme nomment le chapitre et le niveau. Un événement `level_outcome` dit comment chaque niveau se termine (gagné, perdu ou abandonné, la vague atteinte, les étoiles, le mode). Toutes les 30 secondes de jeu actif, un relevé de fluidité (images par seconde, images lentes) part aussi. La version du jeu est déclarée au SDK, pour classer ses rapports d'erreurs. Notre propre site n'envoie rien.
- Vérification des types du JavaScript par TypeScript (`npm run typecheck`, d'après les commentaires JSDoc), lancée par la CI.
- Contrôles de qualité : ESLint, Prettier (tout le code formaté une fois), et des parcours de bout en bout avec Playwright sous Chromium et WebKit, sur téléphone et ordinateur (premier niveau gagné, aucun défilement horizontal de 320 à 2560 pixels, réorganisation à 320 × 256). La CI les lance à chaque pull request.

### Corrigé

- Version Playgama : après une leçon ou un niveau quitté en cours, le niveau suivant s'annonçait comme une reprise (`level_resumed`) au lieu d'un départ (`level_started`).
- L'en-tête de l'accueil ne déborde plus entre 480 et 560 pixels de large (la page défilait sur le côté) : le nom du jeu laisse la place, le château reste le bouton d'accueil.
- Gagner sans rien vendre un niveau qui propose le défi « Sans regret » (15 niveaux, dont le 100) bloquait la fin du niveau : la victoire n'était pas enregistrée et le résultat ne s'affichait pas.

## [2.1.0] - 2026-12-05

### Ajouté

- **Version Playgama** (`npm run package:playgama`) avec le Playgama Bridge SDK v2 : publicités entre deux niveaux et vidéos facultatives, sauvegardes sur la plateforme, langue de la plateforme à chaque lancement, son et pause de la plateforme (y compris pendant les publicités qu'elle lance), messages de niveau. Aucune publicité n'est proposée quand un bloqueur est détecté. Le paquet contrôle les exigences de Playgama et de ses partenaires, et trois couvertures sont peintes par le moteur du jeu (`marketing/playgama/`).
- **Bouton son** dans l'en-tête, sur tous les écrans : coupe la musique et les bruitages, et s'en souvient.
- Réglage **Vibrations** (écran Réglages, partie « Son », sur les téléphones qui le permettent) : une courte vibration quand on construit, améliore ou vend une tour, lance une vague, utilise un pouvoir ou perd une vie.
- Le coût d'une construction ou d'une amélioration s'élève au-dessus de la tour (« −60 »), comme le gain d'une vente.
- Réglage **Animations** (écran Réglages, partie « Affichage ») : bannières entre les écrans, panneaux et effets de combat animés ; désactivé, il ne reste que de courts fondus. Quand l'appareil demande moins d'animations, le réglage reste coupé et le dit.
- **Refonte graphique complète**, toujours dessinée par le code (aucune image à télécharger) :
  - terrain peint pour chacun des 10 chapitres : herbe texturée, routes pavées, eau animée, arbres et rochers propres au décor ;
  - les 10 tours sont de vrais bâtiments, en bois au niveau 1, en pierre ensuite, avec des ornements dorés pour l'élite ; leurs parties bougent (l'archer vise, le canon recule, la catapulte lance, le cristal de givre flotte, les braseros brûlent, les drapeaux flottent) ;
  - les 18 ennemis et les soldats sont de vrais personnages animés : ils marchent, frappent et tombent ;
  - le camp de Mordrac marque l'entrée, la porte du château marque la sortie ;
  - mode sombre transformé en nuit, avec torches et lueurs ;
  - météo selon le chapitre : pollen, lucioles, poussière, brume, neige, feuilles, pluie et éclairs, cendres, oiseaux, pétales ;
  - sang, débris, fumée et braises ;
  - panorama animé sur l'écran d'accueil ;
  - icônes des tours et des ennemis redessinées dans toute l'interface.
- **Indonésien** (Bahasa Indonesia), en plus du français et de l'anglais. La langue est choisie automatiquement selon le navigateur, et peut être changée dans l'en-tête.
- **Écran Apprendre** pour les nouveaux joueurs :
  - 4 leçons guidées (Premiers pas, Bloquer la route, Vagues et pouvoirs, Connaître l'ennemi) avec Maître Gontran, un cercle doré sur les boutons à toucher et une case du plateau qui brille ;
  - 25 couronnes la première fois que chaque leçon est réussie ;
  - le guide du défenseur : règles, types de dégâts, fiches des tours, des ennemis et des pouvoirs, commandes à deux.
- Sur l'accueil, une carte « Nouveau dans le royaume ? » propose la première leçon tant que le joueur n'a pas commencé.
- Réglages **Sang** et **Particules** (écran Réglages, partie « Affichage »). Le sang est désactivé par défaut dans les versions CrazyGames et Poki.
- **Menu de construction radial** (grands écrans ; sur téléphone, le tiroir de construction le remplace) : toucher ou cliquer une case libre affiche autour d'elle les tours du niveau (de 2 à 10), dans l'ordre de la boutique, avec leur prix et l'aperçu de portée au survol. Les tours trop chères sont grisées. Toucher à nouveau la case ferme le menu. Sur un petit plateau qui ne peut pas contenir l'anneau, les tours s'alignent dans un bandeau le long d'un bord. La boutique reste disponible.
- **Drapeau d'appel** sur la première case de chaque route que prendra la prochaine vague : il lance la vague, et son anneau se vide avec le compte à rebours en affichant le bonus d'or de l'appel anticipé.
- **Version CrazyGames prête à soumettre** (`npm run package:crazygames`) : le SDK v3 se charge dans le `<head>` avant le jeu, le paquet contrôle les exigences mesurables du portail (taille, nombre de fichiers, chemins relatifs, aucun autre portail, aucune requête ni lien sortant, pas de bouton plein écran) et crée l'archive. Couvertures et vidéos d'aperçu (1080p paysage et portrait, 18 s, sans son) sont peintes et filmées par le moteur du jeu (`marketing/crazygames/kit.html`) ; textes de la fiche et contrôle de chaque exigence dans `marketing/crazygames/README.md`.
- **Défis du niveau à côté de la carte** (grand écran) : les trois défis facultatifs restent en vue pendant la partie, cochés quand ils sont déjà gagnés.
- **Chevrons sur les routes** avant chaque vague : ils défilent vers la porte le long des routes (et des couloirs aériens) que prendra la vague suivante. Ils restent immobiles si les animations sont réduites.

### Modifié

- Sur un écran en largeur, le plateau ne pivote plus en portrait (seuls les écrans tenus en hauteur le font pivoter).
- Sur un téléphone très étroit, le choix de la langue se réduit à son icône globe pour laisser la place au bouton son.
- **HUD sur la carte** : sur téléphone en portrait, les vies, l'or, la vague et les boutons forment un bandeau au-dessus de la carte ; sur les écrans plus grands (et les téléphones à l'horizontale), ce sont des plaques posées dans les coins de la carte, qui gagne la hauteur de l'ancienne ligne de HUD. La barre du boss est posée en haut de la carte.
- **Vagues en dents de scie** : la menace ne monte plus en ligne droite. Après la première vague, les vagues vont par trois (respiration ×0,8, montée ×1, pic ×1,2), et la dernière vague est renforcée (×1,15) pour rester le point culminant du niveau. Une vague qui présente un nouvel ennemi ne fait jamais de pic. Réglé avec le robot : les 100 niveaux restent gagnables en Facile et en Normal.
- Les écrans autres que l'accueil sont chargés à la demande : la première page reste rapide sur téléphone.
- Les langues sont chargées à la demande : seule celle du joueur est téléchargée.
- Images de présentation (`marketing/`, `public/og-image.png`) refaites avec les nouveaux graphismes.
- Nouveau thème musical des menus, aux sonorités futuristes : nappe de synthétiseur qui « respire » au rythme de la grosse caisse, arpèges avec écho, mélodie glissée, basse et batterie électroniques. Le morceau se construit en boucle de 16 mesures (introduction, partie rythmée, pause avec montée).
- **Interface en matières héraldiques**, peintes par le code au lancement (aucune image à télécharger), identique sur téléphone, tablette et grand écran :
  - parchemin pour lire : cartes, briefing en rouleau entre deux baguettes de bois, histoire, bulles de Maître Gontran, fenêtres ;
  - bois pour construire : boutique, tiroir de construction, panneau de la tour, onglets des chapitres, boutons secondaires ;
  - fer doré pour le cadre : en-tête, boutons ronds, plaques du HUD, bande des pouvoirs, messages ;
  - dorure pour l'action principale (Campagne, Défendre, Reprendre, Améliorer, Lancer la vague…) et pour ce qui est nouveau ou va être payé, toile de guède pour le choix fait ;
  - bords à l'encre et ombres franches : ce qu'on touche s'enfonce dans son ombre ;
  - le jour est un ciel de crépuscule, la nuit assombrit les matières.
- **Croix rouges** : toutes les croix qui ferment ou annulent (briefing, tiroir, panneau de la tour, détail de la vague, visée d'un pouvoir, bulles de Gontran, duel) sont des médaillons garance à croix crème, avec une cible de 48 px pour le doigt. Ailleurs, le rouge ne marque que ce qui ne se défait pas (vendre une tour, effacer la progression).
- **Écran d'accueil en écran-titre** : le panorama du royaume dans un cadre doré, qui dérive lentement ; le titre doré et encré, sur lequel un doux reflet doré glisse sans fin, sans à-coup ni éclat ; la devise sur un ruban de parchemin ; la campagne (ou la partie à reprendre) en grand bouton doré à blason ; Deux joueurs et Apprendre en planches de bois ; l'Atelier, les Succès et la Chronique en plaques de fer ; Maître Gontran pour les nouveaux venus. Ciel de crépuscule le jour, étoiles la nuit, et l'en-tête n'y est plus une barre. Sur grand écran, le titre et le menu à gauche, le panorama et Gontran à droite. Le pavé « Comment jouer » disparaît : l'écran Apprendre le remplace.
- **Carte de campagne** : un chapitre à la fois sur une vieille carte. Sa terre est peinte par le moteur du jeu (herbe, eaux, arbres et rochers de trois de ses niveaux), puis vieillie (sépia, lavis de parchemin, bords brûlés). Ses dix niveaux sont des médaillons sur une route à l'encre : guède quand le niveau est gagné (avec ses étoiles), doré et plus grand pour celui à jouer, pierre s'il est encore fermé, encre et crâne pour le boss. Le fanion du royaume flotte au-dessus du niveau à jouer, et la dernière étape se trace en or. Une bannière de guède nomme le chapitre ; flèches de bois, points et glissement du doigt changent de chapitre. Sur téléphone, la carte tient seule dans l'écran, sans défilement ni en-tête du site ; sur grand écran, la phrase du chapitre s'affiche sous sa bannière et les médaillons grandissent.
- **Animations et transitions** : une bannière de guède tombe sur l'écran pendant que le suivant se met en place, puis se relève (elle ne bloque jamais un appui) ; le briefing se déroule ; entrée de l'écran-titre (le cadre tombe, le titre se pose, le menu monte), médaillons de la carte qui apparaissent l'un après l'autre, chiffres du jeu (vies, or, vague) qui réagissent quand ils changent, tour qui bondit quand on l'améliore, pouvoir dont l'anneau doré s'allume quand il est de nouveau prêt, étoiles tamponnées en fin de niveau. Si l'appareil demande moins d'animations, ou si le réglage Animations est coupé, rien ne bouge et les écrans passent en court fondu.
- **Jeu sur téléphone, tenu droit ou à l'horizontale : tout au doigt, sur un seul écran qui ne défile jamais.** La carte prend toute la hauteur que laissent le bandeau du HUD et la bande des pouvoirs, et ne change plus de taille quand la barre d'adresse du navigateur apparaît. L'en-tête du site est masqué pendant la partie ; le bouton son passe dans le HUD.
  - **Tiroir de construction** à la place du menu radial : toucher une case libre ouvre les tours du niveau, posées sur la carte du côté opposé à la case (dans la colonne de droite à l'horizontale). Un premier appui sur une tour montre sa portée et son aperçu sur la case, un second la construit. À partir de cinq tours, la rangée se fait glisser au doigt ; une tour trop chère tremble.
  - **Panneau de la tour compact**, posé sur la carte sans cacher la tour : améliorer, changer de cible d'un appui, vendre en deux appuis (le second confirme).
  - **Vagues au drapeau** : plus de bouton de vague ; une pastille à côté du drapeau montre la prochaine vague, et la toucher en donne le détail. Quitter passe dans le menu pause.
  - **Pouvoirs en simple icône**, dans une bande sous la carte ; un pouvoir indisponible dit pourquoi, et viser un pouvoir affiche une bulle avec un bouton Annuler (les messages passent dessous).
  - Maître Gontran parle du drapeau et du tiroir, et ses bulles ne déplacent jamais la carte.
- **Combat sur grand écran aussi stable que sur téléphone** : Maître Gontran parle sur la carte, du côté opposé à la case en jeu, au lieu de la pousser vers le bas ; la barre de vague garde la même taille à chaque moment (le bouton reste centré, à la largeur de sa plus longue étiquette ; la prochaine vague s'affiche à côté en icônes et nombres, le nom au survol) ; la carte et la colonne de droite tiennent dans la fenêtre, donc la page ne défile plus pendant une partie : une boutique plus longue que la fenêtre défile seule.
- **Étoiles de fin de niveau** dessinées en or, avec un bord d'encre, une ombre franche et un halo : elles se détachent du parchemin (celle du milieu est plus grande).
- **Première partie en un clic** : tant qu'aucun niveau n'est gagné, le grand bouton doré de l'écran-titre devient « Jouer » et lance le niveau 1 avec Maître Gontran, sans passer par la carte, le prologue et le briefing ; le prologue s'ouvre au briefing suivant.
- Écran-titre des écrans bas en largeur (cadres de portail de 907×510 ou 821×462, téléphones à l'horizontale) : le titre et le menu à gauche, le panorama à droite, le bouton principal toujours en vue.
- Les textes qui s'affichent aussi à la souris ne disent plus « touchez » : « Choisissez une case libre près de la route », « Sélectionne une tour »… (« Touchez » reste sur le tiroir et le drapeau des écrans tactiles).
- **Échap n'est plus utilisé** (il appartient au navigateur et aux portails, qui s'en servent pour sortir du plein écran) : `P` met en pause, Retour arrière ou un clic droit sur la carte annulent la visée d'un pouvoir ou la sélection, et le clic droit n'ouvre plus le menu du navigateur sur le plateau.
- Les touches 1 à 0, et celles du duel (W A S D, Z X C…), sont lues par leur place sur le clavier : elles marchent aussi en AZERTY.
- Les légendes des touches (raccourcis de la boutique, barre d'espace) passent à 12 px, lisibles dans un cadre de portail.
- Le pied de page de notre site ne s'affiche plus sur les portails (CrazyGames, Poki, Playgama).
- **Barres de défilement aux couleurs du jeu** (souris et pavé tactile) : une tige dorée dans une rainure de la matière où elle se trouve (fer du cadre, parchemin, bois). Les téléphones gardent leur fine barre d'origine.
- **Le curseur dit ce qui se clique** : la flèche sur tout le contenu (titres, textes, plaques du HUD, bulles de Gontran), la main sur les seuls boutons, liens, listes et commandes, la barre de texte dans les champs, « interdit » sur une commande désactivée. Sur le plateau, la main n'apparaît que sur une case où un clic agit (une case libre où construire, une tour) et la flèche reste sur les routes, les rochers et l'eau ; le viseur reste quand on vise un pouvoir. Ces règles sont posées une seule fois au début de `main.css`.
- Les curseurs de volume vont de 0 à 100 % par pas de 5 %, et le pourcentage affiché à côté suit le curseur.
- **Version Playgama, selon les exigences relues le 5 décembre 2026** :
  - le jeu choisit seulement où une publicité trouve sa place (entre deux niveaux, jamais dans les deux premiers de la session) ; le Bridge décide seul de leur espacement, sans la pause de 3 minutes que le jeu y ajoutait ;
  - rien du jeu ne s'affiche avant que le Bridge soit prêt : le titre pré-affiché (en français) est retiré, la page démarre en anglais, et les matières de l'interface sont peintes après le Bridge ;
  - la barre de chargement du portail suit le chargement du jeu (`setGameLoadingProgress`) jusqu'à `game_ready`.
- Sur un écran tactile, les listes de touches du clavier (guide du défenseur, Réglages, touches du duel) ne s'affichent plus : on y joue au doigt.

### Corrigé

- Sur Playgama, quand le portail ne donnait aucune langue (ou une valeur illisible), le jeu prenait celle du navigateur ou le choix enregistré : c'est maintenant l'anglais, comme le demande la plateforme.
- Sur un petit téléphone à l'horizontale (568 × 320, 667 × 375), les boutons ronds du HUD (pause, vitesse, son, sauvegarde) recouvraient l'or et la vague, et la vague touchait le drapeau d'appel : ils forment maintenant une colonne au bord droit de la carte, et les plaques passent à la ligne avant elle.

- `?lang=constructor` ou `?lang=__proto__` dans l'adresse (et la même valeur glissée dans la liste des langues) affichait toutes les clés de traduction (« settings.title »…) à la place des textes.
- Un nom de joueur enregistré comme un objet (une sauvegarde abîmée ou modifiée) empêchait le jeu de démarrer : l'écran-titre restait figé.
- Une partie en cours abîmée ou modifiée pouvait geler le plateau (un niveau de tour vide arrêtait la boucle de jeu à chaque image), envoyer un ennemi droit à la porte (une distance écrite en texte), créer trois joueurs, des vies sans fin, deux tours sur une case ou une tour sur la route ; une partie sans ses vagues laissait l'accueil vide. Elle est maintenant relue en entier, champ par champ, et refusée si un seul ne convient pas : le niveau recommence, la campagne n'est pas touchée.
- Une progression d'une autre version, ou coupée en cours d'écriture, était remplacée par une progression vide dès qu'une histoire était lue ou un tutoriel vu ; sur Playgama, une sauvegarde que le portail n'avait pas pu charger aussi. Des réglages illisibles étaient remplacés dès que le portail donnait sa langue ou que le système passait en mode sombre.
- Les noms de joueurs gardaient les caractères invisibles et les inversions du sens d'écriture, et un nom trop long était coupé au lieu d'être refusé.
- Une touche au nom de `constructor` ou `toString` (un événement clavier fabriqué) envoyait le curseur du clavier sur une case inexistante, ou faisait planter le duel.
- Le robot de test acceptait `--from=abc` ou `--from=3 --to=2` sans jouer aucun niveau (et passait), lisait `--from=1e1` comme 10 et `--diff=hrad` comme Normal, et les exemples du README (`--from 40 --to 60`) ne jouaient que le niveau 1 : un argument mal écrit l'arrête maintenant avant qu'il ne joue (code 2).
- Quand le navigateur refusait d'enregistrer la partie en cours (stockage plein), « Reprendre » relançait une partie plus ancienne.
- L'interrupteur désactivé des animations montrait la main.

- Sur CrazyGames, la seconde chance et le doublement des couronnes proposaient une vidéo pendant le *Basic Launch*, où le portail refuse les publicités (le bouton ne faisait rien) : elles restent coupées jusqu'au *Full Launch*.
- Sur un clavier AZERTY, les touches 1 à 0 ne construisaient rien (il fallait Maj).
- Sur grand écran, l'annonce d'une vague faisait bouger la fenêtre : le bouton de vague se décalait de côté, la barre grandissait et une barre de défilement apparaissait puis disparaissait, ce qui pouvait redimensionner la carte.

- Le bouton **Améliorer** suit maintenant l'or réel : il se grise quand l'or manque et se réactive dès qu'il suffit. Après un achat, le niveau, le prix suivant et la valeur de revente se mettent à jour (ils restaient bloqués sur ceux du premier affichage). Même correction dans le mode Duel.

### Sécurité

- **Vite 6.4.6** (outil de build, absent du jeu livré) : corrige les failles du serveur de développement (GHSA-9jrq-w75r-8gcw, GHSA-rq7h-c2jc-7f22) et du `launch-editor` qu'il embarque (GHSA-587h-7wmj-h5pm, GHSA-r825-w8mm-5pxw, GHSA-698v-4r3x-3vcv). `npm audit` ne signale plus rien.
- **Ce qui vient de l'extérieur est lu à la porte** (règle du 9 novembre 2026) : sauvegardes et réglages, adresse (`?lang=`), langues du navigateur, valeurs des SDK de CrazyGames et de Playgama, messages du worker des textures, champs des réglages, touches du clavier, arguments du robot. Un nombre est un vrai nombre fini dans sa plage, un texte une chaîne nettoyée (caractères invisibles et inversions retirés) dont la longueur est bornée, un nom un élément de sa liste ; rien n'est converti, coupé ni deviné. Les lecteurs sont dans `src/core/input.js`, les limites dans une seule table (`src/core/limits.js`), la même que le `maxlength` du champ des noms.
- **Sauvegardes** : leur taille est vérifiée avant la lecture (progression 65 536 caractères, réglages 8 192, partie en cours 262 144, pour 18 286, 228 et 13 810 au plus plein), chaque champ est lu à part (un champ abîmé reprend sa valeur par défaut, les autres restent), et la partie en cours est relue en entier. Une sauvegarde illisible est gardée : seul un progrès du joueur (un niveau gagné, un achat, un réglage choisi) la remplace, jamais ce que le jeu note seul. Le jeu n'écrit jamais une partie qu'il ne pourrait pas relire.
- **Tests unitaires** (`npm run test:unit`, aussi en CI) : 412 tests sous `node:test`, dont les 113 des lecteurs partagés et une table d'entrées hostiles par porte (sauvegardes falsifiées et anciennes, adresse, portails, touches, champs, script du thème, robot).

### Compatibilité

- Toutes les sauvegardes déjà écrites se chargent : progression des versions 1 et 2, réglages de la 1.0 à aujourd'hui, partie en cours de la version 2. Une partie en cours de la version 1 reste ignorée, comme avant.

### Mise en ligne

- Version Playgama publiée dans le bac à sable (Sandbox) de Playgama : https://playgama.ai/play/4f2wgyuhvp.

## [2.0.0] - 2026-10-05

Bastion change de dimension : le jeu rejoint le royaume de Catapulte Mania et devient une vraie campagne.

### Ajouté

- **Campagne de 100 niveaux** en 10 chapitres, chacun avec son décor, ses routes et son boss. Certains niveaux ont plusieurs routes ou des rivières.
- **Histoire** : un prologue, un épisode par chapitre et un épilogue, avec la reine Ysolde, le vieux roi Aubert, Maître Gontran et le duc Mordrac. Une réplique de briefing pour chacun des 100 niveaux. Écran « Chronique » pour relire les épisodes.
- **10 tours** (7 nouvelles : Caserne, Baliste, Tour de guet, Trésorerie, Catapulte, Brasero et Tour d'orage ; le Laser disparaît) avec 4 types de dégâts (physique, feu, magie, pur) et une **version d'élite** par tour.
- **18 ennemis** (13 nouveaux) : volants, invisibles, soigneurs, sapeurs, golems, béliers, nécromanciens, tours de siège, champions et le duc Mordrac.
- **10 pouvoirs** à chronomètre (7 nouveaux ; la Surcharge disparaît). Avant chaque niveau, on choisit ceux que l'on emporte.
- **300 succès** : 3 défis par niveau, dans 19 familles différentes.
- **Atelier** : améliorations permanentes achetées avec des couronnes gagnées en jouant (victoires, étoiles, défis).
- **Deux joueurs sur le même écran** : campagne en **coopération** (100 niveaux, sa propre progression) et **duel** en écran partagé sur 8 arènes.
- **Aide pas à pas** dans les premiers niveaux et à chaque nouvelle tour ou nouveau pouvoir.
- Appel anticipé des vagues, avec de l'or en bonus.
- **Musique et bruitages** générés par le navigateur, avec réglage du volume.
- Versions pour **CrazyGames** et **Poki** (`npm run build:crazygames`, `npm run build:poki`), avec publicités facultatives (revivre, doubler les couronnes).
- Content-Security-Policy stricte ajoutée au moment du build.
- Vérification automatique des traductions (`npm run check:i18n`).

### Modifié

- Nouvelle direction artistique « bannière héraldique » commune avec Catapulte Mania, en clair comme en sombre.
- Le robot de test joue désormais les 100 niveaux, dans les 3 difficultés.

### Compatibilité

- Les sauvegardes de la version 1 sont converties automatiquement. Une partie en cours de la version 1 ne peut pas être reprise.

### Mise en ligne

- Mise en ligne sur Netlify (https://bastion-tower-defense.netlify.app), avec déploiement automatique à chaque push sur `main`.
- En-têtes de cache et de sécurité (`netlify.toml`).

### Amélioré

- Sur téléphone en mode portrait, la boutique de tours tient sur une seule ligne : le plateau, la boutique et le bouton de vague sont visibles sans faire défiler l'écran.

## [1.0.0] - 2026-10-01

Première version.

### Ajouté

- Moteur de jeu en JavaScript orienté objet, indépendant de Vue (`src/core`).
- 6 niveaux de difficulté croissante, avec des vagues générées automatiquement.
- 4 tours (Archer, Canon, Givre, Laser), chacune avec 3 niveaux et 3 modes de ciblage.
- 5 types d'ennemis : fantassin, coureur, blindé, soigneur et boss.
- 4 pouvoirs spéciaux à chronomètre, débloqués en finissant les niveaux 1 à 4.
- 3 difficultés : Facile, Normal, Difficile.
- Sauvegarde dans le localStorage : progression, réglages et partie en cours.
- Traduction en français et en anglais, avec détection de la langue du navigateur.
- Mode clair, mode sombre ou réglage automatique selon le système.
- Interface adaptée au téléphone, à la tablette et à l'ordinateur. Le plateau pivote en mode portrait.
- Commandes au clavier et prise en charge des lecteurs d'écran.
- SEO : balises meta, Open Graph, données structurées, sitemap, robots.txt et manifest.
- Test automatique d'équilibrage (`npm test`).

[Non publié]: https://github.com/adamrodwebdev/bastion/compare/v2.1.0...HEAD
[2.1.0]: https://github.com/adamrodwebdev/bastion/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/adamrodwebdev/bastion/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/adamrodwebdev/bastion/releases/tag/v1.0.0
