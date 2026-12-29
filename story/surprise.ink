// Bouge pas, nuit 4, La surprise : textes provisoires, écrits pour mesurer l'équilibre.
//
// Lignes : #from: ines, leo, zoe, karim, malo, jeanne, idriss ou moi (sans étiquette : récit).
// #fact: un fait qu'Inès connaît. Elle le renvoie tel quel au joueur : il doit se comprendre seul.
// Choix : #cost: prix, #do: action, #key: nom unique dans tout le fichier.
//
// Le joueur ment, Inès vérifie. Trois questions, trois excuses chacune, une seule tient.
//
// photo_lieu, message_lieu, message_retour, vocal_bruit, plan_* : l'excuse que chaque fait contredit.
// jamais : l'excuse dont parle le message que personne n'a envoyé. Tiré sans regarder ce qui tient.
// Rien ici ne dit quelle excuse tient. Le code ne le donne pas aux textes.
// saveur : 0, 1 ou 2, tirée au hasard, pour les blagues.
//
// Un fait ne doit contredire qu'une excuse, sans explication innocente, et ne rien dire des autres.

VAR present = "ines"
VAR saveur = 0

VAR photo_lieu = "piscine"
VAR message_lieu = "supermarche"
VAR message_retour = "bus"
VAR vocal_bruit = "tele"
VAR plan_piscine_bruit = "tele"
VAR plan_piscine_retour = "bus"
VAR plan_supermarche_bruit = "travaux"
VAR plan_supermarche_retour = "velo"
VAR plan_bibliotheque_bruit = "enfants"
VAR plan_bibliotheque_retour = "velo"
VAR jamais = "piscine"

// Ce qu'Inès renvoie au joueur.
VAR phrase_citee = ""
VAR fait_cite = ""

VAR parti = ""
VAR trouves = 0

-> DONE


// ---------- Écran verrouillé ----------

=== decor
Vendredi 14 janvier 2028. Six personnes cachées dans ton salon, un gâteau, zéro lumière.
Inès a le même plan du quartier que toi. Les messages de la capture, elle les a reçus. Le vocal aussi.
-> DONE


// ---------- Inès ----------

=== ines_0
je suis dans le quartier, je m'ennuie. on se voit ? #from:ines
t'es où ? #from:ines
-> DONE

=== tient_lieu
ah ok, logique #from:ines
et c'est quoi ce bruit derrière toi, dans le vocal ? #from:ines
-> DONE

=== tient_bruit
ah ok, je me disais aussi #from:ines
et tu rentres comment ? #from:ines
-> DONE

=== tient_retour
ok, ça marche #from:ines
bon, je fais quoi moi ? je monte ou pas ? #from:ines
-> DONE

=== ines_1
{ saveur:
- 0: je parle à un pigeon. il est distant #from:ines
- 1: j'ai compté les lampadaires. y en a trop #from:ines
- else: un chien m'a regardée comme si je lui devais de l'argent #from:ines
}
-> DONE

=== ines_2
{ saveur:
- 0: j'ai froid à un seul pied. c'est nouveau #from:ines
- 1: le pigeon est revenu avec un ami #from:ines
- else: je connais ta rue par cœur maintenant #from:ines
}
-> DONE

=== refuser
tu me dis « {phrase_citee} » #from:ines
et moi j'ai ça : #from:ines
{fait_cite}
ça ne colle pas #from:ines
-> DONE

=== premier_faux_pas
bon. je te laisse une chance. alors ? #from:ines
-> DONE

=== dernier_faux_pas
ok, là je monte #from:ines
-> DONE


// ---------- Le salon ----------

=== salon_0
je me suis assis sur ton téléphone. y a un vocal qui est parti chez Inès. pardon #from:karim
j'ai aussi la capture de ce que les autres lui ont vraiment envoyé #from:karim
-> DONE

=== jamais_envoye
{ jamais:
- "piscine": j'ai failli écrire à Inès que la piscine voulait plus te voir. j'ai tout effacé, rien envoyé #from:leo
- "supermarche": j'ai failli écrire à Inès que le supermarché voulait plus te voir. j'ai tout effacé, rien envoyé #from:leo
- "bibliotheque": j'ai failli écrire à Inès que la bibliothèque voulait plus te voir. j'ai tout effacé, rien envoyé #from:leo
- "tele": j'ai failli écrire à Inès que tu supportais plus la télé. j'ai tout effacé, rien envoyé #from:leo
- "travaux": j'ai failli écrire à Inès que tu fuyais tous les travaux. j'ai tout effacé, rien envoyé #from:leo
- "enfants": j'ai failli écrire à Inès que tu fuyais les groupes d'enfants. j'ai tout effacé, rien envoyé #from:leo
- "bus": j'ai failli écrire à Inès que tu prenais plus jamais le bus. j'ai tout effacé, rien envoyé #from:leo
- "velo": j'ai failli écrire à Inès que t'avais plus de vélo du tout. j'ai tout effacé, rien envoyé #from:leo
- else: j'ai failli écrire à Inès que tu marchais plus, par principe. j'ai tout effacé, rien envoyé #from:leo
}
-> DONE

=== salon_1
{ saveur:
- 0: je suis dans un carton. j'y suis bien #from:malo
- 1: j'ai trouvé un carton à ma taille #from:malo
- else: le carton, c'est moi. bougez pas le carton #from:malo
}
-> DONE

=== salon_2
{ saveur:
- 0: J'ai préparé un discours. Il fait quatre pages. #from:jeanne
- 1: Qui respire aussi fort ? Merci d'arrêter. #from:jeanne
- else: J'ai fait un plan de table. Asseyez-vous. #from:jeanne
}
-> DONE

=== salon_3
{ saveur:
- 0: Dans le noir, le gâteau a l'air de réfléchir. #from:idriss
- 1: Je tiens la main de quelqu'un. J'ignore qui. #from:idriss
- else: Se cacher, c'est attendre avec les genoux. #from:idriss
}
-> DONE

=== salon_4
{ saveur:
- 0: qui a mangé une fleur du gâteau. je demande pas #from:zoe
- 1: mon pied dort. le reste est jaloux #from:zoe
- else: y a un genou dans mon dos. il est gentil #from:zoe
}
-> DONE

=== dernier_appel
bientôt 20 h. si elle doit monter, c'est maintenant #from:zoe
-> DONE


// ---------- Répondre à Inès ----------
// Le code ne propose que les excuses de la question ouverte. L'ordre est toujours le même.

=== fil_ines
* [À la piscine #cost:0 #do:answer:piscine #key:piscine]
  je suis à la piscine #from:moi
* [Au supermarché #cost:0 #do:answer:supermarche #key:supermarche]
  je suis au supermarché #from:moi
* [À la bibliothèque #cost:0 #do:answer:bibliotheque #key:bibliotheque]
  je suis à la bibliothèque #from:moi
* [Une télé #cost:0 #do:answer:tele #key:tele]
  c'est une télé #from:moi
* [Des travaux #cost:0 #do:answer:travaux #key:travaux]
  c'est des travaux #from:moi
* [Un groupe d'enfants #cost:0 #do:answer:enfants #key:enfants]
  c'est un groupe d'enfants #from:moi
* [En bus #cost:0 #do:answer:bus #key:bus]
  je rentre en bus #from:moi
* [À vélo #cost:0 #do:answer:velo #key:velo]
  je rentre à vélo #from:moi
* [À pied #cost:0 #do:answer:pied #key:pied]
  je rentre à pied #from:moi
+ -> DONE
- -> DONE

=== fil_salon
+ -> DONE


// ---------- Actions communes ----------

=== fil_actions
* [Agrandir la photo d'Inès #cost:13 #do:check:photo #key:photo] -> check_photo
* [Ouvrir la capture de Karim #cost:13 #do:check:capture #key:capture] -> check_capture
* [Réécouter le vocal #cost:13 #do:check:vocal #key:vocal] -> check_vocal
* [Regarder le plan du quartier #cost:13 #do:check:plan #key:plan] -> check_plan
* [Dis-lui de monter #cost:6 #do:leave:ines #key:monter]
  Tu écris à Inès : « monte à 20 h, je suis là ». Dans le salon, six personnes arrêtent de respirer.
+ -> DONE
- -> DONE


// ---------- Vérifications : ce qu'Inès sait ----------

=== check_photo
Tu agrandis la photo qu'Inès a prise ce soir.
{ photo_lieu:
- "piscine": Photo d'Inès, ce soir : la piscine, rideau baissé. Affiche : « Fermée toute la soirée. Fuite. » #fact:photo_lieu
- "supermarche": Photo d'Inès, ce soir : le supermarché, rideau baissé. Affiche : « Fermé toute la soirée. Inventaire. » #fact:photo_lieu
- else: Photo d'Inès, ce soir : la bibliothèque, rideau baissé. Affiche : « Fermée toute la soirée. Chut. » #fact:photo_lieu
}
-> DONE

=== check_capture
Tu lis les messages que les autres ont envoyés à Inès aujourd'hui.
{ message_lieu:
- "piscine": Zoé à Inès : la piscine a ta photo à l'accueil. Interdiction d'entrer jusqu'à lundi. #fact:message_lieu
- "supermarche": Zoé à Inès : le supermarché a ta photo à l'accueil. Interdiction d'entrer jusqu'à lundi. #fact:message_lieu
- else: Zoé à Inès : la bibliothèque a ta photo à l'accueil. Interdiction d'entrer jusqu'à lundi. #fact:message_lieu
}
{ message_retour:
- "bus": Malo à Inès : les chauffeurs ont voté. Plus aucun bus ne te laisse monter avant lundi. #fact:message_retour
- "velo": Malo à Inès : ton vélo dort chez lui jusqu'à dimanche. Et plus un seul vélo à louer en ville. #fact:message_retour
- else: Malo à Inès : tu as une entorse. Le docteur a dit : bus oui, vélo oui, marcher non. #fact:message_retour
}
-> DONE

=== check_vocal
Tu réécoutes le vocal comme Inès l'entend.
{ vocal_bruit:
- "tele": Vocal : Karim demande où sont les bougies. Derrière, le bruit lui répond : « Deuxième tiroir. » #fact:vocal_bruit
- "travaux": Vocal : derrière Karim, pas un outil, pas un moteur. Que des gens assis, qui chantent. #fact:vocal_bruit
- else: Vocal : derrière Karim, que des grosses voix. Pas une n'a moins de quarante ans. #fact:vocal_bruit
}
-> DONE

=== check_plan
Tu ouvres le plan du quartier. Inès a le même.
{ plan_piscine_bruit:
- "tele": Piscine, ce soir : la seule télé est en panne. #fact:plan_piscine_bruit
- "travaux": Piscine, ce soir : aucun chantier, reprise lundi. #fact:plan_piscine_bruit
- else: Piscine, ce soir : plus un enfant après 18 h. #fact:plan_piscine_bruit
}
{ plan_piscine_retour:
- "bus": Piscine, pour en partir ce soir : aucun bus. #fact:plan_piscine_retour
- "velo": Piscine, pour en partir ce soir : un seul accès, interdit aux vélos, même à la main. #fact:plan_piscine_retour
- else: Piscine, pour en partir ce soir : un seul accès, fermé aux piétons. Bus et vélos passent. #fact:plan_piscine_retour
}
{ plan_supermarche_bruit:
- "tele": Supermarché, ce soir : la seule télé est en panne. #fact:plan_supermarche_bruit
- "travaux": Supermarché, ce soir : aucun chantier, reprise lundi. #fact:plan_supermarche_bruit
- else: Supermarché, ce soir : plus un enfant après 18 h. #fact:plan_supermarche_bruit
}
{ plan_supermarche_retour:
- "bus": Supermarché, pour en partir ce soir : aucun bus. #fact:plan_supermarche_retour
- "velo": Supermarché, pour en partir ce soir : un seul accès, interdit aux vélos, même à la main. #fact:plan_supermarche_retour
- else: Supermarché, pour en partir ce soir : un seul accès, fermé aux piétons. Bus et vélos passent. #fact:plan_supermarche_retour
}
{ plan_bibliotheque_bruit:
- "tele": Bibliothèque, ce soir : la seule télé est en panne. #fact:plan_bibliotheque_bruit
- "travaux": Bibliothèque, ce soir : aucun chantier, reprise lundi. #fact:plan_bibliotheque_bruit
- else: Bibliothèque, ce soir : plus un enfant après 18 h. #fact:plan_bibliotheque_bruit
}
{ plan_bibliotheque_retour:
- "bus": Bibliothèque, pour en partir ce soir : aucun bus. #fact:plan_bibliotheque_retour
- "velo": Bibliothèque, pour en partir ce soir : un seul accès, interdit aux vélos, même à la main. #fact:plan_bibliotheque_retour
- else: Bibliothèque, pour en partir ce soir : un seul accès, fermé aux piétons. Bus et vélos passent. #fact:plan_bibliotheque_retour
}
-> DONE


// ---------- Fins ----------

=== fin_rentre
Inès ouvre la porte. Sept voix crient en même temps, à peu près le même mot.
Pour une fois, elle n'a rien vu venir. Elle te regarde longtemps, puis elle rit.
-> DONE

=== fin_eteint
Ton écran s'éteint sur « envoyé ». Personne ne sait si c'est parti.
La porte s'ouvre. Inès entre dans le noir et souffle les bougies par erreur.
-> DONE

=== fin_hasard
Inès ouvre la porte et joue l'étonnée. Plutôt bien.
Karim l'avait invitée, par politesse. Elle garde ça pour elle jusqu'au gâteau.
-> DONE

=== fin_arnaque
Inès ouvre la porte. Malo est dans un carton. Jeanne répète le discours, page trois.
Tout le monde crie « surprise », mais pas ensemble.
-> DONE

=== ecran_eteint
Ton écran s'éteint avant que le message parte.
-> DONE

=== fin_vu
Plus de réponse. Inès s'inquiète, et elle monte avec une soupe.
C'est elle qui te surprend. La soupe est très bonne.
-> DONE
