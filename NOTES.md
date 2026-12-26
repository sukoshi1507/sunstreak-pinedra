# SUNSTREAK sur Pinedra : notes de travail (26/12/2026)

## SUNSTREAK 1.0 · préparation de la publication 1.0.1

La version publique reprend le code et les données de la 0.5.1. Seuls les deux fichiers VERSION des archives changent. La machine de test et les arbres de travail restent en 0.5.1. Conserver les deux manifestes. Le dépôt principal contient la procédure dans PASSATION-1.0.md.

**Sources.** Le JavaScript de `game/` et de `../work/sunstreak-src` produit les mêmes fichiers SD et HD en 0.5.1. Les tests de conduite utilisent des profils temporaires.

## 0.5.1 · Performances sur MiSTer · 26 décembre 2026

Les deux éditions Pinedra portent le même numéro. En SD, seul le fichier VERSION change. Le code de jeu et le binaire SD sont identiques à ceux mesurés en début de session. La HD garde sa définition de 640 × 360.

Dans la version HD, les dix bandes du cycle jour/nuit sont appliquées pendant la copie du ciel, en conservant la source pour les reflets. Le tampon des teintes est réutilisé à éclairage constant. Les 66 étoiles utilisent le catalogue du jeu et sont dessinées en C. Le voile de brume ne réécrit que les pixels sélectionnés par le tramage. La route mouillée ou vitrée utilise un ton médian et un reflet à parts égales. Les grandes façades de Neon City sont échantillonnées par paires de colonnes. Ces deux simplifications modifient légèrement le détail du décor. La circulation, les particules, les commandes et les règles de course sont conservées.

Le scénario `tools/tests/tour-050-live.js` compte les nouvelles images dessinées sur 300 pas par scène avec le son et les effets actifs. Les changements forcés de monde sont en dehors des fenêtres. La moyenne de chaque fenêtre ne garantit pas 60 i/s à chaque instant.

| Grand Tour, images/s | SD | HD 0.5.0 | HD 0.5.1 |
|---|---:|---:|---:|
| Hydro Rush | 60,00 | 60,00 | 60,00 |
| Neon City de nuit | 60,00 | 46,53 | 59,37 |
| Dino Volcano sous les cendres | 60,00 | 58,27 | 59,37 |
| Cosmic Highway | 59,80 | 51,92 | 59,32 |

Sur le scénario HD complet, y compris les mises en place et les sauts artificiels entre mondes, le rapport donne 58,89 images/s en moyenne sur les fenêtres de deux secondes, avec un minimum de 52,24. Les 60 i/s constants restent à atteindre.

Contrôles annexes effectués sur PC et sous QEMU Cortex-A9. Les huit itinéraires et le partage des scores passent sur PC. La conduite continue aboutit à 11 537 578 points dans les deux résolutions. Les tests ARM smoke, daylight, tour et sky-mask passent aussi. Le test gloss couvre 11 264 combinaisons de reflet et de découpage. Les 19 captures PC comparent les optimisations de ciel à la variante qui avait déjà les simplifications de route et de façades.

Les 20 fichiers installés ont été vérifiés deux fois par SHA-256. Les quatre fichiers remplacés ont été revérifiés dans `/media/fat/.ss-perf.9War0R/previous`. Les archives locales sont dans `../work/sunstreak-backup-0.5.0.Vfp5Ln`. Les essais Pinedra utilisent un profil temporaire.

En course classique HD installée, `tools/tests/steady.js` compte 2 876 images sur 48,04 s, soit 59,86 i/s. Les huit fenêtres de six secondes donnent dans l’ordre 60,00 · 59,66 · 60,00 · 59,50 · 59,85 · 60,03 · 60,00 · 59,86 i/s. Avec les mises en place, le minimum sur deux secondes est de 57,94 i/s. Le transfert vidéo moyen prend 3,37 ms.

Le contrôle final a retrouvé MENU. Les fichiers temporaires du banc ont été retirés et la connexion de test fermée.

## 0.5.0 · Grand Tour · 26 décembre 2026

Freiner en braquant pendant 12 pas à partir de 40 m/s, puis relâcher le frein et accélérer au signal GAS! pour une poussée de 48 pas. Une balise indique un passage secret de 420 m dans le deuxième secteur de chaque monde. Le jour, le crépuscule, la nuit et l’aube suivent la distance. Après la troisième étape, Hydro Rush propose douze portes en 30 secondes, trois vies et jusqu’à 12 000 points et six secondes. Les deux vols restent disponibles après les étapes 2 et 4. Le jeu conserve les anciens records par parcours.

Le navigateur et les deux exécutables PC ont terminé cinq étapes, trois bonus et cinq duels avec un score identique de 11 537 578. Les tests de conduite vérifient les huit itinéraires et la relecture des records entre les deux résolutions. Les 331 références visuelles classiques restent inchangées.

Mesures sur MiSTer via `tools/tests/tour-050-live.js` du port et profil temporaire. Chaque fenêtre couvre environ cinq secondes. Le scénario vérifie aussi le drift, le saut de 420 m, le temps gelé et deux portes réussies. Les quatre valeurs sont des mesures d’images nouvelles. La SD a été testée avant une modification de la boucle qui parcourt les étoiles. Le MiSTer était occupé lors de la tentative de répétition après installation. Les chiffres HD correspondent au rendu retenu.

| Scène | SD (i/s) | HD (i/s) |
|---|---:|---:|
| Hydro Rush | 60,00 | 60,00 |
| Neon City de nuit | 60,00 | 46,53 |
| Cendres de Dino Volcano | 59,20 | 58,27 |
| Tempête ionique | 60,00 | 51,92 |

Sur la même séquence HD à Neon City, le contrôle sans coloration du ciel a donné 52,09 i/s. La variante à six bandes a atteint 48,18 i/s mais a réduit la cadence des deux autres mondes. Le dégradé complet reste actif. Les fenêtres courtes ne garantissent pas 60 i/s sur une course complète.

Les 20 empreintes installées ont été relues après publication sur la carte locale. Les quatre fichiers remplacés restent disponibles dans `/media/fat/.ss-perf.nOSV25/previous`. Sauvegarde du port avant mise à jour dans `../work/sunstreak-backup-0.4.1.zbeED0`.

## 0.4.1 · Aspiration et météo · 26 décembre 2026

Dans Grand Tour, rester une demi-seconde derrière la même voiture du trafic puis déboîter sous les gaz dès que PULL OUT! apparaît. La poussée dure 1,8 s. Le test atteint 337 km/h sur les deux éditions MiSTer. Les huit mondes ont chacun deux fronts météo liés à la distance. Les particules utilisent un générateur indépendant pour conserver le même trafic. L’adhérence et les règles de la campagne classique restent inchangées.

Sur MiSTer, le scénario `tools/tests/boost-live.js` du port vérifie le turbo puis mesure les images nouvelles sur 3,5 s par monde après une seconde de stabilisation dans le premier front. Moyennes pondérées de 59,99 i/s en SD et 59,72 en HD. Dino Volcano reste à surveiller. Les mesures courtes ne garantissent pas 60 i/s sur une course complète.

| Monde | SD (i/s) | HD (i/s) |
|---|---:|---:|
| Azure Coast | 59,99 | 60,04 |
| Redrock Canyon | 60,00 | 60,01 |
| Sakura Highlands | 60,00 | 59,71 |
| Frostbite Pass | 60,01 | 60,03 |
| Neon City | 60,00 | 59,92 |
| Dino Volcano | 60,00 | 58,24 |
| The Abyss | 59,92 | 60,00 |
| Cosmic Highway | 60,00 | 59,84 |

Les chiffres du compteur sont précalculés jusqu’à la vitesse maximale du turbo sur Pinedra. Sur Cosmic Highway en HD, la référence longue donnait 59,42 i/s, la variante de route 59,30 et le ciel réutilisé 59,40. Les deux essais ont été écartés. Le moteur C reste identique à la 0.4.0.

Tests PC SD et HD avec profils temporaires. Huit parcours validés, records relus dans l’autre résolution, cinq étapes continues à 12 127 238 points et quatre duels gagnés. Tests turbo et météo validés aussi sous Chromium et QEMU ARM. Les 331 références visuelles de la campagne restent inchangées.

Après installation, huit échantillons de six secondes en conduite classique ont donné 59,89 i/s en HD. Les 20 empreintes de la version 0.4.1 ont été contrôlées sur la carte. Retour à la 0.4.0 possible avec les quatre fichiers conservés dans `/media/fat/.ss-perf.sbtmv7/previous`. Sauvegarde locale du port dans `../work/sunstreak-backup-0.4.0.8s1NXD`.

## 0.4.0 · Grand Tour · 26 décembre 2026

Installée en SD et HD sur le MiSTer à 07 h 42 UTC et synchronisée avec les deux versions PC. Depuis Start Game, deux fois Haut puis validation. La carte est un aperçu. Le choix au portique dépend de la position de la voiture. Trois choix binaires donnent huit parcours de cinq mondes. Le Grand Tour a cinq duels et deux vols facultatifs, après les étapes 2 et 4. Le championnat classique, Sprint et les cinq modes Bonus restent séparés.

La table tourRecords du profil partage les huit meilleurs scores entre les éditions SD et HD. Elle est facultative. Les tests croisés relisent les huit entrées dans l’autre résolution après un changement de volume. Sur PC et dans Chromium, le pilote automatique a parcouru les cinq étapes et les deux raids sans saut ni ajout artificiel de temps. Les huit itinéraires ont aussi été testés par franchissements simulés sur PC, dans Chromium et sous QEMU ARM. Les 331 empreintes du navigateur concordent après modification de la seule référence du menu, indice 324. Les tests classiques, les commandes tactiles simulées, la reprise après échec d’écriture et les profils temporaires passent.

Sur le MiSTer, le scénario accéléré tour-live.js a déclenché le duel de Luz, une sortie gauche, une sortie droite, Sunset Raid et la reprise à Neon City. Moyennes des 15 fenêtres avec transitions, 59,88 i/s en SD et 59,45 i/s en HD. La carte fixe est réutilisée entre les appuis. Sur la première fenêtre HD, 56,86 i/s contre 49,25 avant cette modification. Sur Cosmic Highway, la copie du ciel derrière les portions opaques de la route a été réduite, sans changer l’image sur 160 comparaisons déterministes. Essai isolé de ce rendu avec les données précédentes, 59,42 i/s sur 50,07 s, contre 59,34 lors du précédent passage. Cet écart est trop faible pour conclure à lui seul. Les 60 i/s ne sont pas garanties en permanence.

Retour arrière vérifié. Les cinq fichiers remplacés ont une copie sous /media/fat/.ss-perf.S9XgJi/previous/pinedra sur le MiSTer. Les archives locales port.tar et work.tar sont dans ../work/sunstreak-backup-0.3.7.eEftl3. Les 20 empreintes de la version précédente ont été vérifiées avant transfert. Les 20 nouvelles ont été contrôlées deux fois, les cinq fichiers sauvegardés également. Les profils du joueur sont hors des paquets et des essais.

Vérification finale sur le binaire HD installé, sans substitution. Huit échantillons de six secondes en conduite classique après deux secondes de stabilisation par monde, 2 864 images en 48,06 s, soit 59,60 i/s. La mesure précédente de la 0.3.7 était de 59,90. Le MiSTer est revenu au menu et les fichiers temporaires ont été nettoyés. Aucun redémarrage nécessaire.

Repères du port. Les fichiers 10_tour, 10_racers et 10_interlude sont inclus par tools/bundle.mjs. Le marqueur du pilote est un objet projeté distinct car le rendu C prend directement en charge la voiture. La copie partielle du ciel HD se trouve dans copyCosmicSky de src/render.c. Les reflets conservent leur tampon source complet. Les décors de vol utilisent raidArt. Le manifeste checksums/0.4.0.sha256 exclut les sauvegardes. Contrôles locaux avec tools/test-tour.sh ../work et tools/test-campaign.sh ../work. Le guide français et le plan des sources sont dans NEWG/GRAND-TOUR.md.

## Conclusion des essais de la cassette HD à 06 h 43 UTC

Sur deux décomptes, la variante 2 du zoom HD atteint 59,35 i/s, contre 59,40 pour la première. Comparaison prolongée du premier prototype et de la 0.3.7 sur six décomptes chacun. 1 439 images en 24,178 s contre 1 437 en 24,179 s, soit 59,52 contre 59,43 i/s. La pire valeur du 95e centile sur les fenêtres de deux secondes monte de 24,0 à 26,1 ms. Le gain de deux images sur six départs est trop faible pour justifier une mise à jour. La 0.3.7 reste installée et les deux sources de production sont inchangées. MENU et nettoyage confirmés, connexion fermée.

Le dossier experiments/tape-zoom du port conserve les deux variantes sous forme de correctifs indépendants, les mesures et les scénarios. Aucun exécutable expérimental distribué.

## Mesure de la cassette HD à 06 h 33 UTC

Sur le MiSTer, deux décomptes de la 0.3.7 HD installée donnent 58,49 et 58,44 i/s, moyenne 58,47. Essai temporaire 1 de tapeZoom avec duplication des lignes identiques du décor et détection des zones transparentes de la voiture, 59,16 et 59,65 soit 59,40 i/s. Les fenêtres avec transitions restent variables. Contrôle du retour MENU après chaque essai, nettoyage et fermeture de la connexion. Rien de modifié sur console.

La variante 2 tient aussi compte de la dernière ligne visible derrière chaque image de l’autoradio. Elle est prête pour une mesure temporaire. Copies dans /tmp/ss-zoom.e2qxYd, port et port2 respectivement, binaires zoom1 et zoom2, game.js associé à zoom2. Comparaison des 183 images HD identiques sur PC en rendu déterministe et contrôle sur ARM émulé par échantillonnage sur ces 183 images. Pause, passage de l’intro, retour au menu et départ validés sur PC. Les versions du port et de la console restent en 0.3.7.

## Version 0.3.7 installée le 26/12 à 06 h 13 UTC

Le chargement du classement accepte désormais le marqueur 9 de ALL CLEAR. Il était écarté à la réouverture après les huit mondes. Aucun changement de format, de moteur natif ou de chronos. tools/tests/campaign.js sur profil vierge temporaire a bouclé les 24 secteurs, le générique et la saisie des initiales. Après redémarrage, AAA 20461584 en SD et AAA 21491329 en HD ont gardé leur marqueur 9. Relance directe du monde 4 validée.

Tests sur MiSTer avec profils jetables et vérification ALL_CLEAR_OK dans les deux éditions. Huit parcours de 6 s chacun après 2 s de stabilisation par monde. SD 60,01 i/s, HD 59,90 i/s (59,67 à 60,01 selon le monde). En incluant les transitions, les 31 fenêtres du journal donnent 59,96 en SD et 59,81 en HD. Ces mesures comptent les images calculées et ne garantissent pas 60 i/s constantes. Journaux /tmp/ss-037.QsONn1/steady-{sd,hd}.log.

Les 20 empreintes de la version précédente ont été contrôlées avant installation. Double vérification des 20 nouvelles et des quatre fichiers de secours dans /media/fat/.ss-perf.EZgyUm/previous/pinedra. MENU confirmé sans trace du banc, connexion fermée. Aucun profil joueur utilisé. Le test PC tools/test-campaign.sh du port vérifie le transfert des scores de victoire SD vers HD et inversement après modification du volume et relecture. Le navigateur HD termine aussi la campagne. Les 331 images de référence SD sont identiques.

Sur le MiSTer, 0.3.7 HD installée, Cosmic Highway sur 50,25 s après 2 s de préparation. 2 982 nouvelles images, soit 59,34 i/s. Minimum 57,50 i/s sur les 26 fenêtres natives de deux secondes, transfert moyen 3,01 ms. Profil temporaire, ALL_CLEAR_OK et END_BENCH, retour MENU et nettoyage confirmés. Journal /tmp/ss-037.QsONn1/cosmic-live-hd.log.

Le port fournit tools/report.mjs. Lancer node tools/report.mjs steady JOURNAL_SD JOURNAL_HD, ou remplacer steady par cosmic ou intro pour les scénarios correspondants. Le rapport utilise les images dessinées et le temps écoulé. Il rejette un test incomplet ou réalisé sur un autre monde. Vérifié sur les deux éditions, les deux anciens journaux de cassette et deux cas négatifs.

## Version 0.3.6 installée le 26/12 à 06 h 01 UTC

Rival indique les trois temps intermédiaires et les écarts par secteur. Convoi express récompense une demi-seconde dans l'aspiration suivie d'un dépassement propre, cumulable avec le passage rapproché. Les deux éditions PC valident le scénario tools/tests/duel-live.js avec un profil temporaire. CHARGE 30, CONVOY 1 1 1500, DUEL 1439 1 -125. Tests de reprise des écritures, partage de profil SD/HD, défis et secteurs validés. Tests QEMU des huit mondes et Sprint et contrôles PC de l'introduction et de la manette réussis.

Un essai distinct de mise en cache des palettes de brouillard et des phares a atteint 59,28 i/s sur le trajet prolongé de Cosmic Highway. Les 160 vues comparées étaient identiques. Le gain de performance n'était pas établi, donc la 0.3.6 conserve les exécutables natifs de la 0.3.5. Seuls VERSION et data/game.js changent par édition. Les 20 empreintes des cartes locales sont vérifiées. Retour arrière PC dans ../work/sunstreak-backup-0.3.5.cAZ44I. Les deux éditions ont passé tools/tests/duel-live.js sur le MiSTer avec leurs profils temporaires. CHARGE 30, CONVOY 1 1 1500 et DUEL 1439 1 -125 comme sur PC. Sur les 17 fenêtres avec transitions, 59,88 i/s en SD et 59,60 en HD. END_BENCH, retour MENU et nettoyage vérifiés. Journaux /tmp/ss-036-duel-{sd,hd}.log.

Installation des deux versions après contrôle des 20 empreintes de la 0.3.5. Les 20 nouvelles empreintes ont été contrôlées deux fois, les quatre fichiers de secours sont vérifiés dans /media/fat/.ss-perf.yunQGu/previous/pinedra. Aucun profil joueur modifié.

## Version 0.3.5 installée le 26/12 à 05 h 31 UTC

Les écritures échouées affichent un avertissement. L'ancien fantôme reste intact tant que le nouveau record n'est pas enregistré. Les données en attente sont accessibles en mémoire et réessayées au retour au titre ou à la sauvegarde suivante. Vérification avec tools/test-recovery.sh, incluant l'échec réel de création du fichier temporaire, lecture croisée SD et HD avec tools/test-arcade.sh. Le scénario tools/tests/rewards-live.js relit maintenant les quatre records sur son profil temporaire.

Les grands titres utilisent des intervalles horizontaux pour les contours et ombres. Les deux décors des raids sont préparés au lancement. Comparaisons PC, 90 images de texte et 18 transitions identiques par résolution. Le traitement HD des reflets NEON réduit les calculs aux pixels retenus par le masque de Bayer. Sur Cortex-A9 émulé, 38 016 lignes conformes au calcul scalaire et 24 vues aux couleurs inchangées avec correction de l'alpha des reflets. Essai matériel du candidat HD avant modification des sauvegardes, 59,42 i/s sur Cosmic Highway, pire fenêtre de deux secondes à 56,08. Les 60 i/s ne sont pas garanties.

Vérifications PC et QEMU réussies sur les deux éditions. Les 20 empreintes des cartes locales sont vérifiées. Retour arrière local via ../work/sunstreak-backup-0.3.4.T9R677. Sur la console, les deux paquets finaux passent rewards-live.js. Les quatre scores sont relus sur le profil temporaire à chaque essai. Les dix fenêtres incluant les transitions et les menus donnent 59,84 i/s en SD et 58,97 en HD. En HD le pic passe de 113,14 à 64,94 ms. Journaux /tmp/ss-035-final-rewards-{sd,hd}.log. END_BENCH et retour au MENU vérifiés.

Les deux éditions ont été installées après vérification des 20 empreintes de la 0.3.4, puis les 20 nouvelles empreintes ont été vérifiées deux fois. Les six fichiers de secours sont vérifiés dans /media/fat/.ss-perf.DkKQdD/previous/pinedra. Aucun profil joueur modifié. Nettoyage et retour au menu vérifiés.

## Version 0.3.4 installée le 26/12 à 04 h 31 UTC

Les raids récompensent les frôlements sans bouclier. Les quatre défis à points ont trois médailles chacun, dérivées des records. Sun Chaser affiche un guide de trajectoire et annonce la prochaine porte dorée. La cassette reste en place. Seuls VERSION et data/game.js changent sur chaque carte. La liaison ARM HD a redonné le même exécutable. Après interruption à l’emballage, les cartes ont été assemblées avec la fin de build.sh, les exécutables et les données de la 0.3.3 vérifiés à l’identique. Sauvegarde PC ../work/sunstreak-backup-0.3.3.Z375oF.

Tests PC SD/HD réussis pour le trafic, les polices, les huit Sprint, les profils antérieurs et le partage des scores, des médailles et du fantôme entre éditions. Intro et commandes vérifiées. Sous QEMU ARM, smoke.js valide huit mondes, Sprint, frôlements, médailles et guide SD/HD. Les 20 empreintes des cartes locales sont vérifiées. Sur MiSTer, essai provisoire HD via tools/tests/rewards-live.js réussi, 58,65 images/s en moyenne sur dix fenêtres avec transitions et menus. END_BENCH et retour au menu vérifiés. La SD a ensuite passé le même scénario temporaire à 59,64 images/s. Les quatre scores intermédiaires sont identiques, 400, 750, 1 250 et 100. Journaux /tmp/ss-034-rewards-{sd,hd}.log. Ces moyennes avec menus et chargements ne mesurent pas la conduite stabilisée.

Après retour au MENU, installation des quatre fichiers de la SD et de la HD. Contrôle SHA-256 des 20 fichiers avant remplacement puis deux fois après. Les quatre fichiers de retour arrière sont vérifiés dans /media/fat/.ss-perf.HFHk9U/previous/pinedra. Aucun profil joueur modifié. Banc nettoyé, autre session p_MVCheck observée après installation et laissée intacte.

## Version 0.3.3 installée le 26/12 à 03 h 48 UTC

Les deux versions incluent le nouveau traitement du trafic. La HD accélère aussi les textes, les parois de cristaux et les sprites larges. Les marges transparentes et le centre des anneaux sont écartés par deux intervalles par ligne. Le budget de 24 Mio du cache HD comprend les intervalles. Les pixels des 166 vues de référence sont identiques, ainsi que 1 200 projections de cristaux et 540 projections de sprites comparées à un échantillonnage direct. Test de charge du cache réussi sous ASan et UBSan, fuites désactivées. Les 32 300 requêtes incluaient 30 302 évictions. Les deux éditions PC passent les tests de trafic, police, sauvegarde, Sprint, bonus, Rival, intro et manette simulée. QEMU a validé les huit mondes et Sprint pour chaque exécutable ARM.

Sur MiSTer, 60,00 i/s en standard et 59,83 en HD en conduite stabilisée sur huit fenêtres de six secondes. Sur le trajet prolongé de Cosmic Highway, 59,18 i/s contre 57,70 pour la 0.3.2. La pire fenêtre de deux secondes passe de 51,97 à 57,26. Le temps moyen passe de 15,85 à 14,88 ms. La HD ne garantit pas 60 i/s. Les mesures de course HD concernent le binaire d’essai compilé des mêmes sources, avec un ordre de liaison différent. Les cinq bonus ont atteint END_BENCH avec le paquet HD final à 59,60 i/s sur les fenêtres comprenant les transitions forcées. Journaux /tmp/ss-033-{spanlive,hd,sd,bonus-hd}.log. Le banc corrigé a libéré la console et les fichiers temporaires.

Contrôle du 26/12 à 04 h 11 UTC sur le binaire HD 0.3.3 installé, sans substitution et avec profil temporaire. Cosmic Highway, scénario tools/tests/cosmic-live.js, 2 977 images en 50,232 s soit 59,27 i/s. Sur les 25 rapports natifs, 14,82 ms en moyenne et 56,94 i/s dans la pire fenêtre de deux secondes. END_BENCH, retour MENU et nettoyage vérifiés. Journal local temporaire /tmp/ss-033-installedcosmic.log.

Les 20 empreintes des deux installations sont contrôlées deux fois. Retour à la 0.3.2 sous /media/fat/.ss-perf.btP6ya/previous/pinedra ou ../work/sunstreak-backup-0.3.2.07JnyI. Les six fichiers remplacés sont VERSION, sunstreak et data/game.js par édition. Les données sonores, les réglages et les records restent en place.

Pour une prochaine révision, partir du port réel. Éviter les scripts et essais abandonnés de /tmp/ss-033. Laisser le MiSTer disponible entre les séries et privilégier les nouveautés ludiques sur navigateur avant une nouvelle mesure du binaire HD installé.

## Essais HD du 26/12 à 03 h 38 UTC, variante cristaux

La console et le PC restent en version 0.3.2. Comparaison sur la machine, avec le même trajet de 3 000 pas après 120 de préparation. Un passage par version, en comptant les nouvelles images. La 0.3.2 installée atteint 57,70 i/s. Avec lettres et trafic optimisés, 57,80 i/s. En ajoutant le tracé par bandes des parois de cristaux, 58,66 i/s. La pire fenêtre de deux secondes passe de 51,97 à 55,14. Le temps de travail moyen passe de 15,85 à 15,38 ms. Les résultats restent à confirmer. Les journaux sont /tmp/ss-032-cosmic-ref.log, /tmp/ss-033-trlive.log, /tmp/ss-033-crystallive.log.

La phase la plus coûteuse va de 26 à 38 secondes dans ce test. Les cristaux ajoutent jusqu’à 90 000 pixels à parcourir par image, voir /tmp/ss-033-trace.log. Sur PC, les 1 200 projections comparées à la méthode HD précédente sont identiques et prennent 104 ms au lieu de 162,5 pour l’ensemble. Les 83 vues synchrones HD restent identiques. Les 1 500 groupes de trafic puis 5 400 pas de conduite donnent les mêmes empreintes que la 0.3.2. Les tests de police passent aussi avec AddressSanitizer et UBSan sans détection de fuites.

Pour poursuivre, utiliser /tmp/ss-033 et /tmp/ss-033-work. Le candidat testé combine src/main.c, src/render.c, tools/bundle.mjs, tools/test-traffic.sh et tools/tests/{font.js,fontbench.js,traffic.js,crystals.c}. Le test ARM était sunstreak-obj-hd/crystaltrial avec sunstreak-pc-hd/game.js. Le reste des paquets est ancien. Ne pas recopier les répertoires temporaires ou les essais abandonnés. Avant déploiement, vérifier de nouveau les huit mondes et les bonus. Prochaine piste, réduire le coût des sprites au passage de 42 à 48 secondes, où ils atteignent 180 000 pixels par image.

Deux processus du banc sont restés bloqués sur le retour au menu après END_BENCH. Ils ont été arrêtés et leurs fichiers supprimés, menu et nettoyage vérifiés. tools/live.sh corrigé dans le port et /tmp/ss-033. Il attend le retour automatique puis borne les écritures dans /dev/MiSTer_cmd. Le contrôle du nom du cœur, les chemins avec espaces et le blocage sur FIFO sans lecteur sont vérifiés en local. Vérifier la commande timeout sur la console lors du prochain essai.

## Essais HD du 26/12 à 03 h 26 UTC, sans déploiement

La version installée reste la 0.3.2. Trois passages sur tools/tests/cosmic-live.js avec exécutables temporaires, un passage par variante. Le ciel modifié seul atteint 56,44 i/s. Avec une variante des murs et des reflets, 56,04. Les deux sont écartés malgré les gains CPU sur PC. La variante de texte HD seule atteint 57,63 i/s sur 3 000 pas, avec 16,03 ms de travail moyen sur les fenêtres de deux secondes. La mesure longue précédente de 56,70 remonte à la 0.3.1. Il faudra comparer à la 0.3.2 dans des conditions similaires avant de conclure.

Travail en attente dans /tmp/ss-033, copie isolée de la 0.3.2. Garder uniquement src/main.c et tools/tests/font.js, fontbench.js de ce répertoire si les essais ultérieurs confirment le résultat. Le texte en HD prépare les lignes opaques de chaque lettre par passe. Les quatre contrôles de police et les 83 vues synchrones HD restent identiques. Les six libellés demandent environ 20 µs contre 120 sur ce PC. La version d'essai du MiSTer est /tmp/ss-033-work/sunstreak-obj-hd/glyphtrial. Le reste des paquets 0.3.2 est inchangé. Ne pas utiliser tools/tests/layers.c hors de la variante de ciel abandonnée. Pour la suite, tester les gains cumulés avec une amélioration supplémentaire et laisser la console partagée disponible entre les séries.

## Version 0.3.2 du 26/12/2026

Le storyboard est validé. La cassette Azure Breeze apparaît au départ de la campagne sur Azure Coast, dans le décompte existant. Une nouvelle pression sur A affiche la grille sans avancer les feux. Start met en pause. Les Sprints, bonus et départs ultérieurs gardent leur fonctionnement.

Le port prépare les poses de l’autoradio à la compilation dans tools/deck.mjs. Le jeu décompresse les séries de pixels au chargement du script. Le paysage et la voiture proviennent du moteur. La HD MiSTer renouvelle le décor immobile tous les six pas de simulation durant le travelling et anime la caméra à chaque image. Elle affiche le HUD à l’image 164. En standard il se révèle progressivement. La musique part au pas 31 après le clic et s’élargit en stéréo.

Sur MiSTer, tools/tests/intro-live.js a mesuré deux départs de campagne par version, en comptant les images de la phase ready. Standard 59,90 puis 59,96 i/s. HD initiale 46,82 puis 47,97 i/s. HD installée 57,28 puis 58,92 i/s. Après le décompte, les deux fenêtres finales de course HD sont à 59,94 et 60,05 i/s. Mesures internes sans capture HDMI, sans écoute ni validation manuelle de la manette. Les 83 vues synchrones par résolution restent identiques hors intro. Contrôles de sauvegarde, de revanche et des cinq bonus réussis. Les deux versions ARM ont aussi passé les huit mondes et Sprint sous QEMU.

Les 20 empreintes de l’installation sont contrôlées deux fois. Retour à la 0.3.1 sous `/media/fat/.ss-perf.0rofpq/previous/pinedra` et dans `../work/sunstreak-backup-0.3.1.bbC9vF`. Les fichiers remplacés sont VERSION, sunstreak, data/game.js et data/audio.dat.gz dans chaque édition. Ne pas oublier le son dans un retour arrière. Pour tester une autre édition sans l’installer, tools/live.sh accepte SS_GAME, SS_AUDIO et SS_SCENARIO. Les essais utilisent exclusivement les données temporaires de Sunbench.

Prochaine piste pour Cosmic Highway, optimiser drawBack, groundRow et wall d’après le profil PC de 90 secondes /tmp/ss-032-base.gprof effectué sur la 0.3.1. Le long parcours de cette version reste la référence. Le nouveau décompte ne s’applique pas au monde 8.

## Version 0.3.1 du 26/12/2026

Rival affiche les deux distances. Si le meilleur temps existe sans trajectoire exploitable, une égalité rétablit le fantôme. Le chargement du profil valide les champs et conserve les données inconnues.

Le cache des sprites réserve la mémoire dès la demande de calcul et libère au plus 32 tailles entre deux images. Il ne libère que les travaux terminés. Le plafond des pixels générés reste de 24 Mio en HD et de 80 Mio en standard.

Les 83 vues synchrones par résolution sont identiques à celles de la 0.3.0. Ce contrôle ne mesure pas les différences transitoires du rendu asynchrone. Contrôles PC réussis dans les deux résolutions avec les anciennes sauvegardes, huit records de Sprint, les bonus, la revanche à égalité et la manette simulée. Les deux binaires ARM passent les huit mondes et Sprint sous QEMU. Le test autonome tools/tests/cache.c couvre le bouclage des compteurs et les évictions avec AddressSanitizer et UBSan, détection des fuites désactivée sous ptrace.

Sur MiSTer, le scénario tools/tests/steady.js compte les nouvelles images sur six secondes par monde après deux secondes de mise en place. Moyennes en conduite de 60,00 i/s en standard et 59,80 en HD. En incluant les transitions forcées dans les fenêtres de deux secondes, 59,98 et 59,76 respectivement.

Sur le parcours prolongé de tools/tests/cosmic-live.js (3 000 ticks mesurés après 120 de préparation), la 0.3.0 atteint 56,88 i/s et la 0.3.1 atteint 56,70. Le minimum des fenêtres de deux secondes passe de 49,95 à 51,54 i/s. Un seul passage par version, aucun gain moyen démontré. Les 60 i/s ne sont pas constantes. La prochaine optimisation doit cibler le rendu du monde, notamment les glissières néon et le fond de Cosmic Highway. Mesurer aussi le coût du texte du tableau de bord. Le transfert SDL prend environ 3 ms par image en HD.

Sur le MiSTer, les 20 empreintes correspondent aux deux paquets. Seuls VERSION, sunstreak et data/game.js ont été remplacés par édition. Retour à la 0.3.0 via `/media/fat/.ss-perf.3uPmBr/previous/pinedra` ou la copie locale `../work/sunstreak-backup-0.3.0.HX2fXO`.

## Version 0.3.0 du 26/12/2026

Les deux versions sont installées. Les 20 empreintes SHA-256 correspondent aux paquets locaux. La mise à jour remplace uniquement VERSION, sunstreak et data/game.js pour chaque version. Aucun fichier de joueur n'a été remplacé. L'édition standard utilise 320 × 200 avec sortie 4:3. L'édition HD utilise 640 × 360 avec sortie 16:9.

Pour revenir à la version 0.2.0, les six fichiers d'origine sont sous `/media/fat/.ss-perf.HzoyZR/previous/pinedra`. Les sauvegardes locales se trouvent dans `../work/sunstreak-backup-0.2.0.Z2az8K` et `../work/sunstreak-backup-0.2.1.v7eaQr`. La 0.2.1 était une révision intermédiaire sur PC.

### Jeu

- Sur le titre, Haut depuis START ouvre la ligne BONUS. Choisir avec Gauche et Droite, puis A. Deux raids avec tir automatique, douze camions à dépasser, dix-huit portes doubles et un duel contre le fantôme du Sprint. Le champ arcade stocke les records des quatre premiers défis. Rival reprend le monde sélectionné dans Sprint et utilise son chrono. Un premier temps sans enregistrement de trajectoire reste valable.
- La sauvegarde standard et la HD partagent les mêmes fichiers. Chaque nouveau record Sprint sauvegarde sa trajectoire facultative dans un fichier adjacent de suffixe .ghost0 à .ghost7. En cas d'absence ou de corruption, le chrono reste lisible. Le jeu accepte les anciennes sauvegardes.
- Le navigateur dédié dans `../work/sunstreak-src` intègre les fichiers 10_arcade.js, 10_bonus.js, 10_challenge.js et 10_ghost.js. Conserver cette copie avec la version correspondante de tools/bundle.mjs.

### Mesures et limites

| Parcours sur le MiSTer | Moyenne | Détail |
|---|---:|---|
| 0.2.0 standard | 59,27 i/s | huit mondes, 12,27 ms de travail par image |
| 0.2.0 HD | 41,43 i/s | huit mondes, 24,49 ms |
| 0.3.0 standard | 59,96 i/s | images calculées, 9,73 ms |
| 0.3.0 HD | 59,68 i/s | images calculées, 13,35 ms, sauts entre mondes compris |
| 0.3.0 HD en conduite | 59,76 i/s | huit fenêtres de six secondes après deux secondes de mise en place |

Les versions 0.2.0 comptaient les présentations SDL. La 0.3.0 distingue les images calculées. Les séquences ont été pilotées automatiquement, avec circulation, son, effets et transitions forcées, sous le nom temporaire p_Sunbench. Ce sont des mesures internes du jeu, sans capture du signal HDMI. La HD ne garantit pas 60 i/s constantes. En conduite, les huit fenêtres ont donné 59,82 / 60,00 / 59,82 / 59,84 / 59,84 / 59,82 / 60,00 / 58,97. La pire fenêtre de deux secondes descend à 57 dans Cosmic Highway. Les essais ne couvrent pas une campagne complète, le ressenti à la manette ou la qualité du son à l'oreille.

- En HD, le second cœur prépare le ciel et les transitions sur deux tampons. Le décalage vertical suit l'horizon. La texture de l'asphalte est échantillonnée par paires de pixels. Les marquages et l'interface restent en pleine définition. Les tailles intermédiaires des sprites utilisent quatre échantillons et un cache de 24 Mio. Les reflets, phares et voiles utilisent NEON. Les deux versions gardent SDL et les couleurs RGBA.
- Le chargeur HD partage les rangées identiques entre sprites et rend les pages inutilisées à Linux. Sur le même parcours PC de 2 400 images, le pic est passé de 295,4 à 180,9 Mio. Le rendu de référence pour les comparaisons d'images utilise les tailles exactes et le ciel synchrone. Contrôler aussi le rendu rapide en jeu.
- La machine partagée a perdu SSH durant un essai intermédiaire avec seulement 18 Mio disponibles. Elle est revenue au menu sans redémarrage. Le banc d'essai contrôle maintenant la mémoire disponible avant le lancement. Le programme 0.3.0 s'arrête sur END_BENCH et limite l'essai avec une alarme de 110 secondes. La mesure HD suivante indiquait encore 157 Mio disponibles au point de contrôle.

### Vérifications

Les deux exécutables ARM passent le test des huit mondes et Sprint sous QEMU. Les deux versions PC passent le contrôle des anciennes sauvegardes, les huit Sprints, la pause, les commandes simulées, le jukebox et le retour des objets cassés. `tools/test-arcade.sh ../work` vérifie les cinq défis et la lecture croisée des records et fantômes dans les deux sens.

Utiliser `tools/live.sh HOST sd` ou `tools/live.sh HOST hd`. Pour les fenêtres de conduite, définir SS_SCENARIO=tools/tests/steady.js. Les autres scripts sont tools/tests/gates.js et tools/tests/bonus-live.js. Attendre le menu et l'absence de tout autre test. Les essais emploient une sauvegarde dans /tmp/sunlive. Les consignes et les chiffres antérieurs ci-dessous sont historiques.

Les 83 vues synchrones comparées par résolution restent à moins de 1 % d’écart avec Chromium. Maximum de 0,92 % en standard et 0,98 % en HD. Les deux versions installées ont atteint END_BENCH sur les cinq bonus. En passant directement au signal du boss de Neon Raid, la moyenne des fenêtres incluant les lancements est de 59,80 images calculées par seconde en standard et de 58,67 en HD. Le passage entre défis entraîne des pointes. Au retour de la connexion, les 20 empreintes et les deux exécutables ont été vérifiés à nouveau. Le dernier journal HD se termine par END_BENCH. Après vérification des empreintes et des fichiers de déclaration, les seuls fichiers provisoires de Sunbench ont été supprimés. Le cœur tiers actif est resté inchangé.

## Relais 0.2.0 du 26/12/2026

**Cette section remplace le bilan 0.1.0 ci-dessous.** Les versions standard et HD 0.2.0 ont été installées sur le MiSTer partagé au menu. Les 20 fichiers ont été vérifiés par SHA-256, ainsi que les permissions des exécutables et la syntaxe des lanceurs. Aucun jeu lancé sur le matériel pendant les tests d’un autre portage. Scores et réglages intacts.
- Retour arrière : la version 0.1.0 installée avant la mise à jour est conservée dans `/media/fat/.ss-install.7Hbfif/previous` et dans `../work/sunstreak-backup-0.1.0.3QeiEU/installed.tar` sur PC, avec ses anciens fichiers de menu dans l’archive. Les fantômes Sprint du navigateur sont postérieurs à ce portage.

- Standard en 320 × 200 avec sortie 4:3. HD expérimentale en 640 × 360 avec sortie 16:9 et bandes si nécessaire. Les deux utilisent les mêmes scores, réglages et records sur le MiSTer. Les tests emploient des fichiers temporaires.
- La copie navigateur `../work/sunstreak-src` intègre les fichiers de travail de NEWG au moment de la reprise, dont `10_sprint.js`. Utiliser cette copie pour reconstruire. Le SHA de base du clone ne suffit plus. Conserver les modifications locales. Ne pas utiliser les données GBA.
- Mesa Runner utilise 88 mesures en boucle à 128 BPM. Frostbite Pass donne 78, 78 et 80 secondes, et 4 s supplémentaires au départ en reprise. Sprint ouvre le premier secteur des huit mondes sans trafic. Le jukebox occupe la ligne du choix de résolution du navigateur. Les deux résolutions natives ont chacune leur exécutable.
- `tools/play-pc.sh ../work` et `tools/play-pc.sh ../work --hd` partagent `../work/sunstreak-pc/save.json`. Le jeu HD se trouve dans `../work/sunstreak-card-hd/pinedra/sunstreak-hd`. Entrée distincte `Sunstreak HD.mgl` et déclaration `sunstreak-hd.txt`. Voir README pour les commandes. `tools/live.sh` cible le paquet standard uniquement.
- Contrôles sur PC pour les deux versions : huit sprints, pause, reprise, sauvegarde 0.1.0, meilleur temps conservé, manette simulée, jukebox et réapparition des objets cassés. Les deux exécutables ARM ont également passé `tools/tests/smoke.js` sous QEMU Cortex-A9 sans fenêtre ni son. Comparaison audio du synthétiseur C sur 180 s de Mesa Runner avec le navigateur, écart à 63,7 dB sous le signal, retour de boucle inclus.
- Comparaison de 79 vues par résolution. Les deux libellés de réglage sont harmonisés côté navigateur et toutes les rotations des voitures sont disponibles immédiatement pour que le temps de préparation des sprites ne fausse pas la comparaison. Les légendes de boutons restent distinctes. Maximum de pixels nettement différents par vue : 0,92 % en standard et 0,98 % en HD sur la saisie des initiales.
- Mesure HD sur PC, environ 328 Mio au pic sur 2 400 images. À vérifier sur le matériel : mémoire disponible, vitesse, affichage 16:9, entrées et son. Vérifier MENU et absence d’autre test avant tout essai. Les chiffres de débit 0.1.0 ci-dessous ne décrivent pas la HD.

## Historique du relais 0.1.0 (26/12/2026)

**État.** Jouable de bout en bout en 320 x 200 sur PC et installé sur le MiSTer (0.1.0). L'utilisateur ne l'a pas encore essayé à la manette ; son retour décide de la suite. Dépôt privé `sukoshi1507/sunstreak-pinedra`, aucune release.

**Règles de l'utilisateur**
- Partir de la version navigateur, jamais de la GBA. Ne pas modifier `NEWG` : travailler depuis le clone `work/sunstreak-src` (`36dafa0`).
- Aucune mention d'IA (README, commits, co-auteur). Commits signés `sukoshi1507` avec l'adresse noreply GitHub.
- Pas de commit, push, release ni changement de visibilité sans sa demande. Le jeu est privé.
- MiSTer partagé : vérifier que `/tmp/CORENAME` vaut `MENU` et que personne ne teste avant de lancer quoi que ce soit.

**Où est quoi**
- `src/main.c` : hôte (QuickJS, SDL2, manette, sauvegarde, file des sons) et fonctions `nat.*` appelées par le JavaScript.
- `src/render.c` : route, décors, sprites. `src/synth.c` : son.
- `tools/bundle.mjs` : assemble `game.js` ; chaque remplacement doit correspondre exactement une fois, sinon il s'arrête.
- `tools/export.sh`, `audio.cjs`, `check.c` : fabriquent `game.dat`, `audio.dat`, `sizes.dat`. Après un changement du graphisme, supprimer `work/sunstreak-data` pour tout refaire.

**Commandes, depuis ce dossier**
```sh
./build.sh ../work ../work/sunstreak-src            # ARM, dans work/sunstreak-card
tools/build-pc.sh ../work ../work/sunstreak-src     # PC, dans work/sunstreak-pc
T=100 tools/compare.sh ../work/sunstreak-src ../work/sunstreak-pc /tmp/cmp   # 76 images face au navigateur, environ 1 min
(cd ../work/sunstreak-pc && SUNSTREAK_TEST=$OLDPWD/tools/tests/pad.js ./sunstreak)   # manette simulée ; aussi broken.js, bench.js, profile.js
./deploy.sh ../work ADRESSE ; tools/live.sh ADRESSE 36   # installe, puis mesure sur le MiSTer
```
Attendu pour `compare.sh` : 76 images de chaque côté, moins de 1 % d'écart partout. `live.sh` range un script qui servait en version provisoire ; sous cette forme il n'a pas encore été lancé.

**À faire, dans l'ordre**
1. Recueillir l'essai de l'utilisateur : manette réelle, son, « Smooth picture », saccades (mondes concernés).
2. Saccades restantes, surtout au début d'un monde. Pistes, non vérifiées : la préparation des grands sprites et `renderWorld` (environ 5 à 6 ms), qui pourrait partager le dessin entre les coeurs. Attention : le coeur 1 est déjà chargé (programme MiSTer, son, pilote).
3. Mondes 1, 3, 5 et 7 : pas remesurés en conditions réelles depuis les dernières optimisations. Le 5 était le plus lourd. Générique de fin : jamais regardé.
4. HD 640 x 360 depuis `643e245`, seulement après validation du 320 x 200 (voir plus bas).
5. Publication : seulement si l'utilisateur la demande. Modèle : `release.sh` et `.ini` de `gunroar-pinedra`. Un dépôt privé ne marche pas avec update_all.

**Pièges déjà rencontrés**
- Tout fil créé par le jeu hérite du coeur 0, celui du jeu : le placer explicitement sur le coeur 1.
- Une boucle de pixels en JavaScript coûte des millisecondes sur le MiSTer : la passer en C.
- Comparer aussi le temps de calcul et le temps réel (`SUNSTREAK_STATS=1`) : un écart signale une interruption, pas un calcul lent.
- L'état `gone` des objets existe des deux côtés (JavaScript et C) : toujours passer par `nat.setGone`.
- Avec les tailles préparées en arrière-plan, les images varient un peu : `nat.exactSizes(1)` les rend exactes pour les comparaisons.

Les sections suivantes sont le journal, de la plus ancienne à la plus récente ; en cas d'écart, ce relais prime.

Prototype, pas encore jouable. Dépôt d'origine : `~/Documents/5Customs/sunstreak` (public, appelé NEWG dans ces notes, ne pas modifier d'ici, base `36dafa0`).
Une autre session y prépare un mode HD 640x360.

- **Principe :** les règles et les écrans restent en JavaScript, exécutés par QuickJS (MIT) ; le dessin passe en C.
- `tools/export.js` : à lancer avec `node NEWG/tools/page.mjs @tools/export.js <dossier>/` ; donne `game.dat` (textures,
  palettes, décors, sprites, circuit) et `ref.dat` (40 vues de référence).
- `src/render.c` : ciel, sol, murs, tunnels, objets du décor. `K` = échelle, `H` = hauteur (`-DK=2 -DH=360` pour la HD).
- `tools/check.c` : compare aux 40 vues et mesure. Au plus 0,17 % de pixels nettement différents.

| MiSTer, un coeur, 800 MHz, décor seul | Moyenne | Pire vue |
|---|---|---|
| Règles du jeu (QuickJS) | 1 ms | |
| 320x200 | 7,7 ms | 13,4 ms |
| 640x360 | 23,6 ms | 36,8 ms |

## À faire
- [ ] Tailles de sprites préparées à l'avance : faites pendant la course, elles ajoutent 6 à 10 ms par image.
- [ ] Dessin sur deux coeurs.
- [ ] Kaiju, éruptions, voiture, trafic, particules, HUD et menus.
- [ ] Relier QuickJS au dessin ; SDL2 : image, manette, sauvegarde.
- [ ] Musiques et voix rendues à l'avance avec `gba/tools/audio.sh` comme modèle.
- [ ] Mesure en jeu, puis mode HD.

## État au 26/12/2026, 01 h 50 : jouable sur PC, pas encore lancé sur le MiSTer

- `tools/bundle.mjs` assemble le JavaScript du jeu (inchangé, base `36dafa0`) et remplace les boucles de pixels et le son par des appels C ; chaque remplacement doit correspondre exactement une fois.
- `src/main.c` : QuickJS, manette, clavier, sauvegarde (`sunstreak.json`, écrite puis renommée), boucle à 60 pas par seconde. `src/synth.c` : le synthétiseur FM en direct (musique, effets, voix, moteur).
- `build.sh WORKDIR GAME` fait `work/sunstreak-card` (4,3 Mo). Export du graphisme en parts parallèles : 14 s.
- Vérifié sur PC : 76 images de la même partie comparées au navigateur (0 à 0,4 % de pixels nettement différents en course ; environ 1 % sur les écrans dont le texte change) ; dix morceaux à 93 dB et plus sous le son d'origine ; manette simulée, sauvegardes abîmées refusées.
- Corrigé ici, présent aussi dans la version navigateur : Start tenu plus d'une image mettait en pause puis reprenait aussitôt.
- Le filtre CRT devient SMOOTH PICTURE (lissage simple).
- À faire : mesurer sur le MiSTer (`SUNSTREAK_STATS=1`), dessin sur deux cœurs si besoin, puis HD 640 x 360.

## Sur le MiSTer, le 26/12/2026 (installé, 0.1.0, rien de publié)

- Premier essai : 20 à 27 ms par image. Causes : ombres au sol, météo et compteur restés en JavaScript ; tailles de sprites calculées pendant l'image ; fil de préparation sur le coeur du jeu.
- Maintenant : ombres et météo en C, tailles jusqu'à 40 px précalculées (`sizes.dat.gz`), les plus grandes préparées sur le coeur 1 en basse priorité (en attendant, le sprite est lu directement dans l'original). Sons demandés par une file sans verrou. Pas de ramasse-miettes pendant le jeu.
- Mesure réelle à 800 MHz (affichage, son, pilote automatique d'environ 2 ms compris), mondes 2, 4, 6 et 8 : 57,5 à 60 images/s, 10 à 14 ms par image ; quelques images en retard, surtout au changement de monde.
- Outils : `SUNSTREAK_STATS=1` (vitesse et détail des images en retard), `SUNSTREAK_INIT=script.js` (pilote le jeu dans sa fenêtre), `SUNSTREAK_TEST=script.js` (sans fenêtre).
- Bug du portage corrigé : les objets cassés ne revenaient pas à la partie suivante.

## HD : à partir de `643e245` (mode HD commité dans NEWG)

- Garder `36dafa0` comme référence 320 x 200. Lire `NOTES.md` à la racine de NEWG (état, pièges, idées non décidées). `tools/tests/run.sh` compare 331 images 320 x 200 puis mesure la HD.
- Échelle K = 1,8 : `render.c` ne connaît que des K entiers.

## Bug du jeu d'origine, à signaler ou corriger dans NEWG

- Manette : Start met en pause, puis relance la partie s'il reste appuyé plus d'une image (`gamepad()` dans `14_main.js` : `ok` et `pause` dépendent de `G.state`, qui change pendant l'appui). Correctif : voir `tools/bundle.mjs`.
