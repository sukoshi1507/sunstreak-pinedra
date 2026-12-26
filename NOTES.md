# SUNSTREAK sur Pinedra : notes de travail (26/12/2026)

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
