// J'ai plus de batterie, nuit 3, La coloc : tous les textes de la partie.
//
// Lignes : #from: malo, jeanne, idriss, zen, syndic ou moi (sans étiquette : récit).
// #phrase: une phrase qu'on peut renvoyer. #fact: un fait qu'on peut mettre en face.
// Le jeu recopie ces lignes telles quelles dans l'écran d'envoi : elles doivent se comprendre seules.
// Choix : #cost: prix, #do: action, #key: nom unique dans tout le fichier.
//
// Personne ne ment. Un des trois téléphones a une heure d'avance ou une heure de retard.
//
// present : "malo", "jeanne" ou "idriss", qui a caché la clé en dernier. Y aller, c'est aller à sa cachette.
// saveur : 0, 1 ou 2, tirée au hasard. Elle choisit une des trois versions des messages d'ambiance, des faits
// sans rapport et des petites phrases après une question, et une des deux façons de râler contre son téléphone.
// parti, trouves : écrits juste avant la fin. Pour les fin_* seulement.
//
// HM, HJ, HI : le moment où chacun a caché la clé. L'heure est celle de son téléphone, l'événement est daté par un fait.
// OM, OJ, OI : un autre détail, toujours vrai. Une fois sur deux, son fait montre une autre heure, qui s'explique.
// e_* : "ok", le fait colle. "odd", bizarre mais vrai. "lie", l'heure du téléphone est fausse.
//
// Un fait ne donne jamais l'heure d'un événement : il donne un début et une durée. Le joueur fait la somme.
// Rien ici ne dit quel téléphone se trompe, ni dans quel sens, ni où est la clé, avant les fin_*.

VAR present = "malo"
VAR saveur = 0
VAR v_HM = 1
VAR v_OM = 1
VAR v_HJ = 1
VAR v_OJ = 1
VAR v_HI = 1
VAR v_OI = 1
VAR e_HM = "ok"
VAR e_OM = "ok"
VAR e_HJ = "ok"
VAR e_OJ = "ok"
VAR e_HI = "ok"
VAR e_OI = "ok"

// L'heure que chacun annonce. L'heure juste n'est jamais donnée aux textes : l'écran de fin la dit.
VAR heure_malo = "22:20"
VAR heure_jeanne = "22:00"
VAR heure_idriss = "21:50"

// Ce qui date les trois événements.
VAR tram_debut = "20:58"
VAR tram_duree = "1 h 20"
VAR concert_debut = "20:30"
VAR concert_morceaux = "neuf"
VAR concert_minutes = "dix"
VAR machine_debut = "20:20"
VAR machine_duree = "1 h 25"

// Ce que le joueur envoie.
VAR phrase_citee = ""
VAR fait_cite = ""

VAR parti = ""
VAR trouves = 0
// Vrai dès que le joueur a fait son envoi, bon ou mauvais.
VAR envoye = false

-> DONE


// ---------- Écran verrouillé ----------

=== decor
Dimanche 31 octobre 2027. Personne chez vous. L'immeuble se verrouille la nuit : un seul trajet.
On a reculé d'une heure la nuit dernière. Un téléphone qui n'a pas suivi a une heure d'avance. Un téléphone resté à l'heure de Lisbonne depuis les vacances a une heure de retard. Tout le reste est à l'heure.
-> DONE


// ---------- Messages de Malo ----------

=== malo_0
yo. la clé existe, c'est déjà ça #from:malo
à {heure_malo} j'ai laissé la clé chez la voisine d'en face. le tram marqué « dernier » venait de passer #from:malo #phrase:HM
-> DONE

=== malo_1
{ saveur:
- 0: si t'as froid, saute sur place. sinon saute quand même #from:malo
- 1: le paillasson est plus confortable côté gauche. j'ai testé #from:malo
- else: j'ai mangé ton yaourt. voilà, c'est dit, je dors mieux #from:malo
}
-> DONE

=== malo_2
{ saveur:
- 0: la plante de l'escalier s'appelle Bernard. dis-lui bonjour #from:malo
- 1: je t'ouvrirais bien, mais j'ai le bras un peu court pour ça #from:malo
- else: courage. moi une fois j'ai attendu un canapé trois jours #from:malo
}
-> DONE


// ---------- Messages de Jeanne ----------

=== jeanne_0
Bonsoir. La clé n'est pas perdue, elle est rangée. #from:jeanne
À {heure_jeanne}, j'ai mis la clé dans la sacoche du vélo. Dans la cour, les musiciens attaquaient le rappel. #from:jeanne #phrase:HJ
-> DONE

=== jeanne_1
{ saveur:
- 0: J'ai proposé un tableau de suivi de la clé. On m'a ri au nez. #from:jeanne
- 1: Le règlement de la coloc prévoit ce cas. Personne ne l'a lu. #from:jeanne
- else: Une clé pour quatre. J'avais voté contre. C'est noté. #from:jeanne
}
-> DONE

=== jeanne_2
{ saveur:
- 0: Ne t'assieds pas sur le paillasson. Je sais où il est allé. #from:jeanne
- 1: Si tu croises le chat du second, il n'habite pas chez nous. #from:jeanne
- else: En entrant, tu enlèves tes chaussures. Même maintenant. #from:jeanne
}
-> DONE


// ---------- Messages d'Idriss ----------

=== idriss_0
C'est Idriss. Je pense à toi. À la porte aussi. #from:idriss
À {heure_idriss}, j'ai caché la clé à la laverie. Ma machine venait de s'arrêter, avec un soupir. #from:idriss #phrase:HI
-> DONE

=== idriss_1
{ saveur:
- 0: Un palier, c'est une pièce que personne n'a finie. #from:idriss
- 1: J'ai mis un pull propre. Il ne me reconnaît pas. #from:idriss
- else: Une porte fermée, c'est un mur qui a de l'espoir. #from:idriss
}
-> DONE

=== idriss_2
{ saveur:
- 0: Ma sœur ronfle. On dirait la mer, mais vexée. #from:idriss
- 1: J'ai fait une tisane. Je la bois un peu pour toi. #from:idriss
- else: Le chien de ma sœur me regarde. Il sait des choses. #from:idriss
}
-> DONE


// ---------- Notifications : titre gratuit, contenu payant ----------

=== zen_0
{ saveur:
- 0: Zen+ : vous semblez être debout. #from:zen
- 1: Zen+ : votre souffle vous attend. #from:zen
- else: Zen+ : et si vous lâchiez prise ? #from:zen
}
-> DONE

=== zen_0_ouvert
{ saveur:
- 0:
  Visualisez une porte. Elle est ouverte. #from:zen
  Entrez. Asseyez-vous. Payez. #from:zen
- 1:
  Inspirez. Bloquez. Restez bloqué. #from:zen
  La suite est réservée aux abonnés. #from:zen
- else:
  Pas la rampe. Tout le reste. #from:zen
  Votre mâchoire, par exemple. Voilà. #from:zen
}
-> DONE

=== zen_1
{ saveur:
- 0: Zen+ : bravo, rien ne s'est passé. #from:zen
- 1: Zen+ : pensez à une plage vide. #from:zen
- else: Zen+ : souriez avec les genoux. #from:zen
}
-> DONE

=== zen_1_ouvert
{ saveur:
- 0:
  Vous n'avez rien fait depuis un moment. #from:zen
  C'est notre exercice le plus demandé. #from:zen
- 1:
  Pas de bruit. Personne. Pas de porte. #from:zen
  Si une mouette arrive, c'est une option. #from:zen
- else:
  Peu de gens y arrivent du premier coup. #from:zen
  Notre équipe non plus, rassurez-vous. #from:zen
}
-> DONE

=== syndic_0
{ saveur:
- 0: Syndic : à propos de l'odeur. #from:syndic
- 1: Syndic : à propos du trombone. #from:syndic
- else: Syndic : à propos de la trottinette. #from:syndic
}
-> DONE

=== syndic_0_ouvert
{ saveur:
- 0:
  Elle a été identifiée. C'était un fromage. #from:syndic
  Son propriétaire a demandé de ses nouvelles. #from:syndic
- 1:
  Il n'est pas interdit. Il est regretté. #from:syndic
  Une pétition circule, sur un air connu. #from:syndic
- else:
  Elle ne fait pas partie des habitants. #from:syndic
  Merci de ne plus lui tenir l'ascenseur. #from:syndic
}
-> DONE

=== dernier_appel
{ saveur:
- 0: Syndic : l'ampoule de l'escalier demande une pause. Accordée. #from:syndic
- 1: Syndic : l'ampoule de l'escalier faiblit. Elle vous salue. #from:syndic
- else: Syndic : l'ampoule de l'escalier part en congé. Méritée. #from:syndic
}
Si tu dois aller quelque part, c'est maintenant.
-> DONE


// ---------- Fil de Malo ----------

=== fil_malo
* [Il est quelle heure chez toi ? #cost:1 #do:reply:malo #key:malo_heure]
  Il est quelle heure chez toi ? #from:moi
  comme toi. là je suis sur l'ordi, mon tél charge dans la salle de bains #from:malo
  { saveur:
  - 0: il a ses habitudes, je pose pas de questions #from:malo
  - 1: c'est la seule prise qui veut bien de lui #from:malo
  - else: il fait un soin, je le dérange pas #from:malo
  }
* [Tu l'as trouvée où, la clé ? #cost:1 #do:reply:malo #key:malo_trouvee]
  Tu l'as trouvée où, la clé ? #from:moi
  sur la porte. elle pendait là comme un jambon #from:malo
  { saveur:
  - 0: je l'ai prise avec respect #from:malo
  - 1: chez nous c'est portes ouvertes #from:malo
  - else: j'ai rien dit, j'ai déjà fait pire #from:malo
  }
* [Tu m'as laissé à manger ? #cost:1 #do:reply:malo #key:malo_manger]
  Tu m'as laissé à manger ? #from:moi
  y a des pâtes dans la cuisine, sous une assiette. je les ai prises en photo ce soir, par fierté #from:malo #phrase:OM
  { saveur:
  - 0: elles ont collé, mais entre elles, c'est de l'amour #from:malo
  - 1: la recette est de moi. les regrets aussi #from:malo
  - else: j'ai compté les pâtes. enfin j'ai commencé #from:malo
  }
+ -> DONE
- -> DONE

// Suit toute réponse à un envoi, bon ou mauvais.
=== stop_malo
voilà, ton envoi est parti. maintenant va chercher cette clé #from:malo
-> DONE


// ---------- Fil de Jeanne ----------

=== fil_jeanne
* [Il est quelle heure chez toi ? #cost:1 #do:reply:jeanne #key:jeanne_heure]
  Il est quelle heure chez toi ? #from:moi
  Celle de mon ordinateur, et il est sérieux. Mon téléphone charge dans le couloir. #from:jeanne
  { saveur:
  - 0: C'est sa place. Il le sait. #from:jeanne
  - 1: Pas d'écran au lit. C'est affiché. #from:jeanne
  - else: Il est sur un napperon. Ne ris pas. #from:jeanne
  }
* [Tu l'as trouvée où, la clé ? #cost:1 #do:reply:jeanne #key:jeanne_trouvee]
  Tu l'as trouvée où, la clé ? #from:moi
  Sur la porte, côté palier. À la vue de tous. #from:jeanne
  { saveur:
  - 0: J'ai rédigé une note. Elle fait deux pages. #from:jeanne
  - 1: Avec des miettes dessous. J'enquête. #from:jeanne
  - else: J'ai compté jusqu'à dix. Puis jusqu'à cent. #from:jeanne
  }
* [C'était bien, le concert dans la cour ? #cost:1 #do:reply:jeanne #key:jeanne_photo]
  C'était bien, le concert dans la cour ? #from:moi
  Ce soir, j'ai photographié la cour après le concert, de nuit, sans flash. #from:jeanne #phrase:OJ
  { saveur:
  - 0: Le cadrage est bon. Le voisin, moins. #from:jeanne
  - 1: Il y a mon pouce. Il est très droit. #from:jeanne
  - else: Trois essais. J'ai gardé le plus sévère. #from:jeanne
  }
+ -> DONE
- -> DONE

=== stop_jeanne
C'était ton seul envoi. Il te reste une clé à trouver. #from:jeanne
-> DONE


// ---------- Fil d'Idriss ----------

=== fil_idriss
* [Il est quelle heure chez toi ? #cost:1 #do:reply:idriss #key:idriss_heure]
  Il est quelle heure chez toi ? #from:moi
  Tard, dit l'ordinateur de ma sœur. Mon téléphone dort à l'étage, sur son chargeur. #from:idriss
  { saveur:
  - 0: Il avait besoin d'être seul. #from:idriss
  - 1: Je l'entends vibrer. Il rêve. #from:idriss
  - else: Il est branché. Moi, moins. #from:idriss
  }
* [Tu l'as trouvée où, la clé ? #cost:1 #do:reply:idriss #key:idriss_trouvee]
  Tu l'as trouvée où, la clé ? #from:moi
  Sur la porte. Elle se balançait encore un peu. #from:idriss
  { saveur:
  - 0: C'était assez beau. #from:idriss
  - 1: Je l'ai laissée finir. #from:idriss
  - else: On s'est regardés. #from:idriss
  }
* [Tu n'as rien oublié ? #cost:1 #do:reply:idriss #key:idriss_oubli]
  Tu n'as rien oublié ? #from:moi
  J'ai oublié ma montre à la laverie ce soir. Mon poignet a froid. #from:idriss #phrase:OI
  { saveur:
  - 0: J'ai aussi perdu une chanson, en route. #from:idriss
  - 1: Le reste est là. J'ai fait l'appel. #from:idriss
  - else: Et un prénom. Il me reviendra. #from:idriss
  }
+ -> DONE
- -> DONE

=== stop_idriss
C'était ton envoi de la soirée. Va vers la clé. Je pense à vous deux. #from:idriss
-> DONE


// ---------- Actions communes ----------

=== fil_actions
* [Ouvrir la photo de la cuisine #cost:13 #do:check:cuisine #key:cuisine] -> check_cuisine
* [Agrandir la photo de la cour #cost:13 #do:check:cour #key:cour] -> check_cour
* [Ouvrir l'appli de la laverie #cost:13 #do:check:laverie #key:laverie] -> check_laverie
* [Regarder les horaires du tram #cost:13 #do:check:tram #key:tram] -> check_tram
* [Écouter Zen+ #cost:2 #do:open:zen_0 #key:ouvrir_zen_0] -> zen_0_ouvert
* [Écouter encore Zen+ #cost:2 #do:open:zen_1 #key:ouvrir_zen_1] -> zen_1_ouvert
* [Lire le mot du syndic #cost:2 #do:open:syndic_0 #key:ouvrir_syndic_0] -> syndic_0_ouvert
* [Sonner chez la voisine d'en face #cost:6 #do:leave:malo #key:partir_malo]
  Tu traverses la rue. Derrière toi, la porte de l'immeuble fait clac.
* [Fouiller la sacoche du vélo #cost:6 #do:leave:jeanne #key:partir_jeanne]
  Tu descends dans la cour. Derrière toi, la porte de l'immeuble fait clac.
* [Aller à la laverie #cost:6 #do:leave:idriss #key:partir_idriss]
  Tu marches vers la laverie. Derrière toi, la porte de l'immeuble fait clac.
+ -> DONE
- -> DONE


// ---------- Vérifications : des faits, jamais de conclusion ----------

=== check_cuisine
Tu ouvres la photo de Malo.
{ e_OM == "odd":
  La cuisine, ce soir : des pâtes sous une assiette. Derrière, le four affiche 00:00. Post-it : « Clignote depuis la coupure de juillet. » #fact:four
- else:
  La cuisine, ce soir : des pâtes sous une assiette. Derrière, le four n'affiche rien. Post-it : « Débranché depuis juillet. » #fact:four
}
{ saveur:
- 0: Sur le frigo : un dessin de Jeanne, signé Malo, corrigé. #fact:frigo
- 1: Sur le frigo : une liste de courses. Un seul mot : « tout ». #fact:frigo
- else: Sur le frigo : « Ce yaourt a un nom. Lis-le avant. » #fact:frigo
}
-> DONE

=== check_cour
Tu agrandis la photo de Jeanne.
Affiche du concert de ce soir : début {concert_debut}, {concert_morceaux} morceaux de {concert_minutes} minutes, enchaînés, puis le rappel. Au feutre : « Commencé pile. Un seul rappel. » #fact:affiche
{ e_OJ == "odd":
  Au-dessus de la cour, ce soir, l'horloge de l'église marque quatre heures dix. Jeanne a noté dessous : « Arrêtée depuis Pâques. » #fact:horloge
- else:
  Au-dessus de la cour, ce soir, l'horloge de l'église est sous une bâche. Jeanne a noté dessous : « En travaux depuis Pâques. » #fact:horloge
}
{ saveur:
- 0: Au premier rang : une chaise vide. Elle a l'air d'avoir aimé. #fact:public
- 1: Au premier rang : un chat, assis. Il attend le batteur. #fact:public
- else: Au premier rang : une dame et ses deux boules Quies. #fact:public
}
-> DONE

=== check_laverie
L'appli te demande comment va ton linge.
Laverie, ce soir : une seule machine a tourné, celle d'Idriss. Lancée à {machine_debut}, lavage et séchage, {machine_duree} en tout, sans pause. #fact:machine
{ e_OI == "odd":
  Oublié à la laverie ce soir : une montre qui avance de cinq minutes. Gravé au dos : « C'est fait exprès, Idriss. Ta sœur. » #fact:montre
- else:
  Oublié à la laverie ce soir : une montre d'homme, en bon état. Gravé au dos : « Pour Idriss, avec patience. Ta sœur. » #fact:montre
}
{ saveur:
- 0: Avis sur la laverie : « Le tambour m'a comprise. » #fact:avis
- 1: Avis sur la laverie : « Entré avec deux gants. Un seul a suivi. » #fact:avis
- else: Avis sur la laverie : « On y pleure bien. Prévoir des pièces. » #fact:avis
}
-> DONE

=== check_tram
Tu ouvres les horaires du tram.
Tram de ta rue, sens unique, ce soir : un premier à {tram_debut}, le dernier {tram_duree} après, et plus rien ensuite. Tous à l'heure. #fact:tram
{ saveur:
- 0: Tarif réduit pour les fantômes, sur présentation du drap. #fact:tarif
- 1: Les citrouilles voyagent sur les genoux, pas debout. #fact:tarif
- else: Les vampires sont priés d'être invités avant de monter. #fact:tarif
}
-> DONE


// ---------- Envoyer ----------

=== confronter
~ envoye = true
Tu me dis « {phrase_citee} » #from:moi
Et moi, j'ai ça. {fait_cite} #from:moi
-> DONE

// Le bon envoi : la personne va voir son téléphone et râle. Elle ne dit ni le sens, ni une heure, ni rien sur la clé.
// Ces six réponses doivent rester vraies que le téléphone avance ou retarde.

=== esquive_HM
{ saveur:
- 0: bouge pas, je vais voir mon tél. ah ouais. il a pas la bonne heure, et il a même pas l'air gêné #from:malo
- else: attends, je vais le chercher. bon. il a pas la bonne heure. je l'ai regardé longtemps, il a soutenu mon regard #from:malo
}
-> DONE

=== esquive_HJ
{ saveur:
- 0: Je vais vérifier. Voilà. Mon téléphone n'a pas la bonne heure. Il sera convoqué demain. #from:jeanne
- else: Un instant, je me lève. C'est exact, il n'a pas la bonne heure. Et je lui confiais mes réveils. #from:jeanne
}
-> DONE

=== esquive_HI
{ saveur:
- 0: Je monte voir. Tu as raison, mon téléphone n'a pas la bonne heure. On va en parler, lui et moi. #from:idriss
- else: Je reviens de l'étage. Mon téléphone n'a pas la bonne heure. Il ne m'avait rien dit. Ça m'a un peu ému. #from:idriss
}
-> DONE

// Le détail bizarre : la personne l'explique avec ce que le joueur a sous les yeux.

=== explique_OM
le four ? il clignote depuis la coupure de juillet, c'est sur le post-it. on ose plus lui demander l'heure #from:malo
-> DONE

=== explique_OJ
Cette horloge est arrêtée depuis Pâques. Je l'ai noté sous la photo. Je note tout. #from:jeanne
-> DONE

=== explique_OI
C'est gravé dessus : ma sœur l'a avancée exprès. Elle me connaît. Ça n'a rien changé. #from:idriss
-> DONE

// Le fait va avec la phrase.

=== accord_malo
ben oui, ça colle avec ce que je t'ai dit. mais merci de t'intéresser à ma vie #from:malo
-> DONE

=== accord_jeanne
Cela va dans mon sens. Merci d'avoir vérifié, j'aurais fait pareil. #from:jeanne
-> DONE

=== accord_idriss
Mais ça va très bien ensemble. C'est agréable, des choses qui vont ensemble. #from:idriss
-> DONE

// Rien à voir.

=== rapport_malo
aucun rapport, mais ça me fait plaisir que tu m'écrives #from:malo
-> DONE

=== rapport_jeanne
Je ne vois pas le rapport. J'ai relu deux fois, par politesse. #from:jeanne
-> DONE

=== rapport_idriss
Je ne vois pas le rapport. Mais je vais y penser toute la nuit. #from:idriss
-> DONE


// ---------- Fins ----------

// La mauvaise cachette : la clé y est passée, quelqu'un l'a reprise ensuite. Aucune scène n'a besoin du téléphone.
=== fin_arnaque
{ parti:
- "malo":
  La voisine ouvre, en robe de chambre. La clé, elle l'a eue. Quelqu'un est venu la reprendre.
  Maintenant que tu l'as réveillée, elle a envie de parler.
  Tu connais bientôt le prénom de tous ses chats, et leurs torts.
- "jeanne":
  Dans la sacoche, il y a une banane, et un mot plié en quatre.
  « Clé reprise. Merci. Sers-toi. »
  Tu t'assieds à côté du vélo et tu manges la banane.
- else:
  La laverie est ouverte toute la nuit. Sous le distributeur de lessive, tu trouves une chaussette.
  La clé est passée par là. Quelqu'un l'a reprise. La chaussette, personne.
  Tu t'installes devant un hublot. Il n'y a rien au programme.
}
-> DONE

=== fin_rentre
{ present:
- "malo":
  La voisine ouvre, en robe de chambre. Elle tient déjà la clé.
  « Il a parlé vingt minutes. » Tu dis merci, et rien d'autre. Elle a l'air de t'aimer beaucoup.
- "jeanne":
  La clé est dans la sacoche, au fond d'un sachet étiqueté « CLÉ ».
  Dessous, un deuxième sachet : « SACHETS ».
- else:
  La clé est sous le distributeur de lessive, pliée dans un mouchoir propre.
  Idriss a écrit dessus : « Bonne nuit. » Tu ne sais pas s'il te parle, ou s'il parle à la clé.
}
Tu ouvres ta porte. Ton téléphone affiche encore 1 %.
-> DONE

// Bonne cachette, sans avoir trouvé le téléphone.
=== fin_hasard
La clé est là. Tu rentres, et ton téléphone affiche encore 1 %.
Un des trois téléphones n'avait pas la bonne heure. Tu n'as pas pu vérifier lequel.
{ not envoye:
  Tu n'as rien envoyé. Un envoi t'aurait dit si tu avais raison.
}
Demain, quelqu'un arrivera une heure trop tôt, ou trop tard, et ce sera un peu ta faute.
-> DONE

=== fin_eteint
{ present:
- "malo":
  Ton écran s'éteint au milieu de la rue. Tu finis en comptant les fenêtres.
  Tu sonnes. C'est la bonne. La voisine te tend la clé, et une bougie.
- "jeanne":
  Ton écran s'éteint dans la cour. Tu fouilles la sacoche à tâtons.
  Une pompe. Une banane. Une clé. Dans le noir, la banane t'a fait peur.
- else:
  Ton écran s'éteint en chemin. La laverie, elle, reste allumée toute la nuit.
  La clé est sous le distributeur. Tu la prends, à plat ventre, très dignement.
}
Tu ouvres ta porte sans allumer. Le tabouret t'attendait.
-> DONE

// Entre le départ et fin_vu, quand la batterie lâche en route sans avoir trouvé le téléphone.
=== ecran_eteint
Ton écran s'éteint en route. Sans certitude, tu fais demi-tour. Un voisin rentre, tu te glisses derrière lui.
-> DONE

=== fin_vu
Trois conversations, et le même mot en bas de chacune : Vu.
Tu t'allonges sur le paillasson. Il dit « Bienvenue ».
Il est bien le seul.
-> DONE
