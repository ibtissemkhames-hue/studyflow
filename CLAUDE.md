# StudyFlow AI — notes pour Claude Code

## Qui et comment
- Ib : médecin et mère, prépare le **Résidanat (Algérie), session octobre 2027**. **Débutante en programmation** → explique simplement, **en arabe** (elle lit aussi le français), reste concise et **honnête sur ce qui est testé ou non**. Contenu et interface en **français** (arabe RTL disponible).
- Ib travaille depuis son **téléphone Android** (pas d'ordinateur) : donne des étapes simples, pas de commandes à copier-coller.
- StudyFlow AI = outil **personnel d'organisation et de suivi**, PAS une plateforme d'apprentissage (aucun cours, aucune banque de QCM dans l'app).

## Règles à ne jamais enfreindre
1. **L'ordre des leçons ne change jamais** : en cas de retard, les leçons restantes sont décalées vers l'avant, jamais mélangées ni redistribuées.
2. **Rien n'est supprimé sans confirmation** (carte de confirmation dans l'app + bouton « Annuler » si possible). Pas de `alert`/`confirm`/`prompt`.
3. **Ne retire aucune fonctionnalité** sans le dire. Ne change pas un calcul sans l'expliquer.
4. Thème **clair** (style rose pastel). Lisible sur écran 360 px, français LTR et arabe RTL.
5. Les données sont dans le `localStorage` du téléphone : **ne casse jamais le format** (`sf2_state_v1`) ; toute nouvelle donnée doit avoir une valeur par défaut et ne pas planter sur d'anciennes sauvegardes. L'import (liste blanche des champs) doit accepter les nouveaux champs.
6. Jamais de clé secrète dans le dépôt (dépôt public). Supabase : seulement URL + clé `anon public`.

## Où est le code (dépôt GitHub `ibtissemkhames-hue/studyflow`, branche `main`)
Tout est à la **racine** (dossier plat), publié par **GitHub Pages** : https://ibtissemkhames-hue.github.io/studyflow/
- `index.html` : structure + tout le CSS. `app.js` : toute la logique (JavaScript simple, une seule IIFE, sans bibliothèque).
- `sw.js` : service worker (hors-ligne). **À CHAQUE modification de `index.html`/`app.js` : augmenter `VERSION` (ex. `sf-v15` → `sf-v16`)**, sinon le téléphone garde l'ancienne version. Si on ajoute une image, l'ajouter aussi à la liste `FILES` de `sw.js`.
- `manifest.webmanifest`, `icon-192.png`, `icon-512.png` : installation Android.
- Images : `logo.webp`, `banniere-livres.webp`, `feuille-1/2.webp`, `fond-banniere.webp`, `ic-*.webp` (icônes ; `icHtml(nom, emoji)` retombe sur l'emoji si le fichier manque). `ASSET` = dossier des images, calculé depuis l'URL du logo.
- `StudyFlow_cahier_des_charges.md` : spécification complète (lis les sections 2 et 11 d'abord).

## Repères dans `app.js`
- État : `D` (`lang, programs, cur, tasks, acts, goals, off, …`) sauvegardé par `save()` ; interface `U` ; affichage `render()` (onglets `home, plan, rev, act, set`).
- Clics : un seul gestionnaire délégué sur `[data-act]` (grande suite de `else if (a === '…')`). Fenêtres : `sheet(html)` / `closeSheet()` ; pile « retour » `STK` + `NAVPUSH` (actions qui ouvrent une fenêtre depuis une fenêtre) ; `SHR = function(){…}` avant `sheet()` pour qu'une fenêtre puisse être rouverte à jour.
- Traduction : `tt('français', 'arabe')` partout (pas de texte dans une seule langue).
- Leçons : champs `id,t,p,m,s,d,q,qd,qn,qt,qh,rv,sp…`. Activités (temps) : `D.acts` `{id,pid,ty,d,m,les,subj,lb,n}` ; `n` porte aussi des tags (`#pomo`, `#rev`, `#man`).
- Fonctions clés : plan `genPlan/applyPlan/planPreview` ; révisions `buildTL/dueOf/revChain/scaleOf` ; fiches `lesSheet/studySheet/qcmSheet/daySheet` ; liste + hubs `cpSheet/cpAct/qcmHub` ; tableau de progression `statsHtml` (affiché dans l'onglet Progrès `act`) ; révision finale `finalPlan/finalSheet` (lecture seule) ; leçons faibles `qhScore/weakLessons` ; Pomodoro `pm*` (état persistant `localStorage sf2_pomo`) ; réglages `renderSet`, `SET` (`localStorage sf2_set`) ; sauvegarde/export `backupSheet`.
- Cloud : `cloudInit()` n'est actif que dans un Artifact claude.ai ; **hors Artifact (PWA) rien n'est synchronisé** (à faire avec Supabase si Ib donne URL + clé anon).

## Comment tester (honnêtement)
- Lancer un petit serveur : `python3 -m http.server` dans le dossier, ouvrir `index.html`, menu « ⋯ » → « Charger l'exemple » pour avoir des données fictives. Avec Playwright + Chrome si disponible (écrans 390×844 puis 360×640).
- Tout a été testé **sur ordinateur seulement**, jamais sur le téléphone d'Ib. Dis-le toujours. Points incertains sur téléphone : Pomodoro en arrière-plan écran verrouillé, notifications, bouton retour Android, plein écran.
- `loadSample()` remplace toutes les données : ne jamais l'appeler sur les données réelles d'Ib.

## Façon de travailler
- Petites étapes, plan court d'abord, puis une modification à la fois qu'Ib peut tester sur son téléphone. Après chaque lot : dire en arabe ce qui change, ce qui est testé, et comment mettre à jour (fusionner la proposition → attendre 1-2 minutes → fermer et rouvrir l'application 2 fois).
- Une ancienne copie de l'app existe comme Artifact claude.ai (https://claude.ai/artifact/MRAQ1AdkJzmXAyvi8FeHi3) : elle n'est plus la référence et ses données sont séparées de celles du téléphone.

## App séparée « Ma Bibliothèque » (dossier `bibliotheque/`)
- Demandée par Ib comme **application séparée** (pas un onglet de StudyFlow). Adresse : https://ibtissemkhames-hue.github.io/studyflow/bibliotheque/ — s'installe à part (son propre `manifest.webmanifest`, `sw.js`, icônes).
- Données : **IndexedDB `bib_v1`** (tables `items`, `blobs`, `thumbs`) + `localStorage bib_set` (langue). Ne touche jamais à `sf2_state_v1`. Fichiers seulement dans le téléphone, pas de synchronisation.
- `bibliotheque/sw.js` : `VERSION = 'bib-vN'`, à augmenter à chaque modification. Les deux service workers partagent la liste des caches du site : chacun ne supprime que ses propres caches (`sf-…` / `bib-…`).
- PDF affichés avec pdf.js 4.10.38 (build legacy) copié dans `bibliotheque/pdfjs/` (licence Apache 2.0).
- Étape 1 faite : PDF, images, autres fichiers (ajout, matière, recherche, filtres, visionneuse, partager/télécharger, suppression avec confirmation + « Annuler »). Prévu ensuite : notes écrites, liens, notes vocales.
