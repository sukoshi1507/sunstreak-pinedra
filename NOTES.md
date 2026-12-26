# SUNSTREAK sur Pinedra : notes de travail (26/12/2026)

## Relais partenaire (26/12/2026) : à lire en premier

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

Prototype, pas encore jouable. Dépôt d'origine : `~/Documents/5Customs/NEWG` (privé, ne pas modifier d'ici, base `36dafa0`).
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
