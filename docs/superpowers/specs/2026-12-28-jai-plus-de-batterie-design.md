# J'ai plus de batterie : document de conception

Version 1, 28 décembre 2026. Statut : validé le 28 décembre 2026.
Les choix marqués **[proposé]** ont été proposés pendant la conception et acceptés avec le document.

## 1. Intention

Il est 23:47, la fête est finie. Ton téléphone est à 1 %. Deux personnes te disent où aller, et l'une des deux ment. Vérifier coûte de la batterie.

La question du jeu : **à qui faire confiance quand vérifier coûte cher ?**
Le mensonge est le sujet. La batterie est la contrainte.

**Pourquoi ce centre :** la batterie qui sert de minuteur existe déjà (LOW BATTERY, The Last Battery, JACK: 1 % BATTERY). Ces jeux jouent l'horreur ou le thriller. Celui-ci joue le doute et la comédie grinçante d'une fin de soirée.

**Public :** 15 à 25 ans, sur téléphone, en français.

**But supposé [proposé] :** publier un jeu court, complet et marquant. Une plateforme de packs viendra ensuite si le jeu plaît.

## 2. Objectifs et limites

**Objectifs**
- Une partie dure environ 3 minutes et se lance depuis un simple lien.
- Chaque mensonge peut être démasqué avec ce que le joueur a sous les yeux.
- Une deuxième partie reste intéressante quand on connaît la première.

**Hors de la version 1**
- Packs communautaires, traductions, F-Droid, applications Android et iOS.
- Lampe torche, mode Panique, vibrations obligatoires.
- Compte, serveur, statistiques, collecte de données.

**Ce qui serait un échec**
- Une bonne fin obtenue surtout par chance, sans que le jeu le dise.
- Un choix gagnant à tous les coups, comme le mode Éco de la première scène.
- Une vraie menace d'agression. L'imposteur est un arnaqueur, il veut 4,90 €.
- Une fausse interface qu'on pourrait prendre pour une vraie alerte du téléphone.

## 3. La nuit

Il est 23:47, à la sortie d'une fête de campus. Une seconde réelle vaut cinq secondes dans le jeu. Une partie dure environ 3 minutes. À 5 minutes réelles, soit 00:12, les contacts abandonnent et la nuit s'arrête.

| Contact | Qui c'est | Où il t'envoie |
|---|---|---|
| **Léo** | L'ami avec qui tu es venu | Le parking : « Je suis en bas du parking, bouge pas. » |
| **Inès** | Numéro inconnu, dit t'avoir rencontré ce soir | L'arrêt Observatoire |
| **Nuit+** | L'assistant automatique des transports, sûr de lui, souvent à côté | Nulle part. Il affirme toujours que le bus N4 circule |

### Deux vérités [proposé]

À chaque partie, le jeu tire l'une des deux à pile ou face. Les premiers messages sont identiques et ne contiennent aucun indice.

- **Vérité A :** Léo est bien Léo. « Inès » est un robot. À l'arrêt, un faux VTC réclame 4,90 € de réservation.
- **Vérité B :** quelqu'un a volé le téléphone de Léo et écrit à sa place. Au parking, il n'y a personne, juste un papier sur la barrière : « 4,90 € pour ouvrir ». Inès est réelle, et le N4 circule.

### Les cinq vérifications

Chacune s'utilise une fois par partie et accuse l'un des deux contacts. **Sur les cinq, une seule se trompe.** Deux pistes qui concordent forment donc une preuve. Une piste seule reste un pari. La page d'entrée donne cette règle au joueur.

| Vérification | Coût | En Éco | Risque d'erreur | Pointe vers A | Pointe vers B |
|---|---|---|---|---|---|
| Relire l'historique de Léo | 3 | oui | 40 % | À 23:31 et 23:40, il te cherchait et t'appelait « chef », comme chaque fois | À 23:31 et 23:40, il te cherchait sans écrire « chef », pour la première fois |
| Ouvrir la photo d'Inès | 8 | non | 20 % | Le logo d'un VTC dans un coin | Le bracelet de la fête, à la bonne couleur |
| Écouter le vocal de Léo | 10 | non | 20 % | Écho de parking, son rire habituel | Le même klaxon que dans un vieux vocal |
| Ouvrir la carte | 15 | non | 10 % | Le point de Léo bouge dans le parking | Le point de Léo n'a pas bougé depuis trois heures |
| Appeler Léo | 20 | non | 10 % | Il décroche tout de suite, essoufflé, puis ça coupe | Appel refusé, puis « peux pas parler » |

Le jeu tire la piste fausse selon ces risques, dont le total fait 100 %. Elle affiche alors le texte de l'autre colonne. L'écran de fin l'explique :

| Piste fausse | En vérité A | En vérité B |
|---|---|---|
| Historique | Léo a trop bu pour écrire « chef » | Le voleur a relu les anciens messages |
| Photo | Le robot a repris une photo publique de la fête | Inès a envoyé une capture avec une pub dessus |
| Vocal | La même alarme de voiture sonne chaque soir | Le voleur a renvoyé un vieux vocal |
| Carte | Le GPS de Léo est figé | Le voleur marche dans le parking |
| Appel | Léo n'a presque plus de réseau | Le voleur souffle et ne dit rien |

Tout indice sonore a un sous-titre qui donne la même information, par exemple « [klaxon, deux coups brefs] ».

## 4. Règles

### Batterie

L'écran affiche « 1 % » du début à la fin. Une barre fine en dessous montre la vraie réserve, de 100 à 0.

| Dépense | Coût |
|---|---|
| Temps qui passe, mode normal | 0,35 par seconde |
| Temps qui passe, mode Éco | 0,15 par seconde |
| Répondre à un message | 5 |
| Ouvrir une notification Nuit+ ou une pub | 2 |
| Quitter le mode Éco | 4 |
| Partir vers un lieu | 20 |

Le prix figure sur chaque bouton avant l'appui. Lire un message reçu et passer en Éco sont gratuits.

En mode normal, le temps seul vide la batterie en 4 min 45. Les trois vérifications les moins chères (21) et un départ (20) laissent 59 pour le temps, soit 2 min 48 sans aucune réponse. Tout vérifier (56) et partir laisse 68 secondes.

### Mode Éco

Noir et blanc, texte seul. Il ralentit la perte, mais ne laisse accès qu'à l'historique. On ne peut donc pas y obtenir de preuve.

### Réponses et patience

Les réponses servent à relancer, à gagner du temps ou à accuser. Elles ne donnent jamais d'indice compté.
- Léo et Inès ont chacun 2 points de patience. Une accusation en retire 1.
- À 0, le contact n'écrit plus et sa destination disparaît.
- Un contact ne quitte jamais la conversation sans un message d'avertissement au premier point perdu.

### Partir

Les deux destinations sont proposées dès que Léo et Inès ont écrit, soit au plus tard à 20 secondes. Partir termine la partie.

### Fins

Les conditions sont lues dans cet ordre.

| Fin | Condition |
|---|---|
| **Arnaqué** | Partir vers le menteur |
| **Rentré** | Partir vers la bonne personne avec au moins 20 de batterie |
| **Rentré, éteint** | Partir vers la bonne personne avec moins de 20 et une preuve : tu finis de mémoire |
| **Vu** | Tout le reste : batterie à 0 ou 00:12 atteint sans être parti, ou bon départ avec moins de 20 et sans preuve |

On peut toujours partir avec moins de 20 : la batterie tombe alors à 0 en route. Le bouton l'annonce : « Ton téléphone s'éteindra en route. » Si la fin est **Vu**, l'écran de fin dit pourquoi : « Ton écran s'éteint en route. Sans preuve, tu n'oses pas continuer. »

L'écran de fin montre la vérité, les vérifications trouvées, les manquées et celle qui était fausse. Si le joueur est rentré sans preuve, il le dit : « Tu as eu de la chance. »

## 5. Écrans

```text
+----------------------+   +----------------------+
| 23:47           1 %  |   | < Léo           1 %  |
| ==============----   |   | ===========-------   |
|                      |   |                      |
|        23:47         |   | Je suis en bas du    |
|                      |   | parking, bouge pas.  |
| [Léo]           2 s  |   | > Vocal 0:06    (10) |
| Je suis en bas du    |   |                      |
| parking, bouge pas.  |   | [T'es où ?]      (5) |
|                      |   | [Prouve que     (5) |
| [Numéro inconnu]     |   |  c'est toi]          |
| c'est inès, de la    |   | [Historique]     (3) |
| soirée               |   | [Appeler]       (20) |
|                      |   |                      |
| [Carte 15]  [Éco 0]  |   | [Aller au       (20) |
|                      |   |  parking]            |
+----------------------+   +----------------------+
   Écran verrouillé            Messagerie
```

Il y a quatre écrans : verrouillé, messagerie, carte, fin. Une page d'entrée précède la partie. Elle porte le titre, un bouton Jouer et les réglages. Elle rend clair qu'il s'agit d'un jeu et permet au navigateur d'autoriser le son.

Aucune marque réelle, aucun vrai numéro. L'interface ne copie ni iOS ni Android.

## 6. Accessibilité

- **Sans limite de temps :** le temps ne consomme plus rien et 00:12 n'arrive jamais. La réserve démarre à 60 au lieu de 100, avec les mêmes prix. Les messages arrivent après les actions. L'Éco n'est plus qu'un style d'affichage : il ne bloque et n'économise rien.
- Contraste élevé, sous-titres, mouvements réduits, texte agrandi jusqu'à 200 %.
- Tout se joue au clavier et au lecteur d'écran. Les nouveaux messages sont annoncés.
- Aucune information ne passe par la couleur, le son ou la vibration seuls.
- La partie se met en pause quand l'onglet passe à l'arrière-plan.

## 7. Approches envisagées

| Approche | Pour | Contre |
|---|---|---|
| **Page Web + Ink (inkjs), retenue** | Un lien suffit. Tout est du texte et de l'interface, terrain naturel du Web. Lecteur d'écran bien pris en charge | Horloge et interface à écrire soi-même |
| Godot 4 + Ink | Prévu dans la note d'origine. Bon pour des applications mobiles | Page plus lourde, pont avec Ink à maintenir, accessibilité Web plus difficile |
| Twine | Prototype très rapide | Messages en temps réel et faux téléphone à forcer dans l'outil |

L'approche Web a été acceptée dans la conversation le 28 décembre 2026.

## 8. Construction

**Décidé**
- Ink contient les textes, les choix, les prix (`* [Écouter #cost:10]`, étiquette dans les crochets) et les indices.
- Le code contient l'horloge, la batterie, l'arrivée des messages et l'interface.
- Site statique, jouable hors connexion après le premier chargement.
- Les fins vues et les réglages restent dans le navigateur.
- Tout le jeu (code, textes, dessins, sons) sous GNU GPL, version 3 ou ultérieure, à la demande de l'auteur.

**Laissé au constructeur**
- Outils, organisation des fichiers, avec ou sans framework.
- Manière de faire vivre plusieurs conversations en parallèle avec Ink.
- Sons et style graphique, dans les limites de la section 5.
- Texte complet des messages, à faire relire avant publication.

## 9. Vérification

Un programme joue automatiquement le scénario et contrôle que :
- chaque choix payant porte un prix ;
- les quatre fins sont accessibles dans les deux vérités, avec et sans limite de temps ;
- partir sans vérifier réussit une fois sur deux, et suivre l'historique seul six fois sur dix ;
- aucune vérification seule ne réussit plus de neuf fois sur dix ;
- suivre deux pistes concordantes réussit toujours ;
- les trois vérifications les moins chères et un départ tiennent en 150 secondes, et en mode sans limite de temps.

Ensuite, cinq personnes du public visé jouent deux parties chacune.
Le jeu est réussi si au moins quatre disent avoir hésité entre Léo et Inès, et si au moins trois relancent une partie sans qu'on le demande.
