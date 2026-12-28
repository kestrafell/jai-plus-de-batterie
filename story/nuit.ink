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
Bracelet {v_I1 == 1:vert|orange} pour tous ce soir. Hier, c'était {v_I1 == 1:orange|vert}.
-> DONE


// ---------- Messages de Léo ----------

=== leo_0
Je suis en bas du parking, bouge pas. #from:leo
-> DONE

=== leo_1
T'as écouté mon vocal ? #from:leo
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
  Je suis descendu à {v_L3 == 1:23:10|23:35}. #from:leo #phrase:L3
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
  l'arrêt est derrière {v_I3 == 1:le parking|la bibliothèque} #from:ines #phrase:I3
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
Lundi, Léo : « On a fini avant-derniers au quiz. Y a du progrès. » #fact:quiz
{ e_L2 == "odd":
  { v_L2 == 1:
    En octobre, Léo : « J'ai qu'une sœur et elle est à Montréal. » Mardi : « Elle est rentrée, elle a déjà pris la voiture. » #fact:famille
  - else:
    En octobre, Léo : « J'ai qu'un frère et il est à Montréal. » Mardi : « Il est rentré, il a déjà pris la voiture. » #fact:famille
  }
- else:
  { confirme(e_L2, v_L2) == 1:
    Hier, Léo : « J'ai qu'un frère et il est à Montréal jusqu'en janvier. Ma sœur a déjà pris sa chambre. » #fact:famille
  - else:
    Hier, Léo : « J'ai qu'une sœur et elle est à Montréal jusqu'en janvier. Mon frère a déjà pris sa chambre. » #fact:famille
  }
}
Jeudi, Léo : « Chef, t'as toujours mon chargeur. » Toi : « je te le rends samedi ». #fact:chargeur
{ e_I2 == "odd":
  Ce soir, 21:10, Léo : « Y a pas de {v_I2 == 1:vestiaire|photomaton} cette année. » 22:40, toi : « si, j'ai trouvé, il est au sous-sol ». #fact:soiree
- else:
  Ce soir, 21:10, Léo : « Y a pas de {confirme(e_I2, v_I2) == 1:photomaton|vestiaire} cette année. » 22:40, toi : « j'ai fait tout le bâtiment, y en a pas ». #fact:soiree
}
-> DONE

=== check_photo
La photo d'Inès s'ouvre par le haut, lentement.
Au plafond, une guirlande. La moitié des ampoules participe. #fact:guirlande
{ e_I1 == "odd":
  Selfie devant la banderole « Fête d'hiver 2026 ». Bracelet {v_I1 == 1:vert|orange} au poignet. Fichier daté du 14 juillet 2019. #fact:selfie
- else:
  Selfie devant la banderole « Fête d'hiver 2026 ». Bracelet {confirme(e_I1, v_I1) == 1:vert|orange} au poignet. Aucune date dans le fichier. #fact:selfie
}
Dans l'autre main, un gobelet marqué « pas à moi ». #fact:gobelet
-> DONE

=== check_vocal
Vocal de Léo, enregistré à 23:25. Il n'y dit pas un mot.
Le vocal dure six secondes, dont deux de poche. #fact:duree #caption:[tissu qui frotte]
{ e_L3 == "odd":
  { v_L3 == 1:
    À 23:25 : de la musique très fort, puis une voix bien réveillée : « Il est 23:25 sur Radio Campus ! » #fact:son #caption:[musique, puis une voix de radio]
  - else:
    À 23:25 : des pas qui résonnent, une porte qui claque, puis un sèche-mains qui donne tout. #fact:son #caption:[pas qui résonnent, porte, puis sèche-mains]
  }
- else:
  { confirme(e_L3, v_L3) == 1:
    À 23:25 : des pas qui résonnent, un moteur qui cale, puis une barrière de parking qui bipe. #fact:son #caption:[pas qui résonnent, moteur, puis bip de barrière]
  - else:
    À 23:25 : des dizaines de voix chantent faux, puis quelqu'un au micro : « Encore une, la salle ! » #fact:son #caption:[foule qui chante, puis une voix au micro]
  }
}
À la fin, quelqu'un éternue. Personne ne dit « à tes souhaits ». #fact:eternuement #caption:[éternuement]
-> DONE

=== check_carte
La carte charge. Le campus apparaît, morceau par morceau.
Parking : niveau -{3 - confirme(e_L1, v_L1)} fermé pour travaux, l'autre est ouvert. #fact:niveau
{ e_L1 == "odd":
  Léo : son point est sur la salle des fêtes. Position de 23:02. #fact:position
- else:
  Léo : son point est sur le parking. Position de 23:46. #fact:position
}
Salle des fêtes : 3,9 étoiles. « Bien, mais fort. » #fact:etoiles
{ e_I3 == "odd":
  Arrêt Observatoire : derrière {v_I3 == 1:la bibliothèque|le parking}. Note : déplacé derrière {v_I3 == 1:le parking|la bibliothèque} jusqu'au 31/12. #fact:arret
- else:
  Arrêt Observatoire : derrière {confirme(e_I3, v_I3) == 1:le parking|la bibliothèque}. Note : abri repeint le 01/12, merci de ne pas toucher. #fact:arret
}
-> DONE


// ---------- Confronter ----------

=== confronter
Tu me dis « {phrase_citee} » #from:moi
Et moi, j'ai ça. {fait_cite} #from:moi
-> DONE

// Le mensonge : la personne nomme le fait, et refuse d'y répondre.

=== esquive_L1
Le niveau -{v_L1}, les travaux, on s'en fiche. Descends. #from:leo
-> DONE

=== esquive_L2
Montréal, Montréal. Tu veux le passeport de {v_L2 == 1:ma sœur|mon frère} ou tu veux rentrer ? #from:leo
-> DONE

=== esquive_L3
{ v_L3 == 1:
  Ça chante, ça chante. On va pas refaire toute la soirée. Descends. #from:leo
- else:
  Une barrière qui bipe, et alors ? On va pas y passer la nuit. Descends. #from:leo
}
-> DONE

=== esquive_I1
{v_I1 == 1:orange, vert|vert, orange}, c'est qu'un bracelet. tu viens ou pas #from:ines
-> DONE

=== esquive_I2
{v_I2 == 1:vestiaire, pas de vestiaire|photomaton, pas de photomaton}, on s'en fiche. viens #from:ines
-> DONE

=== esquive_I3
{v_I3 == 1:bibliothèque, parking|parking, bibliothèque}, tu vas pas me réciter la carte. viens #from:ines
-> DONE

// Le détail bizarre : la personne l'explique avec ce que le joueur a sous les yeux.

=== explique_L1
Position de 23:02, chef. À 23:02, j'étais encore à la salle. J'ai bougé depuis, le point non. #from:leo
-> DONE

=== explique_L2
{ v_L2 == 1:
  Ça, c'était en octobre. Lis la suite, chef : mardi elle était rentrée, et elle avait déjà pris la voiture. #from:leo
- else:
  Ça, c'était en octobre. Lis la suite, chef : mardi il était rentré, et il avait déjà pris la voiture. #from:leo
}
-> DONE

=== explique_L3
{ v_L3 == 1:
  C'est l'autoradio, chef. Le monsieur le dit lui-même : « sur Radio Campus ». #from:leo
- else:
  C'est les toilettes de la salle, chef. T'as déjà vu un sèche-mains dans un parking ? #from:leo
}
-> DONE

=== explique_I1
mon téléphone se croit en 2019. la banderole derrière moi dit 2026, fie-toi à la banderole #from:ines
-> DONE

=== explique_I2
ça c'est léo à 21:10. à 22:40 tu lui réponds que tu l'as trouvé, au sous-sol. ben voilà, c'était là #from:ines
-> DONE

=== explique_I3
lis la note : déplacé jusqu'au 31/12. on est le 19, donc il est où je te dis #from:ines
-> DONE

// Le fait va avec la phrase.

=== accord_leo
{ cycle:
  - Ben oui. Ça va avec ce que je t'ai dit. #from:leo
  - Voilà. Toi, moi et ton écran, on est tous d'accord. #from:leo
}
-> DONE

=== accord_ines
{ cycle:
  - oui. et ça va très bien avec ce que je t'ai dit #from:ines
  - ben oui. on est d'accord, toi, moi et ton téléphone #from:ines
}
-> DONE

// Le fait du mensonge, mais avec une autre phrase.

=== compare_leo
{ cycle:
  - Et tu compares ça à quoi, au juste ? #from:leo
  - Attends. Tu mets ça en face de quoi, là ? #from:leo
}
-> DONE

=== compare_ines
{ cycle:
  - et tu compares ça à quoi, au juste #from:ines
  - attends, tu mets ça en face de quoi, là #from:ines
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
  Ton écran s'éteint dans l'escalier. Tu finis de mémoire : en bas, puis le poteau.
  Le premier poteau n'est pas le bon. Le quatrième, si.
  Léo dort déjà dans la voiture. {v_L2 == 1:Sa sœur|Son frère} soupire et démarre.
- else:
  Ton écran s'éteint à mi-chemin. Tu finis de mémoire : tout droit, puis le banc.
  Inès lève la main. « J'allais commencer à parler au banc. »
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
