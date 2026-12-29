// J'ai plus de batterie, nuit 4, La surprise : tous les textes de la partie.
//
// Lignes : #from: ines, leo, zoe, karim, malo, jeanne, idriss ou moi (sans étiquette : récit).
// #fact: un fait qu'Inès connaît. Elle le renvoie tel quel au joueur : il doit se comprendre seul.
// #alone: ce qu'il faut mettre devant ce fait quand il est renvoyé seul. Sur le plan, chaque lieu n'est nommé qu'une fois.
// #question: la question qu'Inès pose. L'écran la rappelle au-dessus des excuses.
// Choix : #cost: prix, #do: action, #key: nom unique dans tout le fichier.
//
// Le joueur ment, Inès vérifie. Trois questions, trois excuses chacune, une seule tient.
//
// photo_repere, message_repere : ce que surveille Inès, puis ce que Zoé dit surveiller. plan_*_porte : ce qu'on voit de
// la porte de chaque lieu. Il faut les deux pour écarter un lieu : aucun autre texte ne doit en nommer un.
// message_retour, vocal_bruit, plan_*_bruit, plan_*_retour : l'excuse que chaque fait contredit.
// permis_*_bruit, permis_*_retour : l'autre excuse que nomme la ligne du plan, et qu'elle laisse passer, tirée à pile ou
// face parmi les deux qui restent. Même annonce, avec une autre heure ou un autre jour : trouver le mot ne suffit pas.
// La troisième, que la ligne ne nomme pas, tient une fois sur deux : rien ne doit faire croire qu'elle n'existe pas là.
// jamais : l'excuse dont parle le message que personne n'a envoyé. Tiré sans regarder ce qui tient.
// Rien ici ne dit quelle excuse tient. Le code ne le donne pas aux textes.
//
// Les heures ferment les portes de sortie. 19:00, Inès et Zoé s'installent. 19:15, le joueur dit être arrivé. 19:31, le
// vocal. 19:35, le garage et la passerelle ferment. 19:38, la photo et le message de Zoé. 19:40, la première question.
// 20:00, le joueur dit partir.
//
// saveur : 0, 1 ou 2, tirée au hasard, pour les blagues. Chaque version a ses histoires, qui reviennent jusqu'à la fin :
// 0, le carton de Malo, le discours de Jeanne, le pigeon. 1, la main que tient Idriss, le banc. 2, la mère de Karim, le chien.
// Une blague ne nomme jamais une excuse ni un repère, et Inès ne quitte pas son banc.
//
// Un fait ne contredit qu'une excuse, sans explication innocente, et ne dit rien contre les autres.

VAR present = "ines"
VAR saveur = 0
// Avec ou sans limite de temps. Sans elle, seules les blagues usent la batterie : elles coûtent le double.
VAR limite = true

VAR photo_repere = "poste"
VAR message_repere = "cinema"
VAR message_retour = "bus"
VAR vocal_bruit = "tele"
VAR plan_piscine_porte = "poste"
VAR plan_piscine_bruit = "enfants"
VAR plan_piscine_retour = "bus"
VAR permis_piscine_bruit = "tele"
VAR permis_piscine_retour = "velo"
VAR plan_supermarche_porte = "cinema"
VAR plan_supermarche_bruit = "tele"
VAR plan_supermarche_retour = "velo"
VAR permis_supermarche_bruit = "enfants"
VAR permis_supermarche_retour = "bus"
VAR plan_bibliotheque_porte = "fontaine"
VAR plan_bibliotheque_bruit = "chorale"
VAR plan_bibliotheque_retour = "velo"
VAR permis_bibliotheque_bruit = "tele"
VAR permis_bibliotheque_retour = "pied"
VAR jamais = "piscine"

// La phrase du joueur, qu'Inès lui renvoie.
VAR phrase_citee = ""
// L'excuse refusée et le premier fait qui la contredit, pour l'écran de fin.
VAR excuse_refusee = ""
VAR fait_decisif = ""

// Écrits juste avant la fin. Où le joueur a voulu envoyer son dernier message, et ce qui a causé la fin.
VAR parti = ""
VAR trouves = 0
VAR batterie_vide = false
VAR tout_tient = false
VAR faux_pas = 0
// Combien d'échanges le joueur a achetés.
VAR bavardages = 0

-> DONE


// ---------- Écran verrouillé ----------

=== decor
Vendredi 14 janvier 2028. Six personnes cachées dans ton salon, un gâteau, zéro lumière.
Inès a le même plan du quartier que toi. Les messages de la capture, elle les a reçus. Le vocal aussi. Ce qui s'écrit dans le salon, elle ne le voit pas.
-> DONE


// ---------- Inès ----------

=== ines_0
{ saveur:
- 0:
  je suis dans le quartier, je m'ennuie. on se voit ? #from:ines
- 1:
  je suis dans le quartier. j'ai rien à y faire. on se voit ? #from:ines
- else:
  je suis dans le quartier. j'ai regardé mon programme, y a de la place #from:ines
}
t'es où ? #from:ines #question:lieu
-> DONE

// Les mêmes mots, quelle que soit l'excuse qui a tenu.
=== tient_lieu
{ saveur:
- 0:
  ok. je t'imagine assez bien là-bas #from:ines
- 1:
  ah. bon. pourquoi pas #from:ines
- else:
  ok. y a pire comme endroit #from:ines
}
et c'est quoi ce bruit derrière toi, dans ton vocal ? #from:ines #question:bruit
-> DONE

=== tient_bruit
{ saveur:
- 0:
  ok. j'avais parié pire #from:ines
- 1:
  ah ok, je me disais aussi #from:ines
- else:
  ok. ça me va, je suis bon public #from:ines
}
et tu rentres comment ? #from:ines #question:retour
-> DONE

=== tient_retour
{ saveur:
- 0:
  ok. fais attention à toi #from:ines
- 1:
  ok, ça marche #from:ines
- else:
  ok. moi j'aurais pris un hélico #from:ines
}
bon, et moi je fais quoi ? je reste là ou je monte ? #from:ines
-> DONE

=== ines_1
{ saveur:
- 0:
  je parle à un pigeon. il est distant #from:ines
- 1:
  le banc et moi, on se tutoie maintenant #from:ines
- else:
  un chien m'a regardée comme si je lui devais de l'argent #from:ines
}
-> DONE

=== ines_2
{ saveur:
- 0:
  le pigeon est revenu avec un ami. ils parlent de moi #from:ines
- 1:
  le banc a craqué. je crois que c'était un compliment #from:ines
- else:
  le chien est repassé. il m'a montrée à son maître #from:ines
}
-> DONE

// Le code ajoute ensuite les faits, mot pour mot, puis un des deux morceaux qui suivent.
=== refuser
tu me dis « {phrase_citee} ». et moi j'ai ça : #from:ines
-> DONE

=== premier_faux_pas
ça ne colle pas #from:ines
{ saveur:
- 0:
  bon. je te laisse une chance. alors ? #from:ines
- 1:
  c'est pas grave, c'est juste faux. autre idée ? #from:ines
- else:
  j'ai rien lu. tu disais ? #from:ines
}
-> DONE

=== dernier_faux_pas
ça ne colle pas #from:ines
{ saveur:
- 0:
  ok, là je monte #from:ines
- 1:
  bon. je monte, tu m'expliqueras avec les mains #from:ines
- else:
  je monte. prépare une autre excuse, je suis curieuse #from:ines
}
-> DONE


// ---------- Le salon ----------

=== salon_0
Je me suis assis sur ton téléphone. Pardon, il est tiède. #from:karim
Et y a un vocal qui est parti chez Inès. #from:karim
{ saveur:
- 0:
  et le téléphone, il va bien ? #from:malo
- 1:
  karim, comment on fait ça avec ses fesses #from:zoe
- else:
  J'ai rien dit, Karim. T'avais l'air bien, assis. #from:leo
}
J'ai une capture de ce qu'on lui a envoyé. Envoyé pour de vrai. #from:karim
-> DONE

// Inès ne l'a jamais reçu : chaque version doit le dire, à sa façon.
=== jamais_envoye
{ saveur:
- 0: J'ai commencé à écrire à Inès que {ragot()}. Je me suis endormi avant de l'envoyer. Le curseur clignote encore. #from:leo
- 1: J'ai écrit à Inès que {ragot()}. Vérification faite, c'est parti chez ma dentiste. Elle répond « bon courage ». #from:jeanne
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
- 0:
  je suis dans un carton. j'y suis bien #from:malo
  C'était le carton des verres. #from:jeanne
  les verres ont compris #from:malo
- 1:
  Je tiens la main de quelqu'un. J'ignore qui. #from:idriss
  pas moi #from:zoe
  Pas moi non plus. Moi, je tiens un rideau. #from:karim
- else:
  J'ai ma mère au téléphone. Elle demande si vous avez mangé. #from:karim
  Karim, on se cache. #from:jeanne
  Du coup elle se cache aussi. #from:karim
}
-> DONE

=== salon_2
{ saveur:
- 0:
  J'ai préparé un discours. Il fait quatre pages. #from:jeanne
  Je me suis endormi à la deuxième. C'est pas un reproche, c'était doux. #from:leo
- 1:
  Procédons par ordre. Que tout le monde lève les deux mains. #from:jeanne
  il fait noir jeanne #from:malo
  Sur l'honneur. #from:jeanne
- else:
  Ma mère dit qu'un gâteau, ça se couvre. #from:karim
  avec quoi #from:zoe
  Je lui ai prêté mon pull. Ils ont l'air bien. #from:idriss
}
-> DONE

=== salon_3
{ saveur:
- 0:
  le carton a lâché #from:malo
  Il a fait ce qu'il a pu. #from:idriss
  c'était lui ou moi #from:malo
- 1:
  C'est peut-être ma main. Je la sens plus depuis un moment. #from:leo
  Serre un peu, pour voir. #from:idriss
  Rien. Ou alors il est timide. #from:idriss
- else:
  Je mets le haut-parleur. Dites bonsoir. #from:karim
  Bonsoir Madame. Nous sommes cachés. #from:jeanne
  Votre voix, on dirait un canapé. #from:leo
}
-> DONE

=== salon_4
{ saveur:
- 0:
  J'ai raccourci le discours. Cinq pages. #from:jeanne
  t'as raccourci dans le mauvais sens #from:zoe
  J'ai remercié le carton. #from:jeanne
- 1:
  elle est comment, cette main ? #from:zoe
  Calme. Un peu collante. #from:idriss
  Qui a touché au gâteau ? #from:jeanne
- else:
  Ma mère voulait venir. J'ai dit non. #from:karim
  et elle a dit quoi #from:malo
  « Dans dix minutes. » #from:karim
}
-> DONE

=== dernier_appel
{ saveur:
- 0:
  bientôt 20 h. si elle monte, c'est maintenant. mes genoux votent oui #from:zoe
- 1:
  bientôt 20 h. si elle monte, c'est maintenant. je m'endors accroupie #from:zoe
- else:
  bientôt 20 h. si elle monte, c'est maintenant. le gâteau a chaud dans son pull #from:zoe
}
-> DONE


// ---------- Répondre à Inès ----------
// Le code ne propose que les excuses de la question ouverte. L'ordre est toujours le même.
// Après les excuses, et dans le salon : des échanges à acheter. Ils ne servent à rien, et doivent le rester.

=== fil_ines
* [À la piscine #cost:0 #do:answer:piscine #key:piscine]
  je suis à la piscine depuis 19:15 #from:moi
* [Au supermarché #cost:0 #do:answer:supermarche #key:supermarche]
  je suis au supermarché depuis 19:15 #from:moi
* [À la bibliothèque #cost:0 #do:answer:bibliotheque #key:bibliotheque]
  je suis à la bibliothèque depuis 19:15 #from:moi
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
* [T'as pas froid ? #cost:{limite:3|6} #do:reply:ines #key:froid]
  T'as pas froid ? #from:moi
  { saveur:
  - 0:
    si. mais avec élégance #from:ines
    et toi ? t'écris comme quelqu'un qui se cache #from:ines
  - 1:
    j'ai mis deux pulls. ils s'entendent pas #from:ines
  - else:
    j'ai plus de nez. sinon ça va #from:ines
  }
* [T'as prévu quoi, ce soir ? #cost:{limite:3|6} #do:reply:ines #key:soiree]
  T'as prévu quoi, ce soir ? #from:moi
  { saveur:
  - 0:
    rien. c'est mon anniversaire, mais ça va, Nuit+ y a pensé #from:ines
    ils m'offrent une notification #from:ines
  - 1:
    j'ai dit à personne que c'était mon anniversaire. je voulais voir #from:ines
    pour l'instant, y a que mon horoscope qui a deviné #from:ines
  - else:
    une soupe. c'est mon anniversaire, je fais ce que je veux #from:ines
    j'en ai fait trop. exprès #from:ines
  }
+ -> DONE
- -> DONE

=== fil_salon
* [Tout le monde est bien caché ? #cost:{limite:3|6} #do:reply:salon #key:cachette]
  Tout le monde est bien caché ? #from:moi
  { saveur:
  - 0:
    Cinq sur six. Il y a une jambe de Malo qui dépasse. #from:jeanne
    c'est pas ma jambe #from:malo
  - 1:
    on est trois derrière le rideau #from:zoe
    Quatre. #from:karim
  - else:
    J'ai trouvé un coussin, chef. Je bouge plus. #from:leo
    C'est mon ventre. Tu peux rester. #from:idriss
  }
* [Vous avez pensé à un cadeau ? #cost:{limite:3|6} #do:reply:salon #key:cadeau]
  Vous avez pensé à un cadeau ? #from:moi
  { saveur:
  - 0:
    on avait dit pas de cadeau #from:malo
    Personne n'a dit ça. #from:jeanne
    alors j'ai une mauvaise nouvelle #from:malo
  - 1:
    on s'est cotisés pour des bottes #from:zoe
    C'est sa pointure ? #from:leo
    c'est la mienne #from:zoe
  - else:
    Une écharpe. Je l'ai tricotée. #from:idriss
    Elle fait quatre mètres. #from:jeanne
    Je n'ai pas su lui dire au revoir. #from:idriss
  }
+ -> DONE
- -> DONE


// ---------- Actions communes ----------

=== fil_actions
* [Agrandir la photo d'Inès #cost:10 #do:check:photo #key:photo] -> check_photo
* [Ouvrir la capture de Karim #cost:10 #do:check:capture #key:capture] -> check_capture
* [Réécouter le vocal #cost:10 #do:check:vocal #key:vocal] -> check_vocal
* [Regarder le plan du quartier #cost:10 #do:check:plan #key:plan] -> check_plan
* [Dis-lui de monter #cost:4 #do:leave:ines #key:monter]
  Tu écris à Inès : « monte chez moi à 20 h et attends-moi, c'est ouvert ». Dans le salon, six personnes arrêtent de respirer.
+ -> DONE
- -> DONE


// ---------- Vérifications : ce qu'Inès sait ----------

=== check_photo
Tu agrandis la photo d'Inès.
{ photo_repere:
- "poste": Photo d'Inès, 19:38 : un banc devant la poste. « j'y suis depuis 19 h, je regarde passer tout le monde. personne que je connais » #fact:photo_repere
- "cinema": Photo d'Inès, 19:38 : un banc devant le cinéma. « j'y suis depuis 19 h, je regarde passer tout le monde. personne que je connais » #fact:photo_repere
- else: Photo d'Inès, 19:38 : un banc devant la fontaine. « j'y suis depuis 19 h, je regarde passer tout le monde. personne que je connais » #fact:photo_repere
}
-> DONE

=== check_capture
Ce que les autres ont écrit à Inès. Tout est arrivé, hélas.
{ message_repere:
- "poste": Zoé à Inès, 19:38 : « je poireaute devant la poste depuis 19 h. je regarde passer tout le monde. personne qu'on connaît » #fact:message_repere
- "cinema": Zoé à Inès, 19:38 : « je poireaute devant le cinéma depuis 19 h. je regarde passer tout le monde. personne qu'on connaît » #fact:message_repere
- else: Zoé à Inès, 19:38 : « je poireaute devant la fontaine depuis 19 h. je regarde passer tout le monde. personne qu'on connaît » #fact:message_repere
}
{ message_retour:
- "bus": Malo à Inès, à propos de toi : « sa carte de bus est chez moi jusqu'à lundi. et sans carte tu montes pas, même si tu pleures. j'ai essayé » #fact:message_retour
- "velo": Malo à Inès, à propos de toi : « son vélo est chez moi jusqu'à dimanche. y en a plus un à louer, et personne prête le sien. j'ai demandé » #fact:message_retour
- else: Malo à Inès, à propos de toi : « c'est une entorse. le docteur a dit bus oui, vélo oui, marcher non » #fact:message_retour
}
-> DONE

=== check_vocal
Tu réécoutes le vocal, comme Inès l'a entendu.
{ vocal_bruit:
- "tele": Vocal de 19:31 : Karim demande où est sa veste. Derrière lui, tout le monde répond en même temps : « T'es assis dessus. » #fact:vocal_bruit
- "enfants": Vocal de 19:31 : Karim respire. Derrière lui, ça parle ou ça chante, difficile à dire. Mais que des voix graves. La plus jeune a mué au siècle dernier. #fact:vocal_bruit
- else: Vocal de 19:31 : Karim respire. Derrière lui, quelqu'un demande : « Vous chantez, vous ? » Réponse générale : « Jamais. » #fact:vocal_bruit
}
-> DONE

=== check_plan
Tu ouvres le plan. Inès a le même. Ce qui n'y est pas n'est pas interdit.
{ plan_piscine_porte:
- "poste": Piscine : une seule porte, juste en face de la poste. #fact:plan_piscine_porte
- "cinema": Piscine : une seule porte, juste en face du cinéma. #fact:plan_piscine_porte
- else: Piscine : une seule porte, juste en face de la fontaine. #fact:plan_piscine_porte
}
{annonce_tele(plan_piscine_bruit, permis_piscine_bruit)}{annonce_enfants(plan_piscine_bruit, permis_piscine_bruit)}{annonce_chorale(plan_piscine_bruit, permis_piscine_bruit)} #fact:plan_piscine_bruit #alone:Piscine
{annonce_bus(plan_piscine_retour, permis_piscine_retour)}{annonce_velo(plan_piscine_retour, permis_piscine_retour)}{annonce_pied(plan_piscine_retour, permis_piscine_retour)} #fact:plan_piscine_retour #alone:Piscine
{ plan_supermarche_porte:
- "poste": Supermarché : une seule porte, juste en face de la poste. #fact:plan_supermarche_porte
- "cinema": Supermarché : une seule porte, juste en face du cinéma. #fact:plan_supermarche_porte
- else: Supermarché : une seule porte, juste en face de la fontaine. #fact:plan_supermarche_porte
}
{annonce_tele(plan_supermarche_bruit, permis_supermarche_bruit)}{annonce_enfants(plan_supermarche_bruit, permis_supermarche_bruit)}{annonce_chorale(plan_supermarche_bruit, permis_supermarche_bruit)} #fact:plan_supermarche_bruit #alone:Supermarché
{annonce_bus(plan_supermarche_retour, permis_supermarche_retour)}{annonce_velo(plan_supermarche_retour, permis_supermarche_retour)}{annonce_pied(plan_supermarche_retour, permis_supermarche_retour)} #fact:plan_supermarche_retour #alone:Supermarché
{ plan_bibliotheque_porte:
- "poste": Bibliothèque : une seule porte, juste en face de la poste. #fact:plan_bibliotheque_porte
- "cinema": Bibliothèque : une seule porte, juste en face du cinéma. #fact:plan_bibliotheque_porte
- else: Bibliothèque : une seule porte, juste en face de la fontaine. #fact:plan_bibliotheque_porte
}
{annonce_tele(plan_bibliotheque_bruit, permis_bibliotheque_bruit)}{annonce_enfants(plan_bibliotheque_bruit, permis_bibliotheque_bruit)}{annonce_chorale(plan_bibliotheque_bruit, permis_bibliotheque_bruit)} #fact:plan_bibliotheque_bruit #alone:Bibliothèque
{annonce_bus(plan_bibliotheque_retour, permis_bibliotheque_retour)}{annonce_velo(plan_bibliotheque_retour, permis_bibliotheque_retour)}{annonce_pied(plan_bibliotheque_retour, permis_bibliotheque_retour)} #fact:plan_bibliotheque_retour #alone:Bibliothèque
-> DONE


// Les annonces du plan : « Nom : ce qu'il en est. » L'écran met chacune sur sa ligne, avec son nom et son dessin
// (src/episodes/surprise/map.ts). Même phrase, qu'elle écarte ou qu'elle permette : seul le jour ou l'heure change.
// Toujours dans l'ordre des boutons : l'ordre ne dit pas laquelle est écartée.
=== function annonce_tele(exclu, permis)
{ exclu == "tele":
  ~ return " Télé : une seule ici, éteinte dès 19 h."
}
{ permis == "tele":
  ~ return " Télé : une seule ici, éteinte dès 21 h."
}
~ return ""

=== function annonce_enfants(exclu, permis)
{ exclu == "enfants":
  ~ return " Enfants : tous partis à 18 h."
}
{ permis == "enfants":
  ~ return " Enfants : tous partis à 20 h."
}
~ return ""

=== function annonce_chorale(exclu, permis)
{ exclu == "chorale":
  ~ return " Chant : rien que le mardi."
}
{ permis == "chorale":
  ~ return " Chant : rien que le vendredi."
}
~ return ""

=== function annonce_bus(exclu, permis)
{ exclu == "bus":
  ~ return " Bus : un seul arrêt, dernier passage à 19:20."
}
{ permis == "bus":
  ~ return " Bus : un seul arrêt, dernier passage à 23:20."
}
~ return ""

=== function annonce_velo(exclu, permis)
{ exclu == "velo":
  ~ return " Vélos : garage obligatoire, fermé dès 19:35."
}
{ permis == "velo":
  ~ return " Vélos : garage obligatoire, fermé dès 23:35."
}
~ return ""

=== function annonce_pied(exclu, permis)
{ exclu == "pied":
  ~ return " Passerelle : seul chemin à pied, fermée dès 19:35."
}
{ permis == "pied":
  ~ return " Passerelle : seul chemin à pied, fermée dès 23:35."
}
~ return ""


// ---------- Ce que l'écran de fin ajoute ----------

// Pourquoi l'excuse ne tenait pas, en une ligne, sous la phrase et le fait.
=== pourquoi
{ fait_decisif:
- "photo_repere": Pour entrer à 19:15, il fallait passer devant Inès.
- "message_repere": Pour entrer à 19:15, il fallait passer devant Zoé. Elle n'y était pas, mais Inès la croit.
- "vocal_bruit":
  { excuse_refusee:
  - "tele": Une télé ne répond pas quand on lui parle.
  - "enfants": Aucun enfant n'a cette voix-là.
  - else: Une chorale chante. Au moins de temps en temps.
  }
- "message_retour":
  { excuse_refusee:
  - "bus": Pas de carte, pas de bus.
  - "velo": Ton vélo est chez Malo, et il n'en reste pas un autre.
  - else: Le docteur a dit non.
  }
- else:
  { excuse_refusee:
  - "tele": Le vocal est de 19:31. La télé était déjà éteinte.
  - "enfants": Le vocal est de 19:31. Les enfants étaient partis depuis longtemps.
  - "chorale": On est vendredi.
  - "bus": Tu pars à 20 h. Le dernier bus est loin.
  - "velo": Tu pars à 20 h. Ton vélo est enfermé jusqu'à demain.
  - else: Tu pars à 20 h. La passerelle est fermée, et il n'y a pas d'autre chemin.
  }
}
-> DONE

// Sans faux pas : ce qu'Inès pensait de chaque réponse. Elle le dit après la fête.

=== avis_piscine
la piscine, en janvier. j'ai trouvé ça courageux #from:ines
-> DONE

=== avis_supermarche
le supermarché. j'ai failli te demander du beurre #from:ines
-> DONE

=== avis_bibliotheque
la bibliothèque. du coup je t'ai écrit plus bas, par respect #from:ines
-> DONE

=== avis_tele
une télé. ça avait l'air mieux que ma soirée #from:ines
-> DONE

=== avis_enfants
un groupe d'enfants. j'ai eu une pensée pour toi #from:ines
-> DONE

=== avis_chorale
une chorale. j'ai réécouté deux fois. j'ai trouvé ça moyen #from:ines
-> DONE

=== avis_bus
le bus. là, j'ai arrêté de douter. personne invente le bus #from:ines
-> DONE

=== avis_velo
à vélo, la nuit. dans ma tête, je t'ai mis un casque #from:ines
-> DONE

=== avis_pied
à pied. j'ai failli venir à ta rencontre. t'as eu chaud #from:ines
-> DONE


// ---------- Fins ----------

=== fin_rentre
Inès ouvre la porte. Sept voix crient en même temps, à peu près le même mot.
Pour une fois, elle n'a rien vu venir. Elle ouvre la bouche, et il n'en sort rien.
{ saveur:
- 0: {ines_1:« J'ai planté un pigeon pour vous »|« J'avais prévu de m'ennuyer »}, dit-elle enfin. Jeanne déplie son discours.
- 1: Quelqu'un allume. Idriss tient la main de Léo, qui dort.
- else: On sonne. C'est la mère de Karim, avec un plat pour douze.
}
Ton téléphone affiche encore 1 %. Personne ne le regarde.
-> DONE

=== fin_eteint
Ton écran s'éteint pendant l'envoi. Dans le noir, sept personnes se demandent si c'est parti.
La porte s'ouvre. Zoé allume les bougies, vite. Inès fait « ouf », et les souffle par erreur.
Elle a quand même droit à un vœu. Elle demande l'interrupteur.
-> DONE

=== fin_hasard
Inès ouvre la porte et joue l'étonnée. Plutôt bien, une main sur le cœur.
Karim l'avait invitée : « On fait une surprise à Inès, tu viens ? » Elle a passé une heure sur un banc pour ne rien gâcher.
Au moment du gâteau, elle te dit tout bas : « Tes excuses, je les garde. Surtout la mauvaise. »
-> DONE

=== fin_arnaque
{ saveur:
- 0: Inès ouvre la porte. Malo est assis au milieu d'un carton. Jeanne lève une main : « Je n'en suis qu'à la page un. »
- 1: Inès ouvre la porte, et allume. Idriss tient une main. Tout le monde regarde les siennes.
- else: Inès ouvre la porte. Karim est au téléphone. « Elle est déjà là, maman. Je te rappelle. »
}
Tout le monde crie « surprise », mais pas ensemble.
Inès regarde le gâteau, puis vous. « Je redescends. On la refait ? »
-> DONE

=== ecran_eteint
Ton écran s'éteint avant que le message parte.
-> DONE

// Pourquoi, d'abord : l'écran, ou l'heure. ecran_eteint l'a déjà dit à qui a voulu partir.
=== fin_vu
{ batterie_vide:
  { parti == "": Ton écran s'éteint. }
  { bavardages > 0: Les blagues, ça consomme. }
- else:
  Il est 20:00, et tu n'as pas dit à Inès de monter.
}
{ tout_tient: {faux_pas > 0:Tes trois réponses ont fini par tenir|Tes trois réponses tenaient}. Il manquait juste « monte ». }
Plus de réponse. Inès s'inquiète, et elle monte avec une soupe.
Elle allume. Sept personnes accroupies la regardent. « Surprise », dit Idriss, tout doucement.
C'est elle qui vous a eus. Et il y a de la soupe pour huit.
-> DONE
