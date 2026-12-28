# Bouge pas

Un jeu narratif pour téléphone, en français. Une partie dure environ 3 minutes.

Il est 23:47, la fête est finie. Ton téléphone est à 1 %. Deux personnes te disent où aller, et l'une des deux ment. Vérifier coûte de la batterie.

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

Ajouter `?nuit=A-hist` à l'adresse choisit la nuit. `A` : Léo dit vrai. `B` : Inès dit vrai. La suite est la piste fausse : `hist`, `photo`, `vocal`, `carte` ou `appel`.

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

- Les mots se changent librement. Les étiquettes `#from`, `#do` et `#key` relient le texte au code : ne pas les modifier.
- `#cost` est le prix en batterie. Un nouveau prix change l'équilibre du jeu, que `npm test` contrôle.
- `#caption` est le sous-titre d'un son. Il doit donner la même information que le son.
- Hors des parties `check_`, `explique_` et `fin_`, un texte ne doit jamais trahir qui ment.

Après chaque changement, lancer `npm test`, puis `npm run build && npm run e2e`. Certains tests citent des phrases du jeu : si l'une d'elles change, le test est à mettre à jour aussi.

## Limites connues

- Le jeu n'a jamais été essayé sur un vrai iPhone.
- Il n'a jamais été essayé avec un vrai lecteur d'écran.
- Les tests automatiques n'utilisent que Chromium. Firefox et Safari n'ont pas été vérifiés.
- Personne n'a encore écouté les sons. Ils sont tous sous-titrés.
- Les mots écrits sur le dessin de la carte ne grandissent pas avec la taille du texte. La légende, dessous, dit la même chose.

## Essai à cinq personnes

À faire avant de publier largement.

1. Réunir cinq personnes de 15 à 25 ans qui ne connaissent pas le jeu.
2. Chacune joue deux parties, sur son téléphone, sans aide ni explication.
3. Noter si elle relance une partie sans qu'on le lui demande.
4. À la fin, lui demander si elle a hésité entre Léo et Inès, et à quel moment.

Le jeu est réussi si au moins quatre personnes disent avoir hésité, et si au moins trois relancent une partie d'elles-mêmes.

## Licences

- Code, sons compris (le code les produit) : MIT, voir `LICENSE-CODE`.
- Dossier `story/` et tous les textes du jeu : [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr), voir `LICENSE-CONTENT`.
- Le jeu inclut [inkjs](https://github.com/y-lohse/inkjs), sous licence MIT, © 2017 inkle Ltd. et les contributeurs d'inkjs.
- Le jeu inclut la police [Patrick Hand](https://fontsource.org/fonts/patrick-hand), sous licence SIL Open Font License 1.1.

La construction copie ces quatre licences dans `dist/licences.txt`. La page d'accueil y mène : laisser ce fichier en ligne avec le jeu.
