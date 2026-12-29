// J'ai plus de batterie, nuit 1, Le dernier bus : tous les textes de la partie.
//
// Lignes : #from: leo, ines, nuit, pub ou moi (sans étiquette : récit), #caption: sous-titre d'un son.
// #phrase: une des six phrases qu'on peut confronter. #fact: un fait qu'on peut opposer à une phrase.
// Le jeu recopie ces lignes telles quelles dans l'écran de confrontation : elles doivent se comprendre seules.
// Choix : #cost: prix, #do: action, #key: nom unique dans tout le fichier.
//
// present : "leo", Léo est Léo. "ines", Inès est réelle.
// saveur : 0, 1 ou 2, tirée au hasard. Elle choisit une des trois versions des messages d'ambiance,
// des faits sans rapport et des petites phrases après une question. Rien d'autre n'en dépend.
// parti, trouves : écrits juste avant la fin. Où le joueur est allé ("" s'il n'est pas parti), et combien
// de mensonges il a trouvés. Pour les fin_* seulement. Cette nuit n'en a pas besoin.
// v_* : la version de chaque phrase, 1 ou 2.
// e_* : ce que vaut son fait. "ok", il colle. "odd", bizarre mais vrai. "lie", il contredit la phrase.
//
// Le fait qui contredit une version est mot pour mot celui qui colle à l'autre.
// Lu seul, il n'apprend donc rien. Garder cette règle en changeant un texte.
// La phrase et le fait ne partagent jamais le mot qui les relie. Le lien est un autre élément à l'écran :
// le décor pour la photo, #fact:quiz pour les prénoms, #fact:rues pour l'arrêt.
// Pour le vocal, le fait donne l'heure et un bruit, et le bruit dit où est Léo.
//
// {nuit_0:texte} ne s'affiche que si le joueur a déjà reçu nuit_0.
//
// Hors des fin_*, un texte ne dépend jamais de present.
//
// Une version de plus ne donne ni heure, ni lieu, ni personne, ni couleur que le joueur pourrait opposer
// à autre chose, et se lit aussi vite que les autres. Un même fait garde son étiquette dans ses trois versions.

VAR present = "leo"
VAR saveur = 0
VAR v_L1 = 1
VAR v_L2 = 1
VAR v_L3 = 1
VAR v_I1 = 1
VAR v_I2 = 1
VAR v_I3 = 1
VAR e_L1 = "ok"
VAR e_L2 = "ok"
VAR e_L3 = "ok"
VAR e_I1 = "ok"
VAR e_I2 = "ok"
VAR e_I3 = "ok"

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
Samedi 19 décembre 2026.
La musique s'est arrêtée à 23:30.
Bracelet échangé à l'entrée : {v_I1 == 1:vert ce soir, orange hier|orange ce soir, vert hier}.
-> DONE


// ---------- Messages de Léo ----------

=== leo_0
Je suis en bas du parking, bouge pas. #from:leo
-> DONE

=== leo_1
{ saveur:
- 0: Si t'as reçu un vocal, c'est ma poche qui l'a envoyé. #from:leo
- 1: Si t'as reçu un vocal, c'est ma poche. Elle s'ennuyait. #from:leo
- else: Si t'as reçu un vocal, c'est ma poche. Elle est sociable. #from:leo
}
C'est {v_L2 == 1:ma sœur|mon frère} qui conduit. #from:leo #phrase:L2
-> DONE

=== leo_2
{ saveur:
- 0: Le N4, moi, j'y crois pas. #from:leo
- 1: Le N4, moi, j'appelle ça une religion. #from:leo
- else: Le N4, c'est le yéti, avec des sièges. #from:leo
}
-> DONE

=== leo_3
{ saveur:
- 0:
  Dans la voiture, ça compte jusqu'à cent. #from:leo
  Ça en est à soixante. #from:leo
- 1:
  Dans la voiture, ça a mis sa ceinture. #from:leo
  C'est un message. #from:leo
- else:
  Dans la voiture, ça range la boîte à gants. #from:leo
  C'est mauvais signe. #from:leo
}
-> DONE


// ---------- Messages d'Inès ----------

=== ines_0
c'est inès, de la soirée #from:ines
viens à l'arrêt observatoire, le N4 passe encore #from:ines
-> DONE

=== ines_1
{ saveur:
- 0: tu te souviens pas de moi, c'est ça #from:ines
- 1: mon nom te dit rien, avoue #from:ines
- else: t'as oublié ma tête. je le prends bien #from:ines
}
regarde la photo, c'est moi ce soir #from:ines #phrase:I1
-> DONE

=== ines_2
{ saveur:
- 0:
  ton plan c'est le parking ? #from:ines
  aucune bonne nouvelle commence par « rejoins-moi au parking » #from:ines
- 1:
  tu fais une liste pour et contre, je le sens #from:ines
  mets « elle écrit bien » dans les pour #from:ines
- else:
  t'as le droit d'hésiter #from:ines
  moi j'ai hésité à t'écrire, et regarde où on en est #from:ines
}
-> DONE

=== ines_3
{ saveur:
- 0:
  bon je suis à l'arrêt #from:ines
  y a un banc. il est mouillé #from:ines
- 1:
  ça y est, je suis à l'arrêt #from:ines
  y a un banc. il fait aussi piscine #from:ines
- else:
  c'est bon, je suis à l'arrêt #from:ines
  y a un banc. il a bu avant nous #from:ines
}
-> DONE


// ---------- Notifications : titre gratuit, contenu payant ----------

=== nuit_0
{ saveur:
- 0: Nuit+ : le N4 circule normalement. #from:nuit
- 1: Nuit+ : aucun problème connu sur le N4. #from:nuit
- else: Nuit+ : le N4 circule, et il aime ça. #from:nuit
}
-> DONE

=== nuit_0_ouvert
{ saveur:
- 0:
  Prochain N4 à l'arrêt Observatoire : bientôt. #from:nuit
  « Bientôt » est une estimation. Nuit+ en est certain. #from:nuit
- 1:
  Prochain N4 à l'arrêt Observatoire : voir ci-dessous. #from:nuit
  Pour en savoir plus, voir ci-dessus. #from:nuit
- else:
  Prochain N4 à l'arrêt Observatoire : oui. #from:nuit
  Pour une réponse plus longue, passez à Nuit++. #from:nuit
}
-> DONE

=== nuit_1
{ saveur:
- 0: Nuit+ : le N4 circule toujours. #from:nuit
- 1: Nuit+ : le N4 circule, dit le N4. #from:nuit
- else: Nuit+ : rien de neuf, le N4 circule. #from:nuit
}
-> DONE

=== nuit_1_ouvert
{ saveur:
- 0:
  Nuit+ a vérifié auprès de Nuit+. Le N4 circule. #from:nuit
  Vous marchez ? Notez votre marche de 4 à 5. #from:nuit
- 1:
  Notre source est proche du N4. Elle est dedans. #from:nuit
  Vous attendez ? Nuit++ attend à votre place. #from:nuit
- else:
  Cette information vous est offerte par le N4. #from:nuit
  Utile ? Répondez « oui » ou « énormément ». #from:nuit
}
-> DONE

=== pub_0
{ saveur:
- 0: Bravo ! Vous gagnez un chargeur. #from:pub
- 1: Bravo ! Vous gagnez une lampe torche. #from:pub
- else: Bravo ! Vous gagnez une batterie. #from:pub
}
-> DONE

=== pub_0_ouvert
{ saveur:
- 0:
  Votre chargeur arrive sous 5 à 7 jours ouvrés. #from:pub
  Gardez votre téléphone allumé pour le livreur. #from:pub
- 1:
  Votre lampe torche est déjà dans votre téléphone. #from:pub
  Elle marche à la batterie. À vous de voir. #from:pub
- else:
  Votre batterie est offerte pour l'achat d'un téléphone. #from:pub
  Offre valable tant que l'ancien est allumé. #from:pub
}
-> DONE

=== dernier_appel
{ saveur:
- 0: Dernier appel pour le N4. Il part dans deux minutes, ou il est parti. #from:nuit
- 1: Dernier appel pour le N4. Le précédent aussi était le dernier. #from:nuit
- else: Dernier appel pour le N4. Il a mis son clignotant, c'est dire. #from:nuit
}
Si tu dois aller quelque part, c'est maintenant.
-> DONE


// ---------- Fil de Léo ----------

=== fil_leo
* [T'es où exactement ? #cost:4 #do:reply:leo #key:leo_ou]
  T'es où exactement ? #from:moi
  Je suis au niveau -{v_L1}, près du poteau. #from:leo #phrase:L1
  { saveur:
  - 0: Y a beaucoup de poteaux. Celui-là, il est près de moi. #from:leo
  - 1: Un poteau, tu verras, ça se reconnaît. C'est droit. #from:leo
  - else: Je me suis attaché à lui. C'est le seul qui m'écoute. #from:leo
  }
* [T'es descendu quand ? #cost:4 #do:reply:leo #key:leo_quand]
  T'es descendu quand ? #from:moi
  J'étais à la salle jusqu'à {v_L3 == 1:23:10|23:35}. Depuis, je suis au parking. #from:leo #phrase:L3
  { saveur:
  - 0: J'ai regardé l'heure en arrivant. Y avait que ça à regarder. #from:leo
  - 1: J'ai regardé l'heure en arrivant. Elle avait l'air fatiguée. #from:leo
  - else: J'ai regardé l'heure en arrivant. Elle m'a pas regardé. #from:leo
  }
* [Attends-moi deux minutes. #cost:4 #do:reply:leo #key:leo_attends]
  Attends-moi deux minutes. #from:moi
  { saveur:
  - 0: Deux vraies minutes ou deux minutes de toi ? #from:leo
  - 1: Prends ton temps. Je donne des noms aux poteaux. #from:leo
  - else: Chef, je t'attends depuis qu'on se connaît. #from:leo
  }
+ -> DONE
- -> DONE

// Suit toute réponse à une accusation, l'esquive comprise. Ne dépend jamais du menteur.
=== stop_leo
Une accusation par soirée. T'as eu la tienne. Mais je bouge pas d'ici. #from:leo
-> DONE


// ---------- Fil d'Inès ----------

=== fil_ines
* [On s'est parlé où ? #cost:4 #do:reply:ines #key:ines_ou]
  On s'est parlé où ? #from:moi
  on s'est parlé au {v_I2 == 1:vestiaire|photomaton} #from:ines #phrase:I2
  { saveur:
  - 0: enfin, tu m'as parlé de ta batterie. longtemps #from:ines
  - 1: tu m'as dit « on se perd pas de vue ». et voilà #from:ines
  - else: tu m'as raconté un film. en entier. je l'avais vu #from:ines
  }
* [C'est où, ton arrêt ? #cost:4 #do:reply:ines #key:ines_arret]
  C'est où, ton arrêt ? #from:moi
  l'arrêt est dans la même rue que {v_I3 == 1:le parking|la bibliothèque} #from:ines #phrase:I3
  { saveur:
  - 0: tu peux pas le rater. moi je l'ai raté deux fois #from:ines
  - 1: c'est facile, tu marches, et à un moment c'est là #from:ines
  - else: fais confiance à tes pieds. moi j'ai suivi les miens #from:ines
  }
* [Comment t'as eu mon numéro ? #cost:4 #do:reply:ines #key:ines_numero]
  Comment t'as eu mon numéro ? #from:moi
  tu me l'as donné #from:ines
  { saveur:
  - 0: enfin tu l'as crié, y avait la musique #from:ines
  - 1: enfin tu l'as dicté. deux fois, avec les espaces #from:ines
  - else: enfin tu l'as épelé. des chiffres #from:ines
  }
+ -> DONE
- -> DONE

=== stop_ines
c'est une accusation par soirée, t'as eu la tienne. l'arrêt, ça tient toujours #from:ines
-> DONE


// ---------- Actions communes ----------

=== fil_actions
* [Relire l'historique de Léo #cost:18 #do:check:hist #key:hist] -> check_hist
* [Ouvrir la photo d'Inès #cost:12 #do:check:photo #key:photo] -> check_photo
* [Écouter le vocal de Léo #cost:12 #do:check:vocal #key:vocal] -> check_vocal
* [Ouvrir la carte #cost:20 #do:check:carte #key:carte] -> check_carte
* [Lire l'info Nuit+ #cost:2 #do:open:nuit_0 #key:ouvrir_nuit_0] -> nuit_0_ouvert
* [Lire l'autre info Nuit+ #cost:2 #do:open:nuit_1 #key:ouvrir_nuit_1] -> nuit_1_ouvert
* [Voir mon cadeau #cost:2 #do:open:pub_0 #key:ouvrir_pub_0] -> pub_0_ouvert
* [Aller au parking #cost:15 #do:leave:leo #key:partir_leo]
  Tu prends l'escalier du parking. Il sent l'escalier de parking.
* [Aller à l'arrêt Observatoire #cost:15 #do:leave:ines #key:partir_ines]
  Tu marches vers l'arrêt Observatoire. De loin, il y a un banc.
+ -> DONE
- -> DONE


// ---------- Vérifications : des faits, jamais de conclusion ----------

=== check_hist
Tu remontes ta conversation avec Léo.
En septembre, Léo : « Quiz perdu. Chez nous on est trois enfants, et ça suffit pas : ma sœur Camille buzzait pour rien, mon frère Hugo dormait. » #fact:quiz
{ e_L2 == "odd":
  { v_L2 == 1:
    En octobre, Léo : « Camille a bien atterri à Montréal. » Mardi : « Camille est rentrée. La voiture a déjà une rayure. » #fact:famille
  - else:
    En octobre, Léo : « Hugo a bien atterri à Montréal. » Mardi : « Hugo est rentré. La voiture a déjà une rayure. » #fact:famille
  }
- else:
  Hier, Léo : « {confirme(e_L2, v_L2) == 1:Hugo|Camille} a bien atterri à Montréal. Retour en janvier. On a déjà reçu une photo de neige. » #fact:famille
}
{ saveur:
- 0: Jeudi, Léo : « Chef, t'as toujours mon chargeur. » Toi : « je te le rends samedi ». #fact:chargeur
- 1: Jeudi, Léo : « Chef, t'as toujours ma calculatrice. » Toi : « je compte te la rendre ». #fact:chargeur
- else: Jeudi, Léo : « Chef, t'as fini mes céréales ? » Toi : « non, y en avait encore une ». #fact:chargeur
}
{ e_I2 == "odd":
  { v_I2 == 1:
    Ce soir, 21:10, toi à Léo : « je vois nulle part où laisser mon ciré ». 22:40 : « trouvé, c'était au sous-sol, après deux portes et un vélo ». #fact:soiree
  - else:
    Ce soir, 21:10, toi à Léo : « je vois nulle part la cabine à portraits, avec le rideau ». 22:40 : « trouvé, c'était au sous-sol, après deux portes et un vélo ». #fact:soiree
  }
- else:
  { confirme(e_I2, v_I2) == 1:
    Ce soir, 22:40, toi à Léo : « j'ai demandé au bar où est la cabine à portraits, avec le rideau. ça existe plus cette année, ils ont mis un babyfoot à la place ». #fact:soiree
  - else:
    Ce soir, 22:40, toi à Léo : « j'ai demandé au bar où laisser mon ciré. ça existe plus cette année, ils ont mis un babyfoot à la place ». #fact:soiree
  }
}
-> DONE

=== check_photo
La photo d'Inès s'ouvre par le haut, lentement.
{ saveur:
- 0: Au plafond, une guirlande. La moitié des ampoules participe. #fact:guirlande
- 1: Au plafond, une boule à facettes. Il lui manque des facettes. #fact:guirlande
- else: Au plafond, un ballon échappé. Il regarde tout ça de haut. #fact:guirlande
}
Selfie : paillettes aux joues, bracelet {confirme(e_I1, v_I1) == 1:vert|orange}, clin d'œil raté. Sur la banderole, « Fête d'hiver 2026 » ; le fichier, lui, {e_I1 == "odd":est daté du 14 juillet 2019|n'a pas de date}. #fact:selfie
{ saveur:
- 0: Dans l'autre main, un gobelet marqué « pas à moi ». #fact:gobelet
- 1: Dans l'autre main, une fourchette. Aucune assiette. #fact:gobelet
- else: Dans l'autre main, une chips, tenue comme un micro. #fact:gobelet
}
-> DONE

=== check_vocal
Tu colles le téléphone à ton oreille.
Vocal de Léo. Six secondes, dont deux de poche, et pas un mot de lui. #caption:[tissu qui frotte]
{ e_L3 == "odd":
  { v_L3 == 1:
    À 23:25, une portière claque, la musique monte d'un coup, puis une voix ravie : « Vous écoutez Radio Campus ! » #fact:son #caption:[portière, musique, puis une voix de radio]
  - else:
    À 23:25, des pas qui résonnent, une porte qui grince, puis un sèche-mains qui donne tout ce qu'il a. #fact:son #caption:[pas qui résonnent, porte, puis sèche-mains]
  }
- else:
  { confirme(e_L3, v_L3) == 1:
    À 23:25, des pas qui résonnent, un moteur qui cale, puis une machine très polie : « Reprenez votre ticket. » #fact:son #caption:[pas qui résonnent, moteur, puis une voix de machine]
  - else:
    À 23:25, des dizaines de voix chantent par-dessus les enceintes, puis le DJ demande : « Encore une ? » #fact:son #caption:[foule qui chante, enceintes, puis la voix du DJ]
  }
}
{ saveur:
- 0: Sous le vocal, l'appli demande : « Satisfait de ce vocal ? » #fact:avis
- 1: Sous le vocal, l'appli propose : « En faire une sonnerie ? » #fact:avis
- else: Sous le vocal, l'appli conseille : « Essayez le silence. » #fact:avis
}
-> DONE

=== check_carte
La carte charge. Le campus apparaît, morceau par morceau.
Rue du Port : le parking. Rue des Lilas, à l'autre bout du campus : la bibliothèque. #fact:rues
Parking : deux niveaux sous la rue. {confirme(e_L1, v_L1) == 1:Le plus profond|Le plus proche de la surface} est fermé pour travaux, pas l'autre. #fact:niveau
{ e_L1 == "odd":
  Léo : son point est sur la salle des fêtes. Position relevée à 23:02. #fact:position
- else:
  Léo : son point est sur le parking. Position relevée à 23:46. #fact:position
}
{ saveur:
- 0: Salle des fêtes : 3,9 étoiles. « Bien, mais fort. » #fact:etoiles
- 1: Salle des fêtes : 4,1 étoiles. « Sol collant, mais fidèle. » #fact:etoiles
- else: Salle des fêtes : 3,8 étoiles. « On y danse, parfois exprès. » #fact:etoiles
}
{ e_I3 == "odd":
  Arrêt Observatoire : {v_I3 == 1:rue des Lilas|rue du Port}. Note : déplacé {v_I3 == 1:rue du Port|rue des Lilas} jusqu'au 31 décembre. #fact:arret
- else:
  Arrêt Observatoire : {confirme(e_I3, v_I3) == 1:rue du Port|rue des Lilas}. Note : abri repeint le 1er décembre, ne pas toucher. #fact:arret
}
-> DONE


// ---------- Confronter ----------

=== confronter
Tu me dis « {phrase_citee} » #from:moi
Et moi, j'ai ça. {fait_cite} #from:moi
-> DONE

// Le mensonge : la personne nomme le fait, et refuse d'y répondre.

=== esquive_L1
Les travaux, les travaux. Tu viens pour moi ou pour le chantier ? Descends. #from:leo
-> DONE

=== esquive_L2
{v_L2 == 1:Camille|Hugo}, Montréal, la neige. Tu veux visiter le Canada ou tu veux rentrer ? Descends. #from:leo
-> DONE

=== esquive_L3
{ v_L3 == 1:
  Ça chante, et alors ? On va pas refaire toute la soirée. Descends. #from:leo
- else:
  Une machine qui parle de ticket, et alors ? On va pas y passer la nuit. Descends. #from:leo
}
-> DONE

=== esquive_I1
{v_I1 == 1:orange, vert|vert, orange}, c'est qu'un bracelet. tu viens ou pas #from:ines
-> DONE

=== esquive_I2
{v_I2 == 1:ton ciré, ton ciré|ta cabine, ta cabine}. on va pas en parler toute la nuit. tu viens ou pas #from:ines
-> DONE

=== esquive_I3
{v_I3 == 1:rue des Lilas, rue du Port|rue du Port, rue des Lilas}, tu vas pas me réciter le plan. viens #from:ines
-> DONE

// Le détail bizarre : la personne l'explique avec ce que le joueur a sous les yeux.

=== explique_L1
Regarde l'heure : 23:02. J'étais encore à la salle. Sous le béton, chef, la position se met à jour quand elle veut. #from:leo
-> DONE

=== explique_L2
Octobre, c'est vieux. Mardi, je t'écris que {v_L2 == 1:Camille est rentrée|Hugo est rentré}. La rayure, c'est pas moi. #from:leo
-> DONE

=== explique_L3
{ v_L3 == 1:
  C'est l'autoradio, chef. T'entends la portière, et après ça dit « Radio Campus ». #from:leo
- else:
  C'est les toilettes de la salle, chef. T'as déjà vu un sèche-mains dans un parking ? #from:leo
}
-> DONE

=== explique_I1
mon téléphone se croit en juillet 2019. la banderole dit fête d'hiver 2026, c'est elle qui a raison #from:ines
-> DONE

=== explique_I2
à 21:10 t'avais pas encore trouvé. à 22:40, si : au sous-sol. ben c'est là qu'on s'est parlé #from:ines
-> DONE

=== explique_I3
lis la note : déplacé {v_I3 == 1:rue du Port|rue des Lilas} jusqu'au 31 décembre. on est le 19 #from:ines
-> DONE

// Le fait parle du même sujet sans contredire la phrase. Rien de plus : la phrase peut être fausse pour une autre raison.

=== accord_leo
Ça dit pas le contraire. Et tu me traites de menteur ? #from:leo
-> DONE

=== accord_ines
ça dit pas le contraire. et tu m'accuses quand même #from:ines
-> DONE

// Rien à voir.

=== rapport_leo
Je vois pas le rapport entre les deux. #from:leo
-> DONE

=== rapport_ines
je vois pas le rapport entre les deux #from:ines
-> DONE


// ---------- Fins ----------

=== fin_arnaque
{ present == "leo":
  À l'arrêt, pas de N4 et pas d'Inès. Une voiture s'arrête, la vitre descend.
  « C'est pour le VTC ? 4,90 € de réservation et on y va. »
  Tu paies. Il y va. Sans toi.
- else:
  Au parking, personne. Pas de Léo, pas de {v_L2 == 1:sœur|frère}, pas de voiture.
  Un papier sur la barrière : « 4,90 € pour ouvrir ».
  Tu paies. La barrière était déjà ouverte.
}
-> DONE

=== fin_rentre
{ present == "leo":
  Léo est en bas, près d'un poteau, avec un cornet de frites froides.
  Il t'en tend une. « T'as mis du temps. » Dans la voiture, {v_L2 == 1:sa sœur|son frère} soupire.
- else:
  Il y a un banc, mouillé. Il y a bien une Inès, qui t'a gardé le côté sec.
  Le N4 arrive. {nuit_0:Nuit+ avait raison, il va devenir insupportable.}
}
Tu rentres. Ton téléphone affiche encore 1 %.
-> DONE

// Sans preuve : la même scène partout, et rien sur le mensonge.
=== fin_hasard
On t'attendait bien là. Tu rentres, et ton téléphone affiche encore 1 %.
Tu n'as rien pu prouver.
Tu y repenseras sous la douche, un mardi.
-> DONE

=== fin_eteint
{ present == "leo":
  Ton écran s'éteint dans l'escalier. Tu finis de mémoire : l'escalier, puis le parking.
  La première voiture n'est pas la bonne. La quatrième, si.
  Léo dort déjà à l'arrière. {v_L2 == 1:Sa sœur|Son frère} soupire et démarre.
- else:
  Ton écran s'éteint à mi-chemin. Tu finis de mémoire : l'arrêt Observatoire, toujours tout droit.
  Inès lève la main. « J'allais commencer à parler au panneau. »
  Le N4 arrive. Il a des prises. Elles ne marchent pas.
}
-> DONE

// Entre le départ et fin_vu, quand la batterie lâche en route sans preuve.
=== ecran_eteint
Ton écran s'éteint en route. Sans preuve, tu n'oses pas continuer.
-> DONE

=== fin_vu
Vu. C'est le dernier mot de la conversation, et personne ne l'a écrit.
Tu rentres à pied. C'est long.
Au moins, plus personne ne te dit où aller.
-> DONE
