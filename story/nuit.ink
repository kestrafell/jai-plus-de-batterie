// Bouge pas : tous les textes de la partie.
//
// Lignes : #from: leo, ines, nuit, pub ou moi (sans étiquette : récit), #caption: sous-titre d'un son.
// #phrase: une des six phrases qu'on peut confronter. #fact: un fait qu'on peut opposer à une phrase.
// Le jeu recopie ces lignes telles quelles dans l'écran de confrontation : elles doivent se comprendre seules.
// Choix : #cost: prix, #do: action, #key: nom unique dans tout le fichier.
//
// verite : "A", Léo est Léo. "B", Inès est réelle.
// v_* : la version de chaque phrase, 1 ou 2.
// e_* : ce que vaut son fait. "ok", il colle. "odd", bizarre mais vrai. "lie", il contredit la phrase.
//
// Le fait qui contredit une version est mot pour mot celui qui colle à l'autre.
// Lu seul, il n'apprend donc rien. Garder cette règle en changeant un texte.
// La phrase et le fait ne partagent jamais le mot qui les relie. Le lien est un autre élément à l'écran :
// le décor pour la photo, #fact:quiz pour les prénoms, #fact:duree pour l'heure, #fact:rues pour l'arrêt.
//
// {nuit_0:texte} ne s'affiche que si le joueur a déjà reçu nuit_0.
//
// Hors des fin_*, un texte ne dépend jamais de verite.

VAR verite = "A"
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
Si t'as reçu un vocal, c'est ma poche qui l'a envoyé. #from:leo
C'est {v_L2 == 1:ma sœur|mon frère} qui conduit. #from:leo #phrase:L2
-> DONE

=== leo_2
Le N4, moi, j'y crois pas. #from:leo
-> DONE

=== leo_3
Dans la voiture, ça compte jusqu'à cent. #from:leo
Ça en est à soixante. #from:leo
-> DONE


// ---------- Messages d'Inès ----------

=== ines_0
c'est inès, de la soirée #from:ines
viens à l'arrêt observatoire, le N4 passe encore #from:ines
-> DONE

=== ines_1
tu te souviens pas de moi, c'est ça #from:ines
regarde la photo, c'est moi ce soir #from:ines #phrase:I1
-> DONE

=== ines_2
ton plan c'est le parking ? #from:ines
aucune bonne nouvelle commence par « rejoins-moi au parking » #from:ines
-> DONE

=== ines_3
bon je suis à l'arrêt #from:ines
y a un banc. il est mouillé #from:ines
-> DONE


// ---------- Notifications : titre gratuit, contenu payant ----------

=== nuit_0
Nuit+ : le N4 circule normalement. #from:nuit
-> DONE

=== nuit_0_ouvert
Prochain N4 à l'arrêt Observatoire : bientôt. #from:nuit
« Bientôt » est une estimation. Nuit+ en est certain. #from:nuit
-> DONE

=== nuit_1
Nuit+ : le N4 circule toujours. #from:nuit
-> DONE

=== nuit_1_ouvert
Nuit+ a vérifié auprès de Nuit+. Le N4 circule. #from:nuit
Vous marchez ? Notez votre marche de 4 à 5. #from:nuit
-> DONE

=== pub_0
Bravo ! Vous gagnez un chargeur. #from:pub
-> DONE

=== pub_0_ouvert
Votre chargeur arrive sous 5 à 7 jours ouvrés. #from:pub
Gardez votre téléphone allumé pour le livreur. #from:pub
-> DONE

=== dernier_appel
Dernier appel pour le N4. Il part dans deux minutes, ou il est parti. #from:nuit
Si tu dois aller quelque part, c'est maintenant.
-> DONE


// ---------- Fil de Léo ----------

=== fil_leo
* [T'es où exactement ? #cost:4 #do:reply:leo #key:leo_ou]
  T'es où exactement ? #from:moi
  Je suis au niveau -{v_L1}, près du poteau. #from:leo #phrase:L1
  Y a beaucoup de poteaux. Celui-là, il est près de moi. #from:leo
* [T'es descendu quand ? #cost:4 #do:reply:leo #key:leo_quand]
  T'es descendu quand ? #from:moi
  Je suis descendu au parking à {v_L3 == 1:23:10|23:35}, une seule fois, et j'y suis resté. #from:leo #phrase:L3
  J'ai regardé l'heure en arrivant. Y avait que ça à regarder. #from:leo
* [Attends-moi deux minutes. #cost:4 #do:reply:leo #key:leo_attends]
  Attends-moi deux minutes. #from:moi
  Deux vraies minutes ou deux minutes de toi ? #from:leo
+ -> DONE
- -> DONE

=== averti_leo
Tu recommences, je coupe mon téléphone. #from:leo
-> DONE

=== parti_leo
OK. Débrouille-toi. Bonne nuit. #from:leo
Léo n'écrira plus. Tu peux oublier le parking.
-> DONE


// ---------- Fil d'Inès ----------

=== fil_ines
* [On s'est parlé où ? #cost:4 #do:reply:ines #key:ines_ou]
  On s'est parlé où ? #from:moi
  on s'est parlé au {v_I2 == 1:vestiaire|photomaton} #from:ines #phrase:I2
  enfin, tu m'as parlé de ta batterie. longtemps #from:ines
* [C'est où, ton arrêt ? #cost:4 #do:reply:ines #key:ines_arret]
  C'est où, ton arrêt ? #from:moi
  l'arrêt est dans la même rue que {v_I3 == 1:le parking|la bibliothèque} #from:ines #phrase:I3
  tu peux pas le rater. moi je l'ai raté deux fois #from:ines
* [Comment t'as eu mon numéro ? #cost:4 #do:reply:ines #key:ines_numero]
  Comment t'as eu mon numéro ? #from:moi
  tu me l'as donné #from:ines
  enfin tu l'as crié, y avait la musique #from:ines
+ -> DONE
- -> DONE

=== averti_ines
ok. encore une comme ça et j'arrête de t'écrire #from:ines
-> DONE

=== parti_ines
bon. bonne nuit, et bon courage #from:ines
Inès n'écrira plus. Tu peux oublier l'arrêt Observatoire.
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
En septembre, Léo : « Quiz perdu. On est trois enfants et pas un pour sauver l'autre : ma sœur Camille buzzait pour rien, mon frère Hugo dormait. » #fact:quiz
{ e_L2 == "odd":
  { v_L2 == 1:
    En octobre, Léo : « Camille a bien atterri à Montréal. » Mardi : « Camille est rentrée. La voiture a déjà une rayure. » #fact:famille
  - else:
    En octobre, Léo : « Hugo a bien atterri à Montréal. » Mardi : « Hugo est rentré. La voiture a déjà une rayure. » #fact:famille
  }
- else:
  Hier, Léo : « {confirme(e_L2, v_L2) == 1:Hugo|Camille} a bien atterri à Montréal. Retour en janvier. On a déjà reçu une photo de neige. » #fact:famille
}
Jeudi, Léo : « Chef, t'as toujours mon chargeur. » Toi : « je te le rends samedi ». #fact:chargeur
{ e_I2 == "odd":
  { v_I2 == 1:
    Ce soir, 21:10, toi : « je danse avec mon ciré sur le dos, nulle part où le laisser ». 22:40 : « trouvé, c'était au sous-sol ». #fact:soiree
  - else:
    Ce soir, 21:10, toi : « je voulais nos quatre grimaces sur une bande de papier, avec le rideau et tout, y a rien ». 22:40 : « trouvé, c'était au sous-sol ». #fact:soiree
  }
- else:
  { confirme(e_I2, v_I2) == 1:
    Ce soir, 22:40, toi : « je voulais nos quatre grimaces sur une bande de papier, avec le rideau et tout. le bar confirme : cette année, y a un babyfoot à la place ». #fact:soiree
  - else:
    Ce soir, 22:40, toi : « je danse avec mon ciré sur le dos, nulle part où le laisser. le bar confirme : cette année, y a un babyfoot à la place ». #fact:soiree
  }
}
-> DONE

=== check_photo
La photo d'Inès s'ouvre par le haut, lentement.
Au plafond, une guirlande. La moitié des ampoules participe. #fact:guirlande
Selfie sous la banderole « Fête d'hiver 2026 » : paillettes aux joues, bracelet {confirme(e_I1, v_I1) == 1:vert|orange}, clin d'œil raté. {e_I1 == "odd":Fichier daté du 14 juillet 2019.|Fichier sans date.} #fact:selfie
Dans l'autre main, un gobelet marqué « pas à moi ». #fact:gobelet
-> DONE

=== check_vocal
Tu colles le téléphone à ton oreille.
Vocal de Léo, enregistré à 23:25. Six secondes, dont deux de poche, et pas un mot de lui. #fact:duree #caption:[tissu qui frotte]
{ e_L3 == "odd":
  { v_L3 == 1:
    Une portière claque, la musique monte d'un coup, puis une voix ravie : « Vous écoutez Radio Campus ! » #fact:son #caption:[portière, musique, puis une voix de radio]
  - else:
    Des pas qui résonnent, une porte qui grince, puis un sèche-mains qui donne tout ce qu'il a. #fact:son #caption:[pas qui résonnent, porte, puis sèche-mains]
  }
- else:
  { confirme(e_L3, v_L3) == 1:
    Des pas qui résonnent, un moteur qui cale, puis une machine très polie : « Reprenez votre ticket. » #fact:son #caption:[pas qui résonnent, moteur, puis une voix de machine]
  - else:
    Des dizaines de voix chantent, la moins juste tout près du téléphone. Quelqu'un hurle : « Encore une ! » #fact:son #caption:[foule qui chante, tout près, puis un cri]
  }
}
À la fin, quelqu'un éternue. Personne ne dit « à tes souhaits ». #fact:eternuement #caption:[éternuement]
-> DONE

=== check_carte
La carte charge. Le campus apparaît, morceau par morceau.
Rue du Port : le parking. Rue des Lilas, à l'autre bout du campus : la bibliothèque. #fact:rues
Parking : deux niveaux sous la rue. {confirme(e_L1, v_L1) == 1:Le plus profond|Le plus proche de la surface} est fermé pour travaux, pas l'autre. #fact:niveau
{ e_L1 == "odd":
  Léo : son point est sur la salle des fêtes. Position de 23:02. #fact:position
- else:
  Léo : son point est sur le parking. Position de 23:46. #fact:position
}
Salle des fêtes : 3,9 étoiles. « Bien, mais fort. » #fact:etoiles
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
{v_I2 == 1:ton ciré, ton ciré|tes grimaces, tes grimaces}. on va pas en parler toute la nuit. tu viens ou pas #from:ines
-> DONE

=== esquive_I3
{v_I3 == 1:rue des Lilas, rue du Port|rue du Port, rue des Lilas}, tu vas pas me réciter le plan. viens #from:ines
-> DONE

// Le détail bizarre : la personne l'explique avec ce que le joueur a sous les yeux.

=== explique_L1
Regarde l'heure : 23:02. J'étais encore à la salle. Le parking, c'est du béton, chef, le GPS passe pas au travers. #from:leo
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

// Le fait va avec la phrase : la personne disait vrai, et le prend mal. averti_* ou parti_* suit toujours.

=== accord_leo
{ cycle:
  - Ça colle avec ce que je t'ai dit. Et tu me traites de menteur ? #from:leo
  - Relis. Ça va très bien avec ma phrase. Tu m'accuses d'avoir raison ? #from:leo
}
-> DONE

=== accord_ines
{ cycle:
  - ça colle avec ce que je t'ai dit. et tu m'accuses quand même #from:ines
  - relis, ça va très bien avec ma phrase. merci pour la confiance #from:ines
}
-> DONE

// Rien à voir. averti_* ou parti_* suit toujours.

=== rapport_leo
{ cycle:
  - Je vois pas le rapport entre les deux. #from:leo
  - Ces deux trucs se sont jamais rencontrés. #from:leo
}
-> DONE

=== rapport_ines
{ cycle:
  - je vois pas le rapport entre les deux #from:ines
  - tu mélanges deux trucs qui se connaissent pas #from:ines
}
-> DONE


// ---------- Fins ----------

=== fin_arnaque
{ verite == "A":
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
{ verite == "A":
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
Tu ne sauras jamais ce qui clochait.
Tu y repenseras sous la douche, un mardi.
-> DONE

=== fin_eteint
{ verite == "A":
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
