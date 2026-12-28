// Bouge pas, nuit 2, Le festival : tous les textes de la partie.
//
// Lignes : #from: zoe, karim, info, meteo, objets ou moi (sans étiquette : récit), #caption: sous-titre d'un son.
// #phrase: une des neuf phrases qu'on peut confronter. #fact: un fait qu'on peut opposer à une phrase.
// Le jeu recopie ces lignes telles quelles dans l'écran de confrontation : elles doivent se comprendre seules.
// Choix : #cost: prix, #do: action, #key: nom unique dans tout le fichier.
//
// present : "zoe", "karim" ou "info", la seule personne qui attend vraiment.
// saveur : 0, 1 ou 2, tirée au hasard. Elle choisit une des trois versions des messages d'ambiance,
// des faits sans rapport et des petites phrases après une question. Rien d'autre n'en dépend.
// parti, trouves : écrits juste avant la fin. Où le joueur est allé ("" s'il n'est pas parti), et combien
// de phrases fausses il a prouvées. Pour les fin_* seulement.
// v_* : la version de chaque phrase, 1 ou 2.
// e_* : ce que vaut son fait. "ok", il colle. "odd", bizarre mais vrai. "lie", il contredit la phrase.
//
// Trois sujets ont deux phrases, celle de l'intéressé et celle d'un témoin :
// T, les tentes : TZ (Zoé), TF (Info Festival). V, la voiture : VK (Karim), VZ (Zoé). N, la navette : NF (Info Festival), NK (Karim).
// Deux phrases vraies s'accordent, deux phrases fausses aussi. Si une seule est fausse, elles se contredisent.
// PZ, PK et PF sont les phrases que chacun dit sur lui seul. Elles seules peuvent être bizarres.
//
// Le fait qui contredit une version est mot pour mot celui qui colle à l'autre.
// Lu seul, il n'apprend donc rien. Garder cette règle en changeant un texte.
// La phrase et le fait ne partagent jamais le mot qui les relie. Le lien est dans le décor (le ruisseau, la fin
// du concert) ou connu de tous (ce qu'on fait dans des autos tamponneuses).
// Une phrase vraie reste vraie quand la personne n'est pas là, et aucun fait ne dit si quelqu'un est là.
//
// Hors des fin_*, un texte ne dépend jamais de present.
//
// Une version de plus ne donne ni heure, ni lieu, ni personne, ni couleur que le joueur pourrait opposer
// à autre chose, et se lit aussi vite que les autres. Un même fait garde son étiquette dans ses trois versions.

VAR present = "zoe"
VAR saveur = 0
VAR v_TZ = 1
VAR v_TF = 1
VAR v_VK = 1
VAR v_VZ = 1
VAR v_NF = 1
VAR v_NK = 1
VAR v_PZ = 1
VAR v_PK = 1
VAR v_PF = 1
VAR e_TZ = "ok"
VAR e_TF = "ok"
VAR e_VK = "ok"
VAR e_VZ = "ok"
VAR e_NF = "ok"
VAR e_NK = "ok"
VAR e_PZ = "ok"
VAR e_PK = "ok"
VAR e_PF = "ok"

// Ce que le joueur envoie quand il confronte.
VAR phrase_citee = ""
VAR fait_cite = ""

VAR parti = ""
VAR trouves = 0

-> DONE

// La version de la phrase que le fait confirme.
=== function confirme(etat, version)
{ etat == "lie":
  ~ return 3 - version
}
~ return version


// ---------- Écran verrouillé ----------

=== decor
Dimanche 18 juillet 2027. Le dernier concert a fini à 01:40.
Le ruisseau a débordé à 01:20. Une seule allée du camping a été évacuée, tentes comprises : celle qui le longe.
-> DONE


// ---------- Messages de Zoé ----------

=== zoe_0
t'es où ?? je t'attends aux tentes #from:zoe
nos tentes sont toujours allée des {v_TZ == 1:pins|tilleuls} #from:zoe #phrase:TZ
-> DONE

=== zoe_1
{ saveur:
- 0:
  y a une chaussure devant moi. une seule #from:zoe
  elle a l'air d'attendre quelqu'un, elle aussi #from:zoe
- 1:
  quelqu'un ronfle en rythme #from:zoe
  j'ai failli applaudir à la fin du morceau #from:zoe
- else:
  j'ai de la boue jusque dans mes projets #from:zoe
  si tu trouves ma chaussette, garde-la #from:zoe
}
-> DONE

=== zoe_2
{ saveur:
- 0:
  si je m'endors c'est pas contre toi #from:zoe
  c'est pour moi #from:zoe
- 1:
  j'ai enlevé mes bottes #from:zoe
  tout le monde regrette #from:zoe
- else:
  y a une limace sur mon sac #from:zoe
  on a sympathisé #from:zoe
}
-> DONE


// ---------- Messages de Karim ----------

=== karim_0
C'est Karim, ton covoiturage. Je t'attends au parking nord. #from:karim
{ v_VK == 1:
  Ma voiture a trois rangées de sièges. Tu choisis la tienne. #from:karim #phrase:VK
- else:
  Ma voiture a deux sièges. Y en a un de pris, c'est le mien. #from:karim #phrase:VK
}
-> DONE

=== karim_1
{ saveur:
- 0:
  Avant de monter, tu tapes tes bottes. #from:karim
  Les deux. #from:karim
- 1:
  La boue, elle voyage dehors. #from:karim
  Toi, on verra. #from:karim
- else:
  Pas de frites dans la voiture. #from:karim
  On a eu un drame. #from:karim
}
-> DONE

=== karim_2
{ saveur:
- 0:
  J'écoute un podcast sur le sommeil. #from:karim
  Il est très bien fait. #from:karim
- 1:
  Ma mère demande si t'as mangé. #from:karim
  J'ai dit oui. Tiens-t'en à ça. #from:karim
- else:
  J'ai nettoyé le pare-brise. #from:karim
  Côté dedans. C'est un début. #from:karim
}
-> DONE


// ---------- Messages d'Info Festival ----------

=== info_0
Bonsoir. Une place vous est gardée dans la navette, porte sud. #from:info
Prochaine navette : {v_NF == 1:02:40|03:10}. #from:info #phrase:NF
-> DONE

=== info_1
{ saveur:
- 0:
  Rappel : la boue n'est pas une attraction. #from:info
  La file d'attente est donc dissoute. #from:info
- 1:
  Rappel : les bracelets ne se mangent pas. #from:info
  Cette règle a une histoire. #from:info
- else:
  Rappel : on ne caresse pas les barrières. #from:info
  Elles sont en service. #from:info
}
-> DONE

=== info_2
{ saveur:
- 0:
  Ceci est un message automatique. #from:info
  Je les tape tous à la main. #from:info
- 1:
  Votre confort est notre priorité. #from:info
  La mienne serait une soupe. #from:info
- else:
  Un questionnaire vous sera envoyé. #from:info
  Soyez gentil, c'est moi qui lis. #from:info
}
-> DONE


// ---------- Notifications : titre gratuit, contenu payant ----------

=== meteo_0
{ saveur:
- 0: Météo : la pluie, c'est fini. #from:meteo
- 1: Météo : il ne pleut plus. Promis. #from:meteo
- else: Météo : fin de la pluie. Bravo. #from:meteo
}
-> DONE

=== meteo_0_ouvert
{ saveur:
- 0:
  Le ciel se dégage sur tout le département. #from:meteo
  Le sol, lui, n'a pas été prévenu. #from:meteo
- 1:
  Température : douce. Ressenti : marécage. #from:meteo
  Vos chaussettes ne sont pas couvertes. #from:meteo
- else:
  Le vent se calme aussi. Il s'excuse. #from:meteo
  Les ponchos envolés seront cités au bulletin. #from:meteo
}
-> DONE

=== meteo_1
{ saveur:
- 0: Météo : un petit nuage vous suit. #from:meteo
- 1: Météo : brouillard, vers le bas. #from:meteo
- else: Météo : étoiles, vers le haut. #from:meteo
}
-> DONE

=== meteo_1_ouvert
{ saveur:
- 0:
  C'est sa première sortie. Il débute. #from:meteo
  Ne courez pas, il croirait à un jeu. #from:meteo
- 1:
  Visibilité : vos genoux, par moments. #from:meteo
  Marchez lentement, avec conviction. #from:meteo
- else:
  Nombre d'étoiles : normal pour la saison. #from:meteo
  La lune fait ce qu'elle peut. #from:meteo
}
-> DONE

=== objets_0
{ saveur:
- 0: Objets trouvés : une botte gauche. #from:objets
- 1: Objets trouvés : un dentier, propre. #from:objets
- else: Objets trouvés : un poncho, trempé. #from:objets
}
-> DONE

=== objets_0_ouvert
{ saveur:
- 0:
  Elle s'est fait des amies. Toutes gauches. #from:objets
  Si vous avez la droite, venez en parler. #from:objets
- 1:
  Il a été retrouvé souriant. #from:objets
  Merci de décrire le vôtre sans nous le montrer. #from:objets
- else:
  Quatre personnes le réclament. Il hésite. #from:objets
  Aucune ne se souvient de l'avoir porté. #from:objets
}
-> DONE

=== dernier_appel
{ saveur:
- 0: Objets trouvés : on ferme. Les objets restent entre eux. #from:objets
- 1: Objets trouvés : on ferme. Un parapluie garde la caisse. #from:objets
- else: Objets trouvés : on ferme. Perdez vos affaires plus tard. #from:objets
}
Si tu dois aller quelque part, c'est maintenant.
-> DONE


// ---------- Fil de Zoé ----------

=== fil_zoe
* [Tu connais la voiture de Karim ? #cost:3 #do:reply:zoe #key:zoe_voiture]
  Tu connais la voiture de Karim ? #from:moi
  { v_VZ == 1:
    dans la voiture de karim, y a une banquette derrière la banquette #from:zoe #phrase:VZ
  - else:
    dans la voiture de karim, t'es devant ou t'es dehors #from:zoe #phrase:VZ
  }
  { saveur:
  - 0: et ça sent le sapin. plusieurs sapins #from:zoe
  - 1: et y a un seul cd. tu vas l'aimer, de force #from:zoe
  - else: et le chauffage a deux positions, non et désert #from:zoe
  }
* [T'es partie quand du concert ? #cost:3 #do:reply:zoe #key:zoe_concert]
  T'es partie quand du concert ? #from:moi
  { v_PZ == 1:
    au dernier concert, je suis partie avant le rappel, et j'y suis pas retournée #from:zoe #phrase:PZ
  - else:
    au dernier concert, j'ai pas quitté la scène avant la toute fin #from:zoe #phrase:PZ
  }
  { saveur:
  - 0: j'ai dansé avec un grand timide. c'était un poteau #from:zoe
  - 1: j'ai plus de voix. les gens autour ont l'air contents #from:zoe
  - else: j'ai chanté toutes les paroles. d'une autre chanson #from:zoe
  }
* [Attends-moi, j'arrive. #cost:3 #do:reply:zoe #key:zoe_attends]
  Attends-moi, j'arrive. #from:moi
  { saveur:
  - 0: « j'arrive » genre tu marches, ou genre tu y penses #from:zoe
  - 1: prends ton temps. enfin non. enfin si. enfin viens #from:zoe
  - else: ok. j'apprends la patience, j'en suis au début #from:zoe
  }
+ -> DONE
- -> DONE

// Suit toute réponse à une accusation, l'esquive comprise. Ne dépend jamais de qui est là.
=== stop_zoe
une accusation par personne, t'as eu la mienne. moi je bouge pas #from:zoe
-> DONE


// ---------- Fil de Karim ----------

=== fil_karim
* [Et la navette, elle roule encore ? #cost:3 #do:reply:karim #key:karim_navette]
  Et la navette, elle roule encore ? #from:moi
  Cette nuit, y a {v_NK == 1:plus de navette après|pas de navette avant} trois heures. #from:karim #phrase:NK
  { saveur:
  - 0: Je l'ai prise une fois. Après, j'ai passé le permis. #from:karim
  - 1: Dedans, les gens chantent. En canon. Je te préviens. #from:karim
  - else: Remarque, dedans, on dort debout. Ça fait gagner du temps. #from:karim
  }
* [Tu passes par où ? #cost:3 #do:reply:karim #key:karim_route]
  Tu passes par où ? #from:moi
  Mon trajet passe par {v_PK == 1:la forêt|le village}, c'est marqué sur l'appli. #from:karim #phrase:PK
  { saveur:
  - 0: Si t'as mal au cœur, tu le dis avant. Pas pendant. #from:karim
  - 1: Tu tiens pas la carte. J'ai déjà perdu un ami comme ça. #from:karim
  - else: Le GPS a une voix. Avec moi, elle soupire. #from:karim
  }
* [Attends-moi, j'arrive. #cost:3 #do:reply:karim #key:karim_attends]
  Attends-moi, j'arrive. #from:moi
  { saveur:
  - 0: J'attends. C'est la moitié du métier. #from:karim
  - 1: Prends ton temps. Mais prends-le vite. #from:karim
  - else: Tout le monde arrive. Personne vient. #from:karim
  }
+ -> DONE
- -> DONE

=== stop_karim
Une accusation par personne, t'as eu la mienne. Je t'en veux pas, je reste là. #from:karim
-> DONE


// ---------- Fil d'Info Festival ----------

=== fil_info
* [Il se passe quoi au camping ? #cost:3 #do:reply:info #key:info_camping]
  Il se passe quoi au camping ? #from:moi
  Allée des {v_TF == 1:Tilleuls|Pins} évacuée à 01:30. Toutes ses tentes ont été déplacées. #from:info #phrase:TF
  { saveur:
  - 0: Certains occupants dormaient. Ils dorment toujours, plus loin. #from:info
  - 1: Un réchaud manque à l'appel. Il se reconnaîtra. #from:info
  - else: Merci de ne pas vous attacher à la tente d'un autre. #from:info
  }
* [La navette part d'où, exactement ? #cost:3 #do:reply:info #key:info_depart]
  La navette part d'où, exactement ? #from:moi
  Départ de la navette : porte sud, {v_PF == 1:au pied de la grande roue|devant les autos tamponneuses}. #from:info #phrase:PF
  { saveur:
  - 0: Merci de former une file, même si vous êtes seul. #from:info
  - 1: Les adieux sont limités à deux par passager. #from:info
  - else: Les bottes voyagent aux pieds, jamais aux mains. #from:info
  }
* [Attendez-moi, j'arrive. #cost:3 #do:reply:info #key:info_attends]
  Attendez-moi, j'arrive. #from:moi
  { saveur:
  - 0: Votre demande est enregistrée. J'ai écrit « ok » sur ma main. #from:info
  - 1: Votre retard est accepté. Le mien l'a été aussi, en son temps. #from:info
  - else: Info Festival ne court après personne. Il l'a fait une fois. #from:info
  }
+ -> DONE
- -> DONE

=== stop_info
Une accusation par personne : la nôtre est utilisée. Votre place reste gardée. #from:info
-> DONE


// ---------- Actions communes ----------

=== fil_actions
* [Ouvrir les vidéos de Zoé #cost:8 #do:check:video #key:video] -> check_video
* [Ouvrir l'appli de covoiturage #cost:8 #do:check:app #key:app] -> check_app
* [Éclairer le dos du billet #cost:8 #do:check:billet #key:billet] -> check_billet
* [Ouvrir le plan #cost:8 #do:check:plan #key:plan] -> check_plan
* [Lire la météo #cost:2 #do:open:meteo_0 #key:ouvrir_meteo_0] -> meteo_0_ouvert
* [Lire l'autre météo #cost:2 #do:open:meteo_1 #key:ouvrir_meteo_1] -> meteo_1_ouvert
* [Voir l'objet trouvé #cost:2 #do:open:objets_0 #key:ouvrir_objets_0] -> objets_0_ouvert
* [Aller aux tentes #cost:15 #do:leave:zoe #key:partir_zoe]
  Tu marches vers les tentes. La boue te retient, par affection.
* [Aller au parking nord #cost:15 #do:leave:karim #key:partir_karim]
  Tu marches vers le parking nord. Tes bottes font un bruit de soupe.
* [Aller à la porte sud #cost:15 #do:leave:info #key:partir_info]
  Tu marches vers la porte sud. Un ballon te double.
+ -> DONE
- -> DONE


// ---------- Vérifications : des faits, jamais de conclusion ----------

=== check_video
Zoé t'a envoyé des vidéos toute la soirée. Tu ouvres les dernières.
{ e_PZ == "odd":
  { v_PZ == 1:
    Vidéo filmée par Zoé à 01:35. Les musiciens reviennent, la foule hurle, ils reprennent leurs guitares, et l'image se fige : « Chargement… » #fact:concert #caption:[foule qui hurle, enceintes, puis plus rien]
  - else:
    Vidéo filmée par Zoé, reçue à 01:35. Une longue file devant les toilettes sèches. La musique est loin. Dessous : « Filmée à 21:20 ». #fact:concert #caption:[pas dans la boue, musique au loin]
  }
- else:
  { confirme(e_PZ, v_PZ) == 1:
    Vidéo filmée par Zoé à 01:35. Une longue file devant les toilettes sèches. La musique est loin. Zoé compte les gens devant elle. #fact:concert #caption:[pas dans la boue, musique au loin]
  - else:
    Vidéo filmée par Zoé à 01:35. Les musiciens reviennent, la foule hurle, ils reprennent leurs guitares. Zoé perd un poncho. #fact:concert #caption:[foule qui hurle, enceintes, puis des guitares]
  }
}
{ saveur:
- 0: Autre vidéo : l'intérieur d'une poche. Elle a déjà deux likes. #fact:poche
- 1: Autre vidéo : le sol, de plus en plus près. Elle s'arrête là. #fact:poche
- else: Autre vidéo : un pouce, très net. Derrière, sûrement un festival. #fact:poche
}
{ saveur:
- 0: Encore une : un inconnu danse avec une chaise. La chaise mène. #fact:danse
- 1: Encore une : un chien fixe un hot-dog. Le hot-dog baisse les yeux. #fact:danse
- else: Encore une : quelqu'un gonfle un matelas. Le matelas gagne. #fact:danse
}
-> DONE

=== check_app
L'appli te demande si tu as passé un bon trajet. Pas encore.
{ confirme(e_VK, v_VK) == 1:
  Karim, une seule voiture depuis ses débuts : un monospace. Dernier avis : « Avec mes quatre enfants et leur père, il restait un coin pour bouder. » #fact:voiture
- else:
  Karim, une seule voiture depuis ses débuts : un petit coupé. Dernier avis : « Une fois Karim et moi assis, il restait la place d'un sandwich. » #fact:voiture
}
{ e_PK == "odd":
  { v_PK == 1:
    Itinéraire de Karim pour cette nuit, publié à midi : « Église, mairie, boulangerie, voie rapide. » Modifié à 01:45 : « Sangliers jusqu'à la voie rapide. » #fact:trajet
  - else:
    Itinéraire de Karim pour cette nuit, publié à midi : « Sangliers jusqu'à la voie rapide. » Modifié à 01:45 : « Église, mairie, boulangerie, voie rapide. » #fact:trajet
  }
- else:
  Itinéraire de Karim pour cette nuit, publié à midi, jamais modifié depuis : « {confirme(e_PK, v_PK) == 1:Sangliers jusqu'à la voie rapide|Église, mairie, boulangerie, voie rapide}. » #fact:trajet
}
{ saveur:
- 0: Préférences de Karim : ni fumée, ni kebab, un chien à la rigueur. #fact:preferences
- 1: Préférences de Karim : ni miettes, ni politique, ni les deux. #fact:preferences
- else: Préférences de Karim : on parle ou on se tait, mais on choisit. #fact:preferences
}
-> DONE

=== check_billet
Tu éclaires le dos du billet avec ton écran. C'est écrit petit.
{ confirme(e_NF, v_NF) == 1:
  Navettes : dernier départ une heure après la fin du dernier concert. Aucun départ ensuite, même en insistant. #fact:navettes
- else:
  Navettes : premier départ une heure et demie après la fin du dernier concert. Aucun départ avant, même en insistant. #fact:navettes
}
{ saveur:
- 0: Interdits sur le site : bouteilles en verre, trottinettes, poneys. #fact:interdits
- 1: Interdits sur le site : échelles, tambours, bonnes idées. #fact:interdits
- else: Interdits sur le site : drones, sifflets, demandes en mariage. #fact:interdits
}
{ saveur:
- 0: Encore plus petit : « Ce billet n'est pas un mouchoir. » #fact:mention
- 1: Encore plus petit : « Vous avez de très bons yeux. » #fact:mention
- else: Encore plus petit : « Ce billet ne flotte pas. » #fact:mention
}
-> DONE

=== check_plan
Le plan s'ouvre. Il a pris l'eau, lui aussi.
Camping : l'allée des Pins borde le verger, l'allée des Tilleuls borde le maïs. Le ruisseau coule côté {confirme(e_TZ, v_TZ) == 1:maïs|verger}. #fact:camping
{ e_PF == "odd":
  Arrêt de la navette, porte sud, un seul manège à côté. Avis de l'été dernier : « Les gens {v_PF == 1:se rentrent dedans exprès, puis s'excusent|montent, admirent la vue, puis veulent descendre}. » Avis de ce soir : « L'arrêt a changé de place. Ici, les gens {v_PF == 1:montent, admirent la vue, puis veulent descendre|se rentrent dedans exprès, puis s'excusent}. » #fact:manege
- else:
  Arrêt de la navette, porte sud, un seul manège à côté. Avis de l'été dernier : « Rien vu, j'avais une glace. » Avis de ce soir : « Ici, les gens {confirme(e_PF, v_PF) == 1:montent, admirent la vue, puis veulent descendre|se rentrent dedans exprès, puis s'excusent}. » #fact:manege
}
{ saveur:
- 0: Stand de crêpes : « fermé », écrit à la main. Dessous : « vraiment ». #fact:stand
- 1: Stand de gaufres : 3,9 étoiles. « On a mangé debout, de joie. » #fact:stand
- else: Espace détente : un hamac, et une liste d'attente pour le hamac. #fact:stand
}
-> DONE


// ---------- Confronter ----------

=== confronter
Tu me dis « {phrase_citee} » #from:moi
Et moi, j'ai ça. {fait_cite} #from:moi
-> DONE

// Le mensonge : la personne nomme le fait, et refuse d'y répondre.

=== esquive_TZ
le ruisseau, le {v_TZ == 1:verger|maïs}, il est deux heures du mat et tu fais de la géo. viens #from:zoe
-> DONE

=== esquive_VZ
{ v_VZ == 1:
  un sandwich, ok. on parle de sa voiture ou de ta nuit ? viens #from:zoe
- else:
  quatre enfants qui boudent, ok. on parle de sa voiture ou de ta nuit ? viens #from:zoe
}
-> DONE

=== esquive_PZ
{ v_PZ == 1:
  des guitares, une foule, waouh, une enquête. tu refais ma soirée ou tu viens ? #from:zoe
- else:
  une file de toilettes, waouh, une enquête. tu refais ma soirée ou tu viens ? #from:zoe
}
-> DONE

=== esquive_VK
{ v_VK == 1:
  Un sandwich, un sandwich. Tu montes ou tu notes ? Allez, viens. #from:karim
- else:
  Quatre enfants, un père. Tu montes ou tu notes ? Allez, viens. #from:karim
}
-> DONE

=== esquive_NK
Le dos du billet. À cette heure-ci. Je vais pas me fâcher avec un billet. Allez, viens. #from:karim
-> DONE

=== esquive_PK
{ v_PK == 1:
  L'église, la boulangerie. T'as faim ou tu cherches les ennuis ? Allez, viens. #from:karim
- else:
  Des sangliers, des sangliers. T'es chasseur ou t'es passager ? Allez, viens. #from:karim
}
-> DONE

=== esquive_TF
Votre remarque sur le ruisseau a été transmise au ruisseau. Rejoignez la porte sud. #from:info
-> DONE

=== esquive_NF
Le dos du billet n'engage que le dos du billet. Rejoignez la porte sud. #from:info
-> DONE

=== esquive_PF
Info Festival ne commente pas les gens qui {v_PF == 1:se rentrent dedans|admirent la vue}. Rejoignez la porte sud. #from:info
-> DONE

// Le détail bizarre : la personne l'explique avec ce que le joueur a sous les yeux.

=== explique_PZ
{ v_PZ == 1:
  lis à la fin : « chargement ». un vrai concert, ça charge pas. je filmais l'écran de la buvette, de loin #from:zoe
- else:
  lis dessous : filmée à 21:20. c'était pas encore le dernier concert. le réseau l'a digérée toute la soirée #from:zoe
}
-> DONE

=== explique_PK
Midi, c'était midi. À 01:45 j'ai modifié : {v_PK == 1:sangliers. Ça vit pas à la mairie, un sanglier|église, mairie, boulangerie. Ça pousse pas dans les bois}. #from:karim
-> DONE

=== explique_PF
L'avis de l'été dernier date de l'été dernier. L'arrêt a changé de place, l'avis non. Celui de ce soir est à jour, et nous en sommes fiers. #from:info
-> DONE

// Le fait parle du même sujet sans contredire la phrase.

=== accord_zoe
ça dit pas le contraire. et moi je suis vexée #from:zoe
-> DONE

=== accord_karim
Ça dit pas le contraire. T'accuses tous les gens qui te ramènent ? #from:karim
-> DONE

=== accord_info
Ce document ne dit pas le contraire. L'accusation, elle, a été ressentie. #from:info
-> DONE

// Rien à voir.

=== rapport_zoe
je vois pas le rapport entre les deux. et j'ai cherché #from:zoe
-> DONE

=== rapport_karim
Je vois pas le rapport entre les deux. #from:karim
-> DONE

=== rapport_info
Aucun rapport entre ces deux éléments. Nos équipes ont regardé. #from:info
-> DONE


// ---------- Fins ----------

=== fin_arnaque
{ parti:
- "zoe":
  Des tentes, il y en a. Zoé, il n'y en a pas.
  Tu te glisses dans la tienne. Quelqu'un te dit bonsoir.
  Ce n'est pas la tienne.
- "karim":
  Le parking nord est vide, et très grand.
  Ton téléphone vibre. C'est Karim : « Je suis parti. J'osais pas te le dire. »
  Il a mis un cœur. Puis il l'a retiré.
- else:
  Porte sud, un homme vend des places pour la navette. 4,90 €.
  Tu paies. La navette passe, pleine. Le chauffeur te fait coucou.
  « C'était une place pour la voir passer », dit l'homme.
}
-> DONE

=== fin_rentre
{ present:
- "zoe":
  Zoé est assise dans l'herbe, avec une couverture et une seule botte.
  Elle te fait une place. « T'as mis du temps. J'ai mangé tes gâteaux. »
- "karim":
  Karim dort contre son volant. Il ouvre un œil, puis la portière.
  « Les bottes. » Tu tapes tes bottes. « Les deux. »
- else:
  Porte sud, une dame tient une pancarte « Info Festival », à l'envers.
  « Enfin. Je n'avais plus de phrases officielles. » La navette démarre.
}
Tu enlèves tes bottes. Ton téléphone affiche encore 1 %.
-> DONE

// Bonne personne, mais il manque au moins une preuve : rien ne dit laquelle.
=== fin_hasard
On t'attendait bien là. Tu rentres, et ton téléphone affiche encore 1 %.
{ trouves == 0:
  Tu n'as rien pu prouver. Tu raconteras que tu le sentais.
- else:
  Tu avais trouvé une phrase fausse. Il en restait une autre.
  Elle te reviendra en lavant tes bottes.
}
-> DONE

=== fin_eteint
{ present:
- "zoe":
  Ton écran s'éteint au milieu des tentes. Tu finis à l'oreille : quelqu'un rit, et tu connais ce rire.
  Zoé te tend sa lampe. Elle est vide aussi.
  Vous trouvez ça très drôle, longtemps.
- "karim":
  Ton écran s'éteint dans l'herbe. Tu finis de mémoire : le parking nord. Donc le nord.
  Deux phares s'allument. C'est Karim, ou un tracteur.
  C'est Karim. Il a mis le chauffage.
- else:
  Ton écran s'éteint dans la fête foraine. Tu finis de mémoire : la porte sud, après le dernier manège.
  Une dame crie ton nom dans un mégaphone. Presque ton nom.
  La navette t'attend, portes ouvertes.
}
-> DONE

// Entre le départ et fin_vu, quand la batterie lâche en route sans avoir tout prouvé.
=== ecran_eteint
Ton écran s'éteint en route. Sans certitude, tu n'oses pas continuer.
-> DONE

=== fin_vu
Trois conversations, et le même mot en bas de chacune : Vu.
Tu rentres à pied. Le jour se lève avant que tu te couches.
Un champ de tentes ronfle. Tu lui en veux un peu.
-> DONE
