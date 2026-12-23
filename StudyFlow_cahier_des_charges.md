# StudyFlow AI — Cahier des charges pour reconstruire l'application (à donner à Claude Code)

> Colle ce document en entier dans Claude Code au début du projet, avec l'image de référence jointe. Il décrit CE QUE l'application doit faire et POURQUOI, pas comment la coder.

## 0. Comment travailler avec moi
- Je suis débutante en programmation. Explique simplement, en arabe si possible (je comprends aussi le français), et dis honnêtement ce qui est vérifié et ce qui ne l'est pas.
- Avant de coder : propose un plan court, puis construis par petites étapes que je peux tester une par une.
- Ne supprime jamais de fonctionnalité sans me le dire. Ne change pas un calcul sans me l'expliquer.
- Interface en **français** par défaut, **arabe (RTL)** disponible via un bouton.
- Priorité : **simple, rapide, lisible sur smartphone**, peu de défilement.
- **Application web** (page web responsive utilisable sur téléphone, éventuellement installable). Pas d'application Android pour l'instant.

## 1. Contexte et objectif
- Utilisatrice : Ib, médecin et mère, prépare le concours de **Résidanat (Algérie), session octobre 2027**. Journées variables (gardes, enfant).
- StudyFlow AI est un **outil personnel d'organisation et de suivi**. Ce n'est PAS une plateforme d'apprentissage : aucun cours, aucune banque de QCM dans l'application.
- Besoin principal :
  1. Un **plan de révision précis** : répartir les leçons sur les jours et les semaines jusqu'à l'examen.
  2. Pouvoir **replanifier quand je prends du retard**, sans jamais mélanger l'ordre des leçons.
  3. À l'ouverture, voir immédiatement **les tâches du jour** : les nouvelles leçons à étudier et les leçons à réviser.
  4. Pouvoir consulter **dans un autre onglet** le plan de la semaine et du mois, ainsi que le calendrier complet des révisions.

## 2. Règle d'or : l'ordre du plan ne change jamais
J'étudie selon un ordre fixe (celui du programme, ou par priorité, ou pack par pack). En cas de retard :
- Les leçons non faites **gardent exactement le même ordre**.
- Elles sont **décalées vers l'avant** et réparties de nouveau entre aujourd'hui et la date d'examen (moins les semaines de révision finale).
- Si le temps restant est plus court, le **nombre de leçons par jour augmente** automatiquement.
- **Jamais** de redistribution « vers les jours les moins chargés », jamais de tri aléatoire.
- Toujours **aperçu avant application** : « X leçons restantes, Y jours d'étude, ≈ Z leçons/jour, fin prévue le … ». Rien n'est modifié avant mon clic sur « Appliquer ».
- Alerte si la charge dépasse 12 leçons/jour.
- Ne jamais toucher : les leçons déjà terminées, mes tâches manuelles, mon historique.

## 3. Modèle de données
- **Programme** : id, nom (ex. « Résidanat 2027 »), objectif, date de début, date cible (examen), plan {examen, début, semaines de révision finale, jour de repos, ordre, date de génération}.
- **Pack** (bloc) → **Matière** → **Leçon**. Une leçon : id, titre, priorité P1–P4, maîtrise 0–4 (non évalué, fragile, moyen, bon, maîtrisé), statut (à faire / terminée / ignorée), date d'étude, durée estimée (optionnelle), « QCM terminés » (oui/non), nombre de QCM résolus avec historique par date.
- **Tâche** : id, semaine (lundi), jour, titre, faite/non, matière, leçon liée, objectif lié, drapeau « tâche d'étude auto » (générée par le plan) vs « manuelle ».
- **Objectif hebdomadaire** : texte, nombre de tâches visées, semaine.
- **Activité** : type (leçon, QCM externes, annales, révision, autre), date, durée en minutes (saisie manuelle), matière/leçon liées, nb de questions / bonnes réponses / score, notes.
- **Réglages** : langue, compter ou non les leçons ignorées, jours « chargés ».

## 4. Fonctionnalités

### 4.1 Gestion du programme
- Créer/modifier/supprimer programme, packs, matières, leçons ; réordonner (monter/descendre) ; déplacer une leçon vers une autre matière.
- Ajouter plusieurs leçons d'un coup ; **import par texte** (`# Pack`, `## Matière`, une leçon par ligne, `[P1]` pour la priorité) et **import CSV / Excel (.xlsx)**, avec **écran de vérification** et gestion des doublons avant tout ajout.
- Statuts : à faire / terminée / ignorée. Les ignorées ne sont jamais comptées comme terminées (option : les compter ou non dans le total).
- Chaque leçon a deux boutons : **Étude** (faite) et **QCM**. Le bouton QCM ouvre une petite fenêtre où je saisis le **nombre de QCM de cette leçon** (il varie d'une leçon à l'autre) ; ce nombre s'ajoute au « QCM au total » de l'accueil, apparaît sur le bouton (« QCM · 30 ») et reste modifiable. Une fenêtre permet aussi d'annuler le QCM.
- **Plusieurs programmes** : sélecteur (liste avec progression, renommer, supprimer avec confirmation) et « Nouveau programme » (nom, date d'examen facultative, leçons collées une par ligne). Les tâches, le temps d'étude, la série de jours et les QCM sont **propres à chaque programme** ; replanifier ou « Jour chargé » ne touche que le programme courant.
- **Ajouter une leçon manquante** (menu ⋯) : titre + « après quelle leçon ? » (recherche) ; elle s'insère juste après dans l'ordre et dans le plan, sans bouger les autres.
- **« À revoir »** : petit drapeau sur chaque leçon ; les leçons marquées sont listées en haut de l'onglet Révisions (bouton « Revu »).
- **Recommencer à zéro** (dans Sauvegarde) : garde la liste et l'ordre des leçons, efface l'avancement du programme courant, puis ouvre les paramètres du plan.
- Sauvegarde : export / import JSON.

### 4.2 Planification automatique
Paramètres : date d'examen, **date de début (boutons Aujourd'hui / Demain)**, semaines de révision finale, jour de repos, ordre (programme / priorité sur tous les packs / pack par pack en suivant le numéro du pack).
Algorithme :
1. Prendre les leçons « à faire » dans l'ordre choisi.
2. Jours d'étude = de la date de début jusqu'à la veille de la révision finale, sans le jour de repos **ni les « jours sans étude »** (gardes, voyage, maladie : périodes saisies dans le menu ⋯ ou l'onglet Plan ; chaque ajout/retrait ouvre l'aperçu de replanification).
3. Répartir uniformément et dans l'ordre : leçon i → jour numéro floor(i × nbJours / nbLeçons).
4. Aperçu (nombre de leçons, jours, leçons/jour, premier et dernier pack, fin des leçons, période de révision finale, anciennes tâches auto remplacées), puis « Appliquer ».
5. À l'application : remplacer les tâches auto non faites, garder les manuelles.

- **Début en douceur** (paramètres du plan, optionnel) : 1, 2 ou 3 leçons par jour pendant 2 semaines, 1 mois ou 2 mois à partir du début du plan ; les leçons restantes sont réparties uniformément sur les jours suivants. La date de fin des leçons et l'ordre ne changent pas. Stocké dans `plan.lk` (leçons/jour) et `plan.lte` (date de fin de la période, exclue) ; conservé lors d'une replanification (« Garder »). Inactif si le rythme normal est déjà ≤ lk.

### 4.3 Replanification en cas de retard (point clé)
- Bouton visible : « Replanifier depuis aujourd'hui (ordre conservé) ».
- Base : les leçons non faites, **dans l'ordre actuel du plan** (par jour prévu puis ordre dans le jour), puis les leçons à faire jamais planifiées en fin de liste.
- Réutilise les paramètres du plan (examen, révision finale, jour de repos), répartition uniforme comme en 4.2, début = aujourd'hui.
- Supprime TOUTES les tâches auto non faites (y compris celles en retard) avant de recréer, sans doublon.
- Aperçu obligatoire + avertissement de charge élevée.
- Un bandeau « N leçons en retard » sur l'accueil ouvre directement cet aperçu.
- L'indicateur « en retard / dans les temps / en avance » = leçons faites moins leçons attendues jusqu'à aujourd'hui.

### 4.4 Révisions espacées
- Après la première étude : 6 révisions à J+1, 3, 7, 14, 30, 60 (raccourcies si maîtrise faible ×0,6, allongées si maîtrise élevée ×1,5), avec un écart minimal (1, 2, 4, 7, 14, 28 jours) après la dernière révision réelle.
- **Aucun plafond quotidien** (CAP = Infinity, choix de l'utilisatrice) : chaque révision est prévue à sa date idéale ; rien n'est supprimé. **Une révision en retard (non faite à sa date) est reprise le prochain jour de repos du plan** (vendredi par défaut ; aucune nouvelle leçon ce jour-là) : elle n'apparaît pas dans la liste du jour des autres jours, mais l'onglet Révisions la liste dans « En retard · reprises le vendredi » avec un bouton Réviser pour la faire plus tôt, et l'accueil affiche une ligne d'information. Les périodes « jours sans étude » ne reçoivent aucune révision. Les onglets Plan et Révisions affichent les titres des révisions prévues.
- **QCM en retard** : toute leçon étudiée avant aujourd'hui dont le QCM n'est pas fait apparaît sur l'accueil dans la section « QCM à faire (leçons étudiées) » (carte « Vos tâches d'aujourd'hui », avec la date d'étude et le bouton QCM pour saisir le nombre). Le bandeau orange affiche « N leçon(s) en retard · N QCM en retard » ; s'il n'y a que des QCM en retard, il fait défiler jusqu'à la section. Les QCM saisis plus tard comptent pour le jour de la saisie.
- **Leçons marquées 🚩 « à revoir »** : 7 révisions au lieu de 6 (J+1, 2, 4, 7, 14, 30, 60 ; écarts minimaux 1, 1, 2, 3, 7, 14, 28). Enlever le drapeau (« Revu ✓ ») ramène la leçon au rythme normal à 6 révisions.
- **Répartition automatique des révisions en retard** (bouton dans l'onglet Révisions, **avec fenêtre de confirmation**) : les révisions en retard sont réparties par priorité (🚩, plus en retard, priorité P, difficulté) sur les prochains jours de repos (jusqu'à 20 au total par jour de repos sur 8 semaines), puis sur les autres jours (jusqu'à 12 par jour). Rien n'est supprimé ; la date est stockée comme déplacement manuel (`rvAt`), modifiable avec ⇄.
- **Message de motivation** quand 10 révisions ou plus sont en retard (onglets Accueil et Révisions) : ne pas se décourager ; on peut réviser seulement à partir de ses notes sur la leçon et refaire les QCM, sans retourner au cours complet.
- **Déplacer une révision à la main** : bouton ⇄ sur chaque révision (onglets Révisions et Plan) → fenêtre avec date libre (≥ aujourd'hui) et puces Demain / +2 / +3 / +7 jours ; la date est stockée sur la leçon (`rvAt`, incluse dans l'export), les tours suivants se recalculent à partir d'elle, et elle est effacée dès que la révision est faite. Bouton « Remettre à la date prévue ».
- Ce sont des suggestions calculées, jamais d'écriture automatique. Bouton « Réviser » qui enregistre une activité de révision.
- L'accueil n'affiche que **les révisions dues aujourd'hui (et en retard)**.
- L'onglet Révisions affiche le calendrier complet : en retard / aujourd'hui / 7 prochains jours, avec les dates futures prévues de chaque leçon.

### 4.5 Plan : semaine et mois (onglet séparé de l'accueil)
- Vue semaine : objectifs hebdomadaires (avec barre de progression), tâches par jour, tâches non planifiées, boutons « Demain » et « Semaine suivante » (un objectif déplacé reste visible dans sa semaine d'origine s'il n'est pas atteint).
- Vue mois : calendrier avec tâches faites/prévues et révisions ; toucher un jour ouvre sa semaine. Une liste des leçons du mois, groupées par jour, doit aussi être consultable.
- « Jour chargé » : n'affiche que les révisions du jour et permet de reporter les leçons du jour à demain (en conservant leur ordre).

### 4.6 Temps d'étude et onglet Productivité
- **Saisie manuelle** (pas de chronomètre ni Pomodoro) : gros bouton orange **« Temps d'étude »** en bas de la carte « Vos tâches d'aujourd'hui ». La fenêtre demande seulement les minutes (puces rapides 15/30/45/60/90) et le **jour** (par défaut aujourd'hui, modifiable vers le passé). Pas de choix de type. Elle liste les saisies déjà faites ce jour-là avec un × pour les supprimer ; après l'enregistrement, un bouton « Annuler » reste visible environ 8 secondes.
- **Onglet « Productivité »** (remplace « Activités ») : uniquement un **histogramme des minutes par jour** (7 / 14 / 30 jours ; vert = au-dessus de la moyenne, orange = en dessous, gris = aucune étude ; toucher une barre affiche le jour et sa durée), puis 4 cartes (moyenne par jour étudié, jours étudiés x/N, meilleur jour, jour le plus faible) et le jour de la semaine le plus productif en moyenne. Aucune information répétée de l'accueil, pas de liste d'activités.

### 4.7 Pensée du jour
- Courte citation quotidienne (versets et hadiths **uniquement à source vérifiée**, référence affichée), bouton « Une autre ». Elle reste sur l'écran d'accueil.

### 4.8 Aides au pilotage (accueil)
- **Rappel de sauvegarde** : bandeau si aucune sauvegarde après 3 jours d'usage, puis tous les 7 jours (« Sauvegarder » / « Plus tard »). Copier l'export remet le compteur à zéro. L'export inclut aussi les jours sans étude et les marques « à revoir ».
- **Projection de rythme** : « À votre rythme actuel (x leçon/jour), vous finissez les leçons le … », comparée à la date de fin prévue : ✅ avant, ⚠️ après mais avant l'examen, 🚨 après l'examen. Calculée sur les 14 derniers jours (message d'attente tant qu'il y a moins de 3 jours d'étude et 2 leçons).
- **Objectif de la semaine** (par programme) : nombre de leçons à finir du lundi au dimanche, barre de progression, bouton « Suivre le plan » dans la fenêtre de réglage.
- **Recherche dans le plan** : champ en haut de l'onglet Plan ; chaque résultat indique « Prévue le… / Terminée / Non planifiée » et ouvre la semaine correspondante.

## 5. Écran d'accueil (ce que je dois voir en 5 secondes)
L'accueil montre **uniquement ce qui concerne aujourd'hui**. Ordre vertical :
1. **En-tête** : logo, « StudyFlow AI » avec la devise, bouton « عربي/FR », menu « ⋯ » (Sauvegarde, Jours sans étude, Ajouter une leçon, Charger l'exemple). Pas de cloche.
2. **Pensée du jour** (bouton « Une autre »).
3. **Sélecteur de programme** (ouvre la liste des programmes) + « Nouveau ».
4. **Bandeau de rappel de sauvegarde** (seulement si nécessaire).
5. **Carte de situation** : « N jours avant l'examen » + date ; anneau de progression globale = **leçons étudiées / total** (« 25 / 726 leçons » sous l'anneau) ; trois petites cartes : 🔥 **jours de suite**, ⏱ **temps au total** (cumul depuis le début jusqu'à l'examen), ✅ **QCM au total** (somme des nombres saisis ; à défaut, nombre de QCM terminés).
6. **Carte de rythme** (projection) puis **carte « Objectif de la semaine »**.
7. **« Aujourd'hui »** : 4 cartes (2 × 2), **chiffres du jour uniquement** : Leçons étudiées (« sur N prévues »), QCM terminés (nombre de questions du jour), Minutes d'étude (**affichage seul, non cliquable**), Révisions faites (« sur N prévues »). Bandeau orange « N leçon(s) en retard » → aperçu de replanification.
8. **Carte « Vos tâches d'aujourd'hui »** (le compteur « N tâches › » ouvre l'onglet Plan) :
   - **Nouveaux cours** : titre, drapeau « à revoir », pastille « Nouvelle leçon / En retard », boutons Étudier et QCM.
   - **Révisions du jour** : titre, drapeau, pastille J+x, bouton Réviser.
   - Message si rien n'est prévu aujourd'hui (« Votre plan commence le … ») ou si tout est fait.
   - Bouton orange « Temps d'étude » et bouton discret « Jour chargé ».
   - Lien « Voir le plan complet ».
6. **Navigation basse (4 onglets, onglet actif en pastille bleu clair)** : **Accueil**, **Plan** (semaine / mois ; la maquette écrit « Plans »), **Révisions** (calendrier complet + « À revoir »), **Productivité** (histogramme).
La bibliothèque (arbre packs/matières/leçons) est accessible depuis le menu.
Pas de Pomodoro dans l'application.
Seul l'écran d'accueil existe sur la maquette : conçois les onglets **Plan, Révisions et Productivité**, ainsi que les fenêtres d'aperçu de replanification, dans **le même style** (mêmes cartes, couleurs, icônes, pastilles).

## 6. Design : style de l'image de référence
- **L'image jointe est la référence visuelle à reproduire** (maquette de l'écran d'accueil) : mêmes couleurs, mêmes formes, mêmes espacements, mêmes proportions. **Garde ses couleurs telles quelles.** Fond clair (blanc / blanc bleuté très pâle), cartes blanches aux coins arrondis, pastilles pastel (bleu clair, vert menthe, orange doux, lavande), anneau de progression vert menthe.
- Le **bleu foncé** de l'image (titres, boutons « Nouveau » et « Étudier », barre de navigation) est **autorisé**, mais seulement en touches : titres, boutons principaux, icône active. Il ne doit jamais couvrir de grandes surfaces : l'écran doit rester clair et lumineux. **Pas de fond sombre, pas de thème sombre.**
- Les **illustrations et décorations de l'image restent** (bannière de citation rose pâle avec toque et livres, feuilles décoratives, petit cœur, logo) : elles font partie de l'identité voulue. Garde-les légères (images optimisées, pas de ralentissement) et sans gêner la lecture.
- Palette indicative si l'image ne suffit pas : fond #F8F9FB, cartes #FFFFFF, bordures #E5E7EB, texte #1F2937, texte secondaire #6B7280, progression #10B981, retard orange doux #F59E0B, information bleu clair #60A5FA.
- Cartes arrondies, icônes cohérentes à trait fin, boutons assez grands pour le pouce, contraste suffisant pour une lecture facile.
- Responsive, optimisé smartphone (360–412 px), **peu de défilement**, texte lisible.
- Support complet de l'arabe (RTL, chevrons inversés, nombres lisibles).

## 7. Technique
- **Application web** responsive, utilisable sur téléphone et ordinateur. Pas d'application Android pour l'instant.
- Fonctionnement **hors-ligne d'abord** : données stockées localement dans le navigateur, avec export/import de sauvegarde. Sauvegarde dans un compte en option, à discuter plus tard.
- Je préfère une solution **simple à maintenir** pour une débutante. Choisis une pile technique simple et explique-moi pourquoi.
- Données privées ; aucune donnée envoyée à un tiers sans mon accord.

## 8. Critères d'acceptation (je teste avec ça)
1. Je crée un programme de 700 leçons et lance un plan auto : les leçons sont dans l'ordre choisi et réparties jusqu'à l'examen.
2. Je ne fais rien pendant 2 semaines : le bandeau affiche le bon nombre de leçons en retard.
3. « Replanifier » : l'aperçu montre le nouveau nombre de leçons/jour ; après application, **l'ordre des leçons restantes est identique** à l'ordre avant le retard et aucune leçon faite n'a bougé.
4. Mes tâches manuelles et mon historique sont intacts après replanification.
5. L'accueil montre **seulement** les nouvelles leçons du jour et les révisions du jour.
6. Le plan de la semaine et du mois est dans l'onglet Plan ; le calendrier complet des révisions est dans l'onglet Révisions.
7. Le thème est clair (fond blanc), lisible, fidèle aux couleurs de la maquette.
8. Tout fonctionne en français et en arabe (RTL), sans défilement horizontal, sans erreur.
9. Export puis import de sauvegarde restitue toutes mes données.
10. L'accueil ressemble à la maquette jointe (couleurs, illustrations, cartes) ; le bleu foncé n'est utilisé qu'en touches.
11. Je saisis 90 minutes avec le bouton « Temps d'étude » : la carte « Minutes d'étude » du jour affiche 90 min, le total et le graphique suivent ; je peux les annuler/supprimer.
12. Chaque leçon du jour a les boutons Étude, QCM (avec saisie du nombre) et drapeau « à revoir » ; « Jour chargé » est disponible.
13. Les 4 cartes « Aujourd'hui » n'affichent que les chiffres du jour ; le total des leçons est dans l'anneau, le QCM au total en haut.
14. Deux programmes : temps, série, QCM et tâches de l'un n'affectent pas l'autre ; replanifier l'un laisse l'autre intact.
15. Début du plan fixé à demain : aucune tâche aujourd'hui, message « Votre plan commence le… », pas de retard.
16. Ajouter une leçon après une leçon donnée : elle s'insère à cet endroit, l'ordre des autres ne change pas.
17. Un « jour sans étude » ajouté : aucune leçon planifiée ces jours-là après application, ordre conservé.
18. Rappel de sauvegarde, projection de rythme, objectif hebdomadaire et recherche dans le plan fonctionnent comme décrit en 4.8.

## 9. Ce que l'application NE fait pas
- Pas de cours, pas de QCM intégrés, pas de contenu médical.
- Pas de Pomodoro, pas de chronomètre automatique (le temps d'étude est saisi à la main).
- Pas de cloche / notifications pour l'instant.
- Pas de redistribution aléatoire ou « intelligente » qui change l'ordre de mes leçons.
- Pas de suppression ou modification de données sans ma confirmation.
- Pas de thème sombre par défaut.

## 10. Référence existante
Un **prototype fonctionnel** de tout ce qui précède existe (Artifact privé, version du 7/12/2026) : https://claude.ai/artifact/MRAQ1AdkJzmXAyvi8FeHi3. Ses fichiers sont dans le Project StudyFlow : `studyflow-v2/index.html` (structure + CSS) et `studyflow-v2/app.js` (toute la logique, JS sans dépendance). Les cinq illustrations (`assets/*.webp` : logo, bannière livres, 2 feuilles, fond de bannière) viennent des images fournies et ne sont pas dans le Project. Tu peux t'en servir comme référence de comportement et de design, mais tu es libre de repartir proprement. L'ancienne version v32 (`studyflow.html`) reste disponible mais n'a ni le Pomodoro voulu, ni ce design : ne reprends pas son thème sombre. Dis-moi ce que tu gardes et pourquoi.

Données : clé `sf2_state_v1` du navigateur ; l'export JSON reste compatible avec l'ancienne version (programmes → packs → matières → leçons ; journal par mois) avec en plus `pid` sur les activités, `wg` (objectif hebdo) sur le programme, `rv` (à revoir) et `qn` (nombre de QCM) sur les leçons, et `off` (jours sans étude).

## QCM en plusieurs séances (partiel)
- Données par leçon : `qh` = séances `[[date, n], …]`, `qn` = somme, `qt` = total de QCM de la leçon (facultatif), `qp` = « à continuer », `q`/`qd` = QCM terminé.
- Fenêtre QCM : questions résolues cette fois + total facultatif ; boutons « Enregistrer, à continuer » (la leçon reste dans « QCM à faire ») et « Terminé ✓ » ; si `qn ≥ qt` le QCM se termine tout seul ; chaque séance est supprimable (×) ; « Réinitialiser le QCM ».
- Chiffre « QCM terminés » du jour = questions résolues aujourd'hui (somme des séances du jour).
- La section « QCM à faire » affiche aussi les leçons `qp` avec « 20 / 40 · reste 20 ». Anciennes données (q + qn sans qh) migrées à l'ouverture.

---
## 11. Fonctionnalités ajoutées après la première version (état au 15/12/2026)
Tout ce qui suit est DÉJÀ dans le code. Ne pas le refaire ; le conserver.
**Cette section PRÉVAUT sur les passages plus anciens qui la contredisent** (§4.6 « saisie manuelle seulement, pas de Pomodoro », §5 écran d'accueil et navigation à 4 onglets, §9 « pas de Pomodoro / pas de notifications »).
- **Révisions** : 6 révisions par leçon (J+1, 3, 7, 14, 30, 60), 7 si la leçon est marquée 🚩 ; rattrapage le vendredi ; une révision manquée n'est jamais supprimée ; la maîtrise (😟 Faible=1 / 🙂 Moyenne=2 / 😎 Bonne=4, 0 = non renseignée = rythme normal) règle l'espacement. QCM possible sur une révision.
- **QCM en plusieurs séances** : on peut résoudre les questions d'une leçon en plusieurs fois (historique `qh`), avec total, séances datées, objectif hebdomadaire de questions (`p.qg`).
- **Temps lié aux leçons** : plus de « temps libre » ; le temps s'ajoute via la fiche d'étude d'une leçon (minutes, « Enregistrer, à continuer » ⏳ ou « Terminée ✓ »), via un QCM, via Pomodoro, ou via la saisie manuelle Pomodoro. Une leçon commencée affiche « ⏳ Commencée ».
- **Fiche d'une leçon** (détails, historique) et **fiche d'une journée** (modifier/déplacer/supprimer leçons, QCM, temps ; jour futur en lecture seule).
- **Pomodoro** : réglage focus/pause/longue pause, plein écran, relié à une leçon/révision/QCM, enregistrement automatique du temps (tag `#pomo`), reprise après rechargement, écran allumé, bip + vibration, **fonctionnement en arrière-plan** (audio silencieux + contrôle média + notification de fin ; non garanti selon le téléphone).
- **Pomodoro, temps supplémentaire** (réglage « Continuer après la durée », activé par défaut, `SET.ovr` dans `sf2_set`) : à la fin de la durée de concentration, un bip/notification prévient mais le chrono continue en « +mm:ss » ; « ✕ » enregistre durée + dépassement (arrondi à la minute) puis montre la carte « Session terminée ». Réglage désactivé → ancien comportement (arrêt automatique). Les pauses s'arrêtent toujours automatiquement.
- **Nouveau look rose** (accueil, plan, révisions, productivité, Pomodoro) inspiré de la maquette d'Ib ; icônes `ic-*.webp` (avec repli emoji).
- **Accueil** : jauge « jours avant l'examen », progression globale, 4 tuiles : Pomodoro, **Mes cours & QCM** (liste complète du programme : toucher une leçon → étudier / QCM / détails / supprimer avec confirmation + annuler ; filtres ; leçon au hasard), **Centre QCM**, **Tableau de progression** (calendrier d'étude, progression par pack, répartition du temps, prévision, records).
- **Réglages** (5e onglet) : langue, programme, Pomodoro (durées, son, vibration, écran allumé, arrière-plan, notification), sauvegarde, exemple, remise à zéro.
- **Retour** : bouton « ← Retour » dans chaque fenêtre (pile de fenêtres) + bouton retour du téléphone dans l'app installée.
- **Android** : PWA installable (service worker `sw.js`, hors-ligne), publiée sur GitHub Pages.
- **Décembre 2026 (suite)** : sauvegarde en fichier / partage + stockage persistant ; bonnes réponses par séance QCM (`qh` = `[date, n, c, g]`, facultatif) et « Leçons faibles » (< 60 %, ≥ 5 questions) dans le Centre QCM ; « Révision finale » (aperçu en lecture seule des dernières semaines, 🚩/faibles d'abord, ordre du programme conservé) ; version installée affichée dans Réglages ; onglet « Productivité » renommé « Progrès » et contenant le tableau de progression ; menu ⋯ réduit à la sauvegarde ; bouton « Nouveau » retiré de l'accueil (dans « Mes programmes » et Réglages) ; Pomodoro replié dans Réglages ; boutons principaux et fenêtres au style rose.
- **Icônes et couleurs** : nouvelles images `ic-rev`, `ic-set`, `ic-plan`, `ic-final`, `ic-today` (titres des onglets Révisions, Réglages, Plan, fenêtre Révision finale, carte « Vos tâches d'aujourd'hui ») ; bleu clair remplacé par du rose pâle (fond, bandeau « Nouveaux cours », pastilles). Onglet Progrès : meilleur/pire jour, jour de la semaine le plus productif et « Records » retirés à la demande d'Ib (une ligne garde la moyenne par jour étudié et le nombre de jours étudiés).
- **À venir (non fait)** : synchronisation cloud pour la PWA (Supabase : URL du projet + clé **anon public** seulement, JAMAIS la clé `service_role`).
