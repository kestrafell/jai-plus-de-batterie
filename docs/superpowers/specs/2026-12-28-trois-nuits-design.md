# Trois nuits : document de conception

28 décembre 2026. Statut : à valider, une fois la première nuit jouée.
Complète `2026-12-28-bouge-pas-design.md`, qui reste la référence pour la première nuit, l'interface et l'accessibilité.

## 1. Intention

Avec une seule nuit, le jeu s'épuise en trois ou quatre parties. Une méthode simple y gagne toujours : faire les trois vérifications les moins chères, puis partir.

Chaque nouvelle nuit garde les mêmes gestes (lire, vérifier, partir, surveiller la batterie), mais **casse la méthode apprise la nuit d'avant**. Chaque nuit est un petit album de bande dessinée.

## 2. Les trois nuits

| Nuit | Situation | Ce qu'on apprend | Ce qui casse la méthode |
|---|---|---|---|
| **1. Le dernier bus** | Léo ou Inès ment | Deux pistes qui concordent font une preuve | Rien, c'est l'apprentissage |
| **2. Le festival** | Trois contacts, un seul te guide bien | Trois pistes qui concordent font une preuve | Deux pistes fausses, et la preuve est souvent hors de prix |
| **3. La coloc** | Trois personnes sincères, une se trompe | Compter les pistes ne sert plus à rien | Il faut trouver pourquoi quelqu'un se trompe |

## 3. Nuit 2, Le festival

Il est 02:10, le dernier concert est fini et ton groupe s'est perdu dans la foule. Trois personnes t'écrivent :
- **Zoé**, une amie, dit que tout le monde est aux tentes ;
- **Karim**, le conducteur du covoiturage, attend au parking nord ;
- **Info Festival**, un compte à l'air officiel, annonce une navette à la porte sud.

Un seul te guide bien, tiré au sort. Les deux autres ne sont pas forcément malhonnêtes : une amie peut confondre deux allées, un covoiturage peut être déjà parti, un compte peut vendre une fausse navette à 4,90 €.

**Règle donnée au joueur :** « Sept vérifications. Deux se trompent. Trois qui concordent font une preuve. »

| Vérification | Coût | Poids d'erreur |
|---|---|---|
| 1, la moins chère | 4 | 4 |
| 2 | 8 | 3 |
| 3 | 10 | 3 |
| 4 | 12 | 2 |
| 5 | 14 | 2 |
| 6 | 16 | 1 |
| 7 | 20 | 1 |

Chaque vérification désigne un contact. Une piste fausse désigne l'un des deux mauvais au hasard. Perte de batterie et prix du départ : comme la nuit 1.

**Équilibre, calculé sur toutes les combinaisons.** Le joueur vérifie du moins cher au plus cher, s'arrête à la preuve, sinon suit la majorité :

| Temps passé avant de partir | Bon choix | Dont avec preuve |
|---|---|---|
| 90 secondes | 100 % | 100 % |
| 2 minutes | 88 % | 50 % |
| 2 min 30 | 74 % | 12 % |
| 3 minutes | 59 % | 0 % |

La question devient : continuer à vérifier, ou partir sans être sûr ? Une seule piste donne de 55 à 86 % selon son prix.

## 4. Nuit 3, La coloc

Il est 02:50, la nuit du passage à l'heure d'hiver. Tu es devant ta porte et la clé commune a changé de cachette trois fois. Malo, Jeanne et Idriss te disent chacun où ils l'ont laissée, et à quelle heure. **Personne ne ment.** Mais un de leurs téléphones affiche une heure de trop, ou une heure de moins.

La clé est à la dernière cachette **en heure réelle**. Trois endroits : chez la voisine, dans la sacoche du vélo, à la laverie.

**Règle donnée au joueur :** « Tout le monde dit vrai. Une horloge se trompe. »

Les vérifications relient l'heure d'un téléphone à un événement connu de tous : la photo du four, un ticket de caisse, la cloche derrière un vocal, l'heure d'envoi d'un message dans le groupe. Le joueur compare, trouve l'horloge fausse et remet les trois passages dans l'ordre.

Aide permanente : un carnet dessiné range les trois heures annoncées. Il ne déduit rien à la place du joueur.

**À prouver par le calcul avant d'écrire les textes**
- Croire la dernière heure affichée ne réussit pas plus de quatre fois sur dix.
- Le sens du décalage (plus ou moins une heure) est tiré au sort, sinon l'horloge fausse se devine.
- Deux vérifications bien choisies suffisent. Deux vérifications au hasard ne suffisent pas toujours.
- Aucune soustraction plus difficile qu'une heure.

Si ces quatre points ne tiennent pas ensemble, la nuit est repensée avant toute écriture.

**Fins :** personne n'est puni par une arnaque. Se tromper de cachette donne une scène drôle, comme réveiller la voisine pour rien.

## 5. Ce qui change dans le jeu

- **Choix de la nuit** à l'accueil : trois couvertures d'album. Une nuit s'ouvre quand on a vu une fin de la précédente, bonne ou mauvaise. Un réglage « Ouvrir toutes les nuits » évite de bloquer qui que ce soit.
- **Fins vues** comptées par nuit.
- **Une nuit devient une description** : contacts, lieux, vérifications, prix, calendrier des messages, règle de preuve. Le moteur ne contient plus aucun nom propre.
- **Variantes :** chaque indice existe en deux formulations, dans les trois nuits. La reconnaissance par cœur devient plus lente.
- **Dessins** rangés par nuit. Les visages gardent la règle de neutralité de la première.

Rien ne change pour la batterie, le mode Éco, les réglages, l'accessibilité et le jeu hors connexion.

## 6. Hors du projet

Une nuit par jour, les nuits écrites par des joueurs, les traductions. Une nuit décrite par des données prépare ces ajouts sans les faire.

## 7. Ordre de construction

1. Finir la nuit 1 en bande dessinée et la faire essayer.
2. Séparer le moteur de la première nuit, sans rien changer pour le joueur.
3. Nuit 2, puis essai.
4. Prouver l'équilibre de la nuit 3, l'écrire, puis essai.

Chaque étape laisse un jeu complet et publiable.

## 8. Approches envisagées

| Approche | Verdict |
|---|---|
| **Trois nuits, chacune avec sa règle** | Retenue dans la conversation du 28 décembre 2026 |
| Davantage de variantes d'une même nuit | Reprise en petit : deux formulations par indice |
| Une nuit par jour | Écartée pour l'instant, demande trop de contenu |

## 9. Réussite

Sur cinq personnes ayant fini la nuit 1, au moins trois lancent la nuit 2 sans qu'on le demande. Au moins quatre expliquent, après la nuit 2, pourquoi leur ancienne méthode ne marchait plus.
