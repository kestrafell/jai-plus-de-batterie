// Bouge pas : tous les textes de la partie.
//
// Lignes : #from: leo, ines, nuit, pub ou moi (sans étiquette : récit), #caption: sous-titre d'un son.
// Choix : #cost: prix, #do: action, #key: nom unique dans tout le fichier.
//
// verite : "A", Léo est Léo. "B", Inès est réelle.
// p_* : ce que montre chaque vérification, "A" ou "B". Une seule contredit verite.
//
// {nuit_0:texte} ne s'affiche que si le joueur a déjà reçu nuit_0.
//
// Hors des check_*, explique_* et fin_*, un texte ne dépend jamais de ces variables.

VAR verite = "A"
VAR p_hist = "A"
VAR p_photo = "A"
VAR p_vocal = "A"
VAR p_carte = "A"
VAR p_appel = "A"

-> DONE


// ---------- Messages de Léo ----------

=== leo_0
Je suis en bas du parking, bouge pas. #from:leo
-> DONE

=== leo_1
T'as écouté mon vocal ? #from:leo
Ma sœur nous ramène. Elle est garée en bas et elle soupire. #from:leo
-> DONE

=== leo_2
Si tu penses au N4, il passe plus depuis lundi. #from:leo
-> DONE

=== leo_3
Ma sœur a dit qu'elle comptait jusqu'à cent. #from:leo
Elle en est à soixante. #from:leo
-> DONE


// ---------- Messages d'Inès ----------

=== ines_0
c'est inès, de la soirée #from:ines
viens à l'arrêt observatoire, le N4 passe encore #from:ines
-> DONE

=== ines_1
tu te souviens pas de moi, c'est ça #from:ines
regarde la photo, ça ira plus vite #from:ines
-> DONE

=== ines_2
si ton plan c'est le parking, je suis passée devant, j'ai vu personne #from:ines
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
* [T'es où exactement ? #cost:5 #do:reply:leo #key:leo_ou]
  T'es où exactement ? #from:moi
  En bas, près du poteau. #from:leo
  Y a beaucoup de poteaux. Celui-là, il est près de moi. #from:leo
* [Attends-moi deux minutes. #cost:5 #do:reply:leo #key:leo_attends]
  Attends-moi deux minutes. #from:moi
  Deux vraies minutes ou deux minutes de toi ? #from:leo
* [Pourquoi t'es descendu sans moi ? #cost:5 #do:reply:leo #key:leo_sans_moi]
  Pourquoi t'es descendu sans moi ? #from:moi
  J'ai dit « on y va ». Y a que moi qui y suis allé. #from:leo
* [Prouve que c'est toi. #cost:5 #do:accuse:leo #key:leo_prouve]
  Prouve que c'est toi. #from:moi
  C'est moi. Tu veux quoi, une attestation ? #from:leo
* [T'es pas Léo. #cost:5 #do:accuse:leo #key:leo_pas_leo]
  T'es pas Léo. #from:moi
  Ah. Et je suis qui, alors ? #from:leo
  Prends ton temps, il fait trois degrés. #from:leo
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
* [Comment t'as eu mon numéro ? #cost:5 #do:reply:ines #key:ines_numero]
  Comment t'as eu mon numéro ? #from:moi
  tu me l'as donné #from:ines
  enfin tu l'as crié, y avait la musique #from:ines
* [On s'est parlé où ? #cost:5 #do:reply:ines #key:ines_ou]
  On s'est parlé où ? #from:moi
  près des manteaux #from:ines
  tu cherchais le tien. ou la sortie, j'ai pas bien compris #from:ines
* [T'es sûre pour le bus ? #cost:5 #do:reply:ines #key:ines_bus]
  T'es sûre pour le bus ? #from:moi
  sûre à 80 % #from:ines
  les 20 % qui restent, c'est le bus #from:ines
* [T'es un robot. #cost:5 #do:accuse:ines #key:ines_robot]
  T'es un robot. #from:moi
  un robot aurait un meilleur plan que le N4 #from:ines
* [C'est une arnaque, ton truc. #cost:5 #do:accuse:ines #key:ines_arnaque]
  C'est une arnaque, ton truc. #from:moi
  je te propose un bus #from:ines
  c'est nul, comme arnaque #from:ines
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
* [Relire l'historique de Léo #cost:3 #do:check:hist #key:hist] -> check_hist
* [Ouvrir la photo d'Inès #cost:8 #do:check:photo #key:photo] -> check_photo
* [Écouter le vocal de Léo #cost:10 #do:check:vocal #key:vocal] -> check_vocal
* [Ouvrir la carte #cost:15 #do:check:carte #key:carte] -> check_carte
* [Appeler Léo #cost:20 #do:check:appel #key:appel] -> check_appel
* [Lire l'info Nuit+ #cost:2 #do:open:nuit_0 #key:ouvrir_nuit_0] -> nuit_0_ouvert
* [Lire l'autre info Nuit+ #cost:2 #do:open:nuit_1 #key:ouvrir_nuit_1] -> nuit_1_ouvert
* [Voir mon cadeau #cost:2 #do:open:pub_0 #key:ouvrir_pub_0] -> pub_0_ouvert
* [Aller au parking #cost:20 #do:leave:leo #key:partir_leo]
  Tu prends l'escalier du parking. Il sent l'escalier de parking.
* [Aller à l'arrêt Observatoire #cost:20 #do:leave:ines #key:partir_ines]
  Tu marches vers l'arrêt Observatoire. De loin, il y a un banc.
+ -> DONE
- -> DONE


// ---------- Vérifications ----------

=== check_hist
Tu remontes aux fois où Léo te cherchait. Mardi : « chef t'es où ? » Jeudi : « chef je te vois pas ».
{ p_hist == "A":
  23:31, il te cherche encore : « chef je te trouve plus ». 23:40 : « chef réponds ».
  Quand il te cherche, c'est toujours « chef ». Cette fois aussi.
- else:
  23:31, il te cherche encore : « je te trouve plus ». 23:40 : « réponds ».
  Toutes les autres fois, il y avait « chef » devant. Là, rien.
}
-> DONE

=== check_photo
Un selfie flou, la moitié d'un visage. Derrière, la guirlande de la salle.
{ p_photo == "A":
  Dans un coin, un logo : une petite voiture et « VTC, réservez vite ».
  On ne met pas de logo sur un selfie. On en met sur une pub.
- else:
  Au poignet, le bracelet de la fête. Vert, comme le tien.
  Les bracelets d'hier étaient orange.
}
-> DONE

=== check_vocal
Vocal, 0:06. Tu colles le téléphone à ton oreille. #caption:[souffle, puis une voix]
{ p_vocal == "A":
  « Ouais c'est moi, je suis en bas, descends. » #from:leo #caption:[voix de Léo, écho de parking]
  Ça résonne comme dans un parking. À la fin, son rire de phoque habituel. #caption:[rire de Léo, qui résonne]
- else:
  « Ouais c'est moi, je suis en bas, descends. » #from:leo #caption:[voix de Léo]
  Un klaxon, deux coups brefs. Tu relances son vocal de la semaine dernière. #caption:[klaxon, deux coups brefs]
  Le même klaxon. Deux coups brefs. On dirait un vieux vocal, renvoyé ce soir. #caption:[vieux vocal : même klaxon, deux coups brefs]
}
-> DONE

=== check_carte
La carte charge. Le campus apparaît, puis le point de Léo.
{ p_carte == "A":
  Il est dans le parking. Il fait trois mètres à gauche, trois mètres à droite.
  Il tourne en rond pour se réchauffer.
- else:
  Il est sur la salle des fêtes. Le parking est de l'autre côté du campus.
  Dernier déplacement : il y a trois heures.
}
-> DONE

=== check_appel
Ça sonne. #caption:[tonalité, deux fois]
{ p_appel == "A":
  Ça décroche tout de suite. Il souffle, comme après un escalier. #caption:[respiration essoufflée, quatre secondes]
  Quatre secondes, puis ça coupe. Quelqu'un qui se cache n'aurait pas décroché. #caption:[l'appel coupe]
- else:
  Appel refusé. #caption:[deux bips courts, appel refusé]
  peux pas parler #from:leo #caption:[vibration, nouveau message]
  Il peut écrire, par contre.
}
-> DONE


// ---------- La piste fausse, expliquée à la fin ----------

=== explique_hist
{ verite == "A":
  Léo avait trop bu pour écrire « chef ». Il a mis quatre minutes à écrire « parking ».
- else:
  Le voleur avait relu vos anciens messages. Il a pris des notes sur « chef ».
}
-> DONE

=== explique_photo
{ verite == "A":
  Le robot avait repris une photo publique de la fête. Le bracelet était vrai, Inès non.
- else:
  Inès t'avait envoyé une capture d'écran, avec une pub restée dessus. Elle s'en veut un peu.
}
-> DONE

=== explique_vocal
{ verite == "A":
  Ce klaxon, c'est l'alarme d'une voiture du parking. Deux coups brefs, chaque soir. Tout le monde a renoncé.
- else:
  Le voleur t'avait renvoyé un vieux vocal de Léo. Le rire était vrai, mais il datait.
}
-> DONE

=== explique_carte
{ verite == "A":
  Le GPS de Léo était figé. Pour son téléphone, la fête continue.
- else:
  Le voleur marchait dans le parking avec le téléphone de Léo. Il est parti avant toi.
}
-> DONE

=== explique_appel
{ verite == "A":
  Léo n'avait presque plus de réseau. Son téléphone a rejeté l'appel, alors il a écrit.
- else:
  C'était le voleur. Il a soufflé sans rien dire, en espérant que ça suffise.
}
-> DONE


// ---------- Fins ----------

=== fin_arnaque
{ verite == "A":
  À l'arrêt, pas de N4 et pas d'Inès. Une voiture s'arrête, la vitre descend.
  « C'est pour le VTC ? 4,90 € de réservation et on y va. »
  Tu paies. Il y va. Sans toi.
- else:
  Au parking, personne. Pas de Léo, pas de sœur, pas de voiture.
  Un message : « envoie 4,90 € pour la barrière ».
  Tu paies. La barrière était déjà ouverte.
}
-> DONE

=== fin_rentre
{ verite == "A":
  Léo est en bas, près d'un poteau, avec un cornet de frites froides.
  Il t'en tend une. « T'as mis du temps. » Dans la voiture, sa sœur soupire.
- else:
  Il y a bien un banc mouillé. Il y a bien une Inès, qui t'a gardé le côté sec.
  Le N4 arrive. {nuit_0:Nuit+ avait raison, il va devenir insupportable.}
}
Tu rentres. Ton téléphone affiche encore 1 %.
-> DONE

=== fin_eteint
{ verite == "A":
  Ton écran s'éteint dans l'escalier. Tu finis de mémoire : en bas, puis le poteau.
  Le premier poteau n'est pas le bon. Le quatrième, si.
  Léo dort déjà dans la voiture. Sa sœur soupire et démarre.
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

=== chance
Tu as eu de la chance.
-> DONE
