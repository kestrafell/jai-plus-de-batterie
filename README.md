# Bouge pas

Un jeu narratif pour téléphone, en français. Une partie dure moins de 8 minutes.

Il est 23:47, la fête est finie. Ton téléphone est à 1 %. Deux personnes te disent où aller. L'une ment. Tout coûte de la batterie, et il n'y en a pas assez pour tout faire.

## Les règles

1. **Écouter.** Léo et Inès écrivent. Certaines phrases ne viennent que si on pose la question.
2. **Vérifier.** L'historique, la photo, le vocal et la carte donnent des faits, sans commentaire.
3. **Accuser.** « Ça ne colle pas » envoie à une personne une de ses phrases et un fait trouvé. Parmi les phrases qu'on peut leur renvoyer, une seule est fausse, et un seul fait la contredit. Attention, chacun a aussi un détail bizarre, mais vrai. On ne peut les accuser qu'une fois chacun.
4. **Partir.** Il y a cinq fins. La fin montre ce qui ne collait pas quand la preuve est faite, sauf si on a rejoint le menteur.

Le jeu ne dit jamais qu'une preuve est trouvée. Il y a 2 304 nuits, tirées avec la même chance.

Le jeu tourne dans le navigateur. Il n'a ni compte, ni serveur, ni collecte de données. Après une première visite, il fonctionne sans réseau.

## Lancer

Il faut Node 22.12 ou plus récent.

```sh
npm install
npm run dev
```

Pour essayer la version à publier :

```sh
npm run build
npm run preview
```

Ouvrir `dist/index.html` par un double clic ne marche pas : il faut passer par un serveur.

## Tester

```sh
npm test
npm run check
npm run build && npm run e2e
```

- `npm test` vérifie les règles, les textes et l'équilibre du jeu.
- `npm run check` vérifie les types. Il compile d'abord `story/nuit.ink`, sans quoi `npx tsc -p .` échoue sur une copie neuve.
- `npm run e2e` joue dans Chromium la version construite dans `dist/`. Il demande Playwright et son navigateur, installés à part : ils ne font pas partie des dépendances du projet.
- `npm run e2e access` ne lance que les tests d'accessibilité et de jeu sans réseau.

Ajouter `?nuit=B-L1-L3-I2-121212` à l'adresse choisit la nuit. Dans l'ordre :

- qui dit vrai : `A` pour Léo, `B` pour Inès ;
- la phrase fausse, dite par l'autre : `L1`, `L2` ou `L3` pour Léo, `I1`, `I2` ou `I3` pour Inès ;
- le détail bizarre du menteur, puis celui de l'autre ;
- la version de chaque phrase, `1` ou `2`, dans l'ordre L1 L2 L3 I1 I2 I3.

Une nuit impossible est ignorée : le jeu en tire une au hasard.

## Publier

1. `npm run build`
2. Déposer tout le contenu de `dist/` chez un hébergeur de fichiers statiques, à la racine ou dans un sous-dossier.

Le jeu sans réseau demande une adresse en `https`. Il demande aussi que l'hébergeur serve les fichiers tels quels : s'il les modifie, le jeu marche, mais seulement en ligne.

Pour une mise à jour, déposer d'abord le dossier `assets/`, puis le reste, et `index.html` en dernier. Un joueur qui a déjà le jeu voit la nouvelle version à son prochain chargement avec du réseau. Une partie en cours n'est pas touchée. Si le réseau manque, échoue ou met plus de 3 secondes à répondre, le jeu démarre avec la dernière version gardée en entier sur l'appareil.

Tous les dessins sont dans `src/ui/art.ts`, et ce qu'ils partagent (trait, queue de bulle, case) dans `src/ui/parts.ts`. Pendant la partie, les deux visages ont exactement les mêmes yeux et la même bouche : un dessin ne doit jamais trahir qui ment.

Les icônes PNG viennent de `public/icon.svg`. Après un changement du dessin : `node tools/icons.mjs` (avec Playwright).

## Changer les textes

Les messages, les choix, les prix et les fins sont dans `story/nuit.ink`, au format [Ink](https://github.com/inkle/ink). Les textes de l'interface (accueil, réglages, noms des écrans, titres des fins) sont dans `src/ui/`.

Dans `story/nuit.ink` :

- Les mots se changent librement. Les étiquettes `#from`, `#do`, `#key`, `#phrase` et `#fact` relient le texte au code : ne pas les modifier.
- `#cost` est le prix en batterie. Un nouveau prix change l'équilibre du jeu, que `npm test` contrôle.
- `#caption` est le sous-titre d'un son. Il doit donner la même information que le son. Ses mots choisissent les sons dans `src/ui/sound.ts`.
- `#phrase` marque ce qu'on peut accuser, `#fact` ce qu'on peut opposer. L'écran d'accusation recopie ces lignes : elles doivent se comprendre seules.
- Le fait qui contredit une version d'une phrase est mot pour mot celui qui colle à l'autre version. Sans cela, un fait lu seul donnerait la réponse.
- Hors des parties `esquive_`, `explique_`, `accord_`, `rapport_` et `fin_`, un texte ne doit jamais trahir qui ment.
- Le dessin de la carte lit les faits `niveau`, `position` et `arret` (`readPlan` dans `src/ui/map.ts`). Si leur tournure change, l'adapter.

### Ajouter un point

Un point est une phrase et le fait qui la vérifie.

1. Dans `story/nuit.ink` : les variables `v_` et `e_` du point, sa phrase en deux versions avec `#phrase:`, son fait dans une partie `check_` avec `#fact:`, en trois états (`ok`, `odd`, `lie`), puis ses réponses `esquive_` et `explique_`.
2. Dans `src/game/rules.ts` : le point dans `PointId`, le fait dans `FACTS`, `LYING_FACTS` et, s'il diffère, `ODD_FACTS`.
3. Dans `src/game/night.ts` : le point dans la liste de sa personne. Le nombre de nuits change, et le code de `?nuit=` a un chiffre de plus.
4. Vérifier que le nouveau fait ne contredit aucune autre phrase, puis lancer les tests.

Après chaque changement, lancer `npm test`, puis `npm run build && npm run e2e`. Certains tests citent des phrases du jeu : si l'une d'elles change, le test est à mettre à jour aussi.

## Limites connues

- Le jeu n'a jamais été essayé sur un vrai iPhone.
- Il n'a jamais été essayé avec un vrai lecteur d'écran.
- Les tests automatiques n'utilisent que Chromium. Firefox et Safari n'ont pas été vérifiés.
- Personne n'a encore écouté les sons. Ils sont tous sous-titrés.
- Les mots écrits sur le dessin de la carte ne grandissent pas avec la taille du texte. Le texte, dessous, dit la même chose.

## Essai à cinq personnes

À faire avant de publier largement.

1. Réunir cinq personnes de 15 à 25 ans qui ne connaissent pas le jeu.
2. Chacune joue deux parties, sur son téléphone, sans aide ni explication.
3. Noter si elle relance une partie sans qu'on le lui demande.
4. À la fin, lui demander si elle a hésité entre Léo et Inès, et quelle phrase était fausse.

Le jeu est réussi si au moins quatre personnes disent avoir hésité, si la moitié au moins sait dire quelle phrase était fausse, et si au moins trois relancent une partie d'elles-mêmes.

## Licences

- Code, sons compris (le code les produit) : MIT, voir `LICENSE-CODE`.
- Dossier `story/` et tous les textes du jeu : [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr), voir `LICENSE-CONTENT`.
- Le jeu inclut [inkjs](https://github.com/y-lohse/inkjs), sous licence MIT, © 2017 inkle Ltd. et les contributeurs d'inkjs.
- Le jeu inclut la police [Patrick Hand](https://fontsource.org/fonts/patrick-hand), sous licence SIL Open Font License 1.1.

La construction copie ces quatre licences dans `dist/licences.txt`. La page d'accueil y mène : laisser ce fichier en ligne avec le jeu.
