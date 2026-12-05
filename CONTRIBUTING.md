# Contribuer au projet

Ce guide explique comment travailler sur Bastion à plusieurs sans se marcher dessus.

## Les branches

- `main` est la version en ligne : Netlify publie chaque envoi sur `main`. On n'y touche que pour publier, à la demande du propriétaire, en y fusionnant `dev`.
- `dev` reçoit tout le travail. On n'écrit jamais directement dessus non plus : une règle du dépôt exige que la CI soit verte.
- Pour chaque tâche, créez une branche à partir de `dev` :

| Type de travail | Nom de branche |
|---|---|
| Nouvelle fonctionnalité | `feat/nom-court` (ex. `feat/tour-poison`) |
| Correction de bug | `fix/nom-court` (ex. `fix/sauvegarde-safari`) |
| Documentation | `docs/nom-court` |
| Nettoyage du code sans changement visible | `refactor/nom-court` |

Quand la tâche est terminée, ouvrez une **pull request** vers `dev`. Elle se fusionne d'elle-même (auto-merge) dès que la CI est verte.

Publier, c'est fusionner `dev` dans `main`, et seulement quand le propriétaire le demande :

```bash
git switch main && git merge --ff-only dev && git push origin main && git switch dev
```

Le travail prévu est décrit dans [ROADMAP.md](ROADMAP.md).

## Les messages de commit

On suit la convention [Conventional Commits](https://www.conventionalcommits.org/fr/). Un message commence par un type, suivi d'une courte phrase :

```
type(zone): ce que fait le commit
```

| Type | Quand l'utiliser |
|---|---|
| `feat` | Nouvelle fonctionnalité |
| `fix` | Correction de bug |
| `docs` | Documentation seulement |
| `style` | Mise en forme du code, sans changement de comportement |
| `refactor` | Réorganisation du code, sans changement de comportement |
| `perf` | Amélioration des performances |
| `test` | Ajout ou modification de tests |
| `chore` | Configuration, dépendances, outillage |

La zone est facultative : `core`, `ui`, `i18n`, `save`, `seo`…

Exemples :

```
feat(core): ajoute la tour Poison
fix(save): la partie ne se chargeait pas après une mise à jour
docs: explique comment ajouter une langue
```

## Les versions

1. Pendant le développement, notez chaque changement visible dans la section **[Non publié]** de [CHANGELOG.md](CHANGELOG.md).
2. Pour publier une version :
   - choisissez le nouveau numéro (voir les règles en haut du CHANGELOG) ;
   - renommez la section **[Non publié]** avec ce numéro et la date ;
   - mettez à jour `version` dans `package.json` ;
   - faites un commit `chore(release): v1.1.0` ;
   - créez un tag : `git tag -a v1.1.0 -m "v1.1.0"` puis `git push --follow-tags` (ou créez la « Release » directement depuis la page GitHub du dépôt, qui crée le tag pour vous).

**Attention aux sauvegardes.** Si vous changez la forme des données sauvegardées, augmentez `Game.SAVE_VERSION` dans `src/core/Game.js`. Les anciennes parties seront alors ignorées au lieu de faire planter le jeu. Ce type de changement compte comme une version **majeure**. Un champ ajouté à la partie en cours se lit aussi dans `src/core/GameSnapshot.js` (les tests le rappellent), et toute sauvegarde déjà écrite doit continuer à se charger : ajoutez son format aux tests de `tests/saves.test.mjs`.

## Avant d'ouvrir une pull request

- [ ] `npm run lint` ne signale ni erreur ni avertissement, `npm run typecheck` aucune erreur de types, et `npm run format:check` passe (sinon `npm run format`).
- [ ] `npm run build` fonctionne sans erreur.
- [ ] `npm run e2e` passe : les parcours de bout en bout sur le build (`npm run build` d'abord). En local, au moins Chromium (`npx playwright test --project=chromium-desktop --project=chromium-phone`), et WebKit aussi quand l'affichage change. Les navigateurs de Playwright s'installent une fois avec `npx playwright install chromium webkit`.
- [ ] `npm test` termine sans erreur, et les 100 niveaux restent gagnables en Facile et en Normal.
- [ ] `npm run test:unit` passe (tests unitaires des données lues à la porte, deux à la fois au plus).
- [ ] `npm run check:i18n` ne signale aucun texte manquant.
- [ ] Le jeu a été testé sur un écran de téléphone (outils de développement du navigateur) et en mode sombre.
- [ ] Si le changement touche le mode à deux joueurs, il a été testé en coopération **et** en duel.
- [ ] Les nouveaux textes sont traduits dans **tous** les fichiers de `src/locales/`, avec les mêmes clés.
- [ ] Les nouveaux fichiers commencent par un commentaire `@file` qui explique leur rôle.
- [ ] Les méthodes publiques ont un commentaire JSDoc (`@param`, `@returns`) : TypeScript les vérifie (`checkJs`, sans mode strict pour l'instant ; les tests unitaires restent hors de la vérification, leurs entrées hostiles passent exprès de mauvais types).
- [ ] Le CHANGELOG est à jour.

**Vérification automatique (CI).** À chaque pull request et à chaque envoi sur `main` ou `dev`, GitHub Actions
([.github/workflows/ci.yml](.github/workflows/ci.yml)) installe le projet sous Node 20 (la version des
builds Netlify) et Node 24, puis lance le lint, la vérification des types et le formatage, les builds (site, CrazyGames, Poki, et Playgama avec les contrôles de son paquet), `npm run check:i18n`,
`npm run test:unit`, `npm test` et la campagne en Facile (`node scripts/simulate.mjs --diff=easy`). Un troisième job joue les parcours
de bout en bout sous Chromium et WebKit, téléphone et ordinateur, dans l'image officielle de Playwright. Le résultat s'affiche en bas
de la pull request. Les deux vérifications sont **obligatoires** : `main` et `dev` sont protégées, et une pull request
ne peut pas y être fusionnée tant qu'elles ne sont pas au vert (les administrateurs du dépôt peuvent passer
outre en cas d'urgence). Les tests sur téléphone, en mode sombre et à deux restent à faire à la main.

## Règles de code

- **Langue** : le code et les commentaires sont en anglais. Les textes affichés au joueur sont dans `src/locales/`, jamais écrits en dur dans les composants.
- **Le moteur reste indépendant** : rien dans `src/core/` ne doit importer Vue ni manipuler le DOM. Seul `Renderer.js` dessine, sur un canvas qu'on lui fournit.
- **Ajouter une tour, un ennemi ou un pouvoir** : créez une sous-classe (`Tower`, `Enemy` ou `Power`), enregistrez-la dans la fabrique correspondante, indiquez son niveau d'apparition dans `src/core/config/unlocks.js`, puis ajoutez ses textes dans les traductions. Lancez ensuite `npm test` : le robot dira si la campagne reste gagnable.
- **Le hasard est contrôlé** : utilisez toujours `game.random()` (ou `SeededRandom`) et jamais `Math.random()` pour les règles du jeu (seuls les effets visuels peuvent s'en servir). Ainsi, un niveau se joue toujours de la même façon, ce qui permet de le tester.
- **Publicités** : tout le code des portails est dans `src/services/ads/`. Le reste du jeu ne parle qu'à l'interface `AdService`, qui ne fait rien sur notre site.
- **Ce qui vient de l'extérieur est lu à la porte** (règle du 9 novembre 2026) : sauvegardes et réglages, adresse (`?lang=`), navigateur, valeurs des SDK des portails, messages du worker, champs et touches. Chaque valeur passe un lecteur de `src/core/input.js` : un nombre est un vrai nombre fini dans sa plage (jamais `parseInt`, `parseFloat`, `Number(x)` ni `+x`), un texte une chaîne nettoyée dont la longueur maximale vient de la table `TEXT_LIMITS` (`src/core/limits.js`, la même valeur que le `maxlength` du champ), un nom un élément de sa liste, lu dans une `Map` ou parmi les champs propres d'un objet (jamais `objet[clé]` avec une clé venue de dehors). Ce qui ne convient pas est refusé, jamais converti ni coupé. Chaque lecteur a sa table d'entrées hostiles dans `tests/`.
- **Le curseur dit ce qui se clique** : la flèche sur le contenu, la main sur les seuls éléments cliquables, la barre de texte dans les champs. Ces règles sont posées une seule fois au début de `src/styles/main.css` ; n'ajoutez pas de `cursor: pointer` ailleurs (un test le vérifie). Le plateau ne montre la main que sur une case où un clic agit.
- **Mise en forme** : 2 espaces, guillemets simples, point-virgule, 120 caractères par ligne au maximum. Prettier l'applique (`npm run format`) et la CI le vérifie ; le fichier `.editorconfig` règle votre éditeur. Le commit qui a tout formaté est ignoré par `git blame` (`git config blame.ignoreRevsFile .git-blame-ignore-revs`).

## Version de démonstration

`npm run build:standalone` crée le dossier `standalone/`, une version qui fonctionne sans Vite (Vue est chargé depuis un CDN). Elle sert uniquement aux démos rapides. Pour la mise en ligne, utilisez toujours `npm run build`.
