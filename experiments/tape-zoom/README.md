# Zoom de la cassette HD, essai du 26 décembre 2026

Sur deux décomptes, la variante 2 du zoom HD atteint 59,35 i/s, contre 59,40 pour la première. Comparaison prolongée du premier prototype et de la 0.3.7 sur six décomptes chacun. 1 439 images en 24,178 s contre 1 437 en 24,179 s, soit 59,52 contre 59,43 i/s. La pire valeur du 95e centile sur les fenêtres de deux secondes monte de 24,0 à 26,1 ms. Le gain de deux images sur six départs est trop faible pour justifier une mise à jour. La 0.3.7 reste installée et les deux sources de production sont inchangées. MENU et nettoyage confirmés, connexion fermée.

Les deux correctifs partent de la version 0.3.7 et sont indépendants. Les appliquer séparément dans une copie de travail. Aucun ne fait partie de la production.

- `zoom.patch` réutilise les lignes de fond répétées et saute les plages transparentes de la voiture en HD. Le chemin SD reste intact.
- `deck.patch` ajoute au calcul du zoom la hauteur de route visible derrière le tableau de bord. Il nécessite de reconstruire aussi game.js.
- `frames.js` calcule les empreintes des 183 premières images. Utiliser SUNSTREAK_TEST avec le chemin absolu du scénario, un SUNSTREAK_SAVE temporaire et le rendu déterministe du PC. Les 183 empreintes sont identiques pour les deux variantes et la référence HD.
- `intro-six.js` utilise le même scénario que tools/tests/intro-live.js sur six départs. Le lancer uniquement comme SS_SCENARIO de tools/live.sh sur matériel libre avec données temporaires.
- `base.txt` et `zoom.txt` contiennent les mesures brutes de ces deux séries. Colonnes après TAPE dans l’ordre du journal, numéro du départ, images dessinées, durée en ms, images par seconde et état au feu vert. La moyenne se calcule sur la somme des images divisée par la durée totale.
