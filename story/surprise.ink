// Bouge pas, nuit 4, La surprise : textes provisoires, écrits pour mesurer l'équilibre.
//
// Lignes : #from: ines, leo, zoe, karim, malo, jeanne, idriss ou moi (sans étiquette : récit).
// #fact: un fait qu'Inès connaît. Elle le renvoie tel quel au joueur : il doit se comprendre seul.
// Choix : #cost: prix, #do: action, #key: nom unique dans tout le fichier.
//
// Le joueur ment, Inès vérifie. Trois questions, trois excuses chacune, une seule tient.
//
// photo_repere, message_repere : ce que surveille Inès, puis ce que Zoé dit surveiller. plan_*_porte : ce qu'on voit de
// la porte de chaque lieu. Il faut les deux pour écarter un lieu : aucun autre texte ne doit en nommer un.
// message_retour, vocal_bruit, plan_*_bruit, plan_*_retour : l'excuse que chaque fait contredit.
// jamais : l'excuse dont parle le message que personne n'a envoyé. Tiré sans regarder ce qui tient.
// Rien ici ne dit quelle excuse tient. Le code ne le donne pas aux textes.
// saveur : 0, 1 ou 2, tirée au hasard, pour les blagues.
//
// Un fait ne doit contredire qu'une excuse, sans explication innocente, et ne rien dire des autres.

VAR present = "ines"
VAR saveur = 0

VAR photo_repere = "poste"
VAR message_repere = "cinema"
VAR message_retour = "bus"
VAR vocal_bruit = "tele"
VAR plan_piscine_porte = "poste"
VAR plan_piscine_bruit = "tele"
VAR plan_piscine_retour = "bus"
VAR plan_supermarche_porte = "cinema"
VAR plan_supermarche_bruit = "enfants"
VAR plan_supermarche_retour = "velo"
VAR plan_bibliotheque_porte = "fontaine"
VAR plan_bibliotheque_bruit = "chorale"
VAR plan_bibliotheque_retour = "velo"
VAR jamais = "piscine"

// La phrase du joueur, qu'Inès lui renvoie.
VAR phrase_citee = ""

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
et c'est quoi ce bruit derrière toi, dans ton vocal ? #from:ines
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
- else: ce banc et moi, on se tutoie maintenant #from:ines
}
-> DONE

// Le code ajoute ensuite les faits, mot pour mot, puis un des deux morceaux qui suivent.
=== refuser
tu me dis « {phrase_citee} » #from:ines
et moi j'ai ça : #from:ines
-> DONE

=== premier_faux_pas
ça ne colle pas #from:ines
bon. je te laisse une chance. alors ? #from:ines
-> DONE

=== dernier_faux_pas
ça ne colle pas #from:ines
ok, là je monte #from:ines
-> DONE


// ---------- Le salon ----------

=== salon_0
je me suis assis sur ton téléphone. y a un vocal qui est parti chez Inès. pardon #from:karim
j'ai aussi la capture de ce que les autres lui ont vraiment envoyé #from:karim
-> DONE

// Inès ne l'a jamais reçu : chaque version doit le dire, à sa façon.
=== jamais_envoye
{ saveur:
- 0: j'ai commencé à écrire à Inès que {ragot()}. et puis j'ai eu honte, j'ai fermé l'appli #from:leo
- 1: J'ai écrit à Inès que {ragot()}. Vérification faite, c'est parti chez ma dentiste. #from:jeanne
- else: J'ai écrit à Inès que {ragot()}. Je l'ai effacé avant l'envoi. C'était plus beau. #from:idriss
}
-> DONE

=== function ragot()
{ jamais:
- "piscine": ~ return "la piscine refusait de te revoir"
- "supermarche": ~ return "le supermarché refusait de te revoir"
- "bibliotheque": ~ return "la bibliothèque refusait de te revoir"
- "tele": ~ return "tu avais jeté ta télé"
- "enfants": ~ return "tu fuyais les groupes d'enfants"
- "chorale": ~ return "tu fuyais toutes les chorales"
- "bus": ~ return "tu avais juré de ne plus prendre le bus"
- "velo": ~ return "tu avais vendu ton vélo"
- else: ~ return "tu avais juré de ne plus marcher"
}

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
  je viens d'arriver à la piscine #from:moi
* [Au supermarché #cost:0 #do:answer:supermarche #key:supermarche]
  je viens d'arriver au supermarché #from:moi
* [À la bibliothèque #cost:0 #do:answer:bibliotheque #key:bibliotheque]
  je viens d'arriver à la bibliothèque #from:moi
* [Une télé #cost:0 #do:answer:tele #key:tele]
  c'est une télé #from:moi
* [Un groupe d'enfants #cost:0 #do:answer:enfants #key:enfants]
  c'est un groupe d'enfants #from:moi
* [Une chorale #cost:0 #do:answer:chorale #key:chorale]
  c'est une chorale #from:moi
* [En bus #cost:0 #do:answer:bus #key:bus]
  je pars à 20 h, je rentre en bus #from:moi
* [À vélo #cost:0 #do:answer:velo #key:velo]
  je pars à 20 h, je rentre à vélo #from:moi
* [À pied #cost:0 #do:answer:pied #key:pied]
  je pars à 20 h, je rentre à pied #from:moi
+ -> DONE
- -> DONE

=== fil_salon
+ -> DONE


// ---------- Actions communes ----------

=== fil_actions
* [Agrandir la photo d'Inès #cost:11 #do:check:photo #key:photo] -> check_photo
* [Ouvrir la capture de Karim #cost:11 #do:check:capture #key:capture] -> check_capture
* [Réécouter le vocal #cost:11 #do:check:vocal #key:vocal] -> check_vocal
* [Regarder le plan du quartier #cost:11 #do:check:plan #key:plan] -> check_plan
* [Dis-lui de monter #cost:5 #do:leave:ines #key:monter]
  Tu écris à Inès : « monte à 20 h, je suis là ». Dans le salon, six personnes arrêtent de respirer.
+ -> DONE
- -> DONE


// ---------- Vérifications : ce qu'Inès sait ----------

=== check_photo
Tu agrandis la photo qu'Inès a prise ce soir.
{ photo_repere:
- "poste": Photo d'Inès : un banc devant la poste. « j'y suis depuis 19 h, je regarde passer tout le monde. personne que je connais » #fact:photo_repere
- "cinema": Photo d'Inès : un banc devant le cinéma. « j'y suis depuis 19 h, je regarde passer tout le monde. personne que je connais » #fact:photo_repere
- else: Photo d'Inès : un banc devant la fontaine. « j'y suis depuis 19 h, je regarde passer tout le monde. personne que je connais » #fact:photo_repere
}
-> DONE

=== check_capture
Tu lis les messages que les autres ont envoyés à Inès aujourd'hui.
{ message_repere:
- "poste": Zoé à Inès : elle attend devant la poste depuis 19 h. Elle a regardé passer tout le monde. Personne de connu, pas même toi. #fact:message_repere
- "cinema": Zoé à Inès : elle attend devant le cinéma depuis 19 h. Elle a regardé passer tout le monde. Personne de connu, pas même toi. #fact:message_repere
- else: Zoé à Inès : elle attend devant la fontaine depuis 19 h. Elle a regardé passer tout le monde. Personne de connu, pas même toi. #fact:message_repere
}
{ message_retour:
- "bus": Malo à Inès : c'est lui qui a ta carte de bus jusqu'à lundi. Sans carte, on ne monte plus. #fact:message_retour
- "velo": Malo à Inès : ton vélo dort chez lui jusqu'à dimanche. Et plus un seul vélo à louer en ville. #fact:message_retour
- else: Malo à Inès : tu as une entorse. Le docteur a dit : bus oui, vélo oui, marcher non. #fact:message_retour
}
-> DONE

=== check_vocal
Tu réécoutes le vocal comme Inès l'entend.
{ vocal_bruit:
- "tele": Vocal de 19:31 : Karim demande où est sa veste. Le bruit derrière lui répond : « T'es assis dessus. » #fact:vocal_bruit
- "enfants": Vocal de 19:31 : Karim respire. Derrière lui, que des voix graves. La plus jeune a mué depuis longtemps. #fact:vocal_bruit
- else: Vocal de 19:31 : Karim respire. Derrière lui, tout le monde parle en même temps. Personne ne chante. #fact:vocal_bruit
}
-> DONE

=== check_plan
Tu ouvres le plan du quartier. Inès a le même.
{ plan_piscine_porte:
- "poste": Piscine : une seule porte, juste en face de la poste. #fact:plan_piscine_porte
- "cinema": Piscine : une seule porte, juste en face du cinéma. #fact:plan_piscine_porte
- else: Piscine : une seule porte, juste en face de la fontaine. #fact:plan_piscine_porte
}
{ plan_piscine_bruit:
- "tele": Piscine : la seule télé est en réparation. Retour lundi. #fact:plan_piscine_bruit
- "enfants": Piscine : groupes d'enfants jusqu'à 18 h. #fact:plan_piscine_bruit
- else: Piscine : chorale dans le hall, le mardi seulement. #fact:plan_piscine_bruit
}
{ plan_piscine_retour:
- "bus": Piscine, bus : le dernier passe à 19:15. #fact:plan_piscine_retour
- "velo": Piscine, vélos : garage obligatoire. Il ferme à 19:45 et rouvre à 7 h. #fact:plan_piscine_retour
- else: Piscine, à pied : un seul accès, la passerelle. Elle ferme à 19:45. #fact:plan_piscine_retour
}
{ plan_supermarche_porte:
- "poste": Supermarché : une seule porte, juste en face de la poste. #fact:plan_supermarche_porte
- "cinema": Supermarché : une seule porte, juste en face du cinéma. #fact:plan_supermarche_porte
- else: Supermarché : une seule porte, juste en face de la fontaine. #fact:plan_supermarche_porte
}
{ plan_supermarche_bruit:
- "tele": Supermarché : la seule télé est en réparation. Retour lundi. #fact:plan_supermarche_bruit
- "enfants": Supermarché : groupes d'enfants jusqu'à 18 h. #fact:plan_supermarche_bruit
- else: Supermarché : chorale dans le hall, le mardi seulement. #fact:plan_supermarche_bruit
}
{ plan_supermarche_retour:
- "bus": Supermarché, bus : le dernier passe à 19:15. #fact:plan_supermarche_retour
- "velo": Supermarché, vélos : garage obligatoire. Il ferme à 19:45 et rouvre à 7 h. #fact:plan_supermarche_retour
- else: Supermarché, à pied : un seul accès, la passerelle. Elle ferme à 19:45. #fact:plan_supermarche_retour
}
{ plan_bibliotheque_porte:
- "poste": Bibliothèque : une seule porte, juste en face de la poste. #fact:plan_bibliotheque_porte
- "cinema": Bibliothèque : une seule porte, juste en face du cinéma. #fact:plan_bibliotheque_porte
- else: Bibliothèque : une seule porte, juste en face de la fontaine. #fact:plan_bibliotheque_porte
}
{ plan_bibliotheque_bruit:
- "tele": Bibliothèque : la seule télé est en réparation. Retour lundi. #fact:plan_bibliotheque_bruit
- "enfants": Bibliothèque : groupes d'enfants jusqu'à 18 h. #fact:plan_bibliotheque_bruit
- else: Bibliothèque : chorale dans le hall, le mardi seulement. #fact:plan_bibliotheque_bruit
}
{ plan_bibliotheque_retour:
- "bus": Bibliothèque, bus : le dernier passe à 19:15. #fact:plan_bibliotheque_retour
- "velo": Bibliothèque, vélos : garage obligatoire. Il ferme à 19:45 et rouvre à 7 h. #fact:plan_bibliotheque_retour
- else: Bibliothèque, à pied : un seul accès, la passerelle. Elle ferme à 19:45. #fact:plan_bibliotheque_retour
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
