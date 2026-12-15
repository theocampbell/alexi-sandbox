# Alexi · prototype de la page dossier

Prototype autonome de la refonte de la page dossier d'Alexi (DIHAL). Il sert de référence de conception, ce n'est pas le code de production. Toutes les données sont fictives.
Le cahier des charges est dans `BRIEF.md` ; la première version HTML est dans `reference/`.

## Lancer le projet

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # vérification des types + build dans dist/
npm run preview    # sert le build
```

Pages : `/` (accueil, liste des cas à tester), `/dossiers/impayes` et `/dossiers/autres-motifs` (listes), `/dossiers/:num/synthese|informations|accompagnement|procedure`.

**Un dossier par cas** : chaque cas à tester est un vrai dossier de la liste (son libellé s'affiche sous le numéro et sur l'accueil). Exemple : `/dossiers/2025-034-0983114/synthese` (procédure avancée).

**Profil** : se change depuis le menu utilisateur (bas de la barre latérale), gardé dans l'URL : `?profil=gestionnaire|admin|lecture|social|police` (gestionnaire par défaut). `social` (travailleur social) et `police` sont des **rôles à venir**, ajoutés pour montrer ce que chacun verrait : le travailleur social ne voit que les dossiers confiés à un organisme d'accompagnement, la police que les dossiers au stade Réquisition CFP, et seulement l'onglet Procédure.

## Publication

Le workflow `.github/workflows/pages.yml` publie le prototype sur GitHub Pages à chaque push sur `main`. Il construit avec `BASE_URL=/<nom-du-dépôt>/` (la `base` de Vite) et copie `index.html` en `404.html` pour que les liens profonds fonctionnent.
Une seule fois dans GitHub : Settings › Pages › Source : **GitHub Actions**.

## Structure

Le prototype utilise la bibliothèque **DSaaSFR** (`@dsaasfr/vue`, motifs d'application SaaS au-dessus de Vue DSFR) pour la coque : barre latérale, fil d'Ariane, barre d'outils, filtres, aperçu.

```
src/
  App.vue          coque DSaaSFR : barre latérale, menu utilisateur (profil), fil d'Ariane,
                   barre d'outils de la liste, aperçu d'un dossier
  data/            dossiers fictifs : cas de démonstration (etats/*.ts), dossiers ordinaires
                   générés (ordinaires.ts), types ; DOSSIERS et trouverDossier dans index.ts
  composables/     usePrototype (dossier de l'URL, profil), useListe (recherche, filtres)
  components/      en-tête du dossier, données CAF, tableaux, filtres, aperçu
  pages/           accueil, liste, page dossier (onglets) + un composant par onglet
  router.ts        routes et libellés du fil d'Ariane (meta.title / meta.breadcrumb)
  styles/          mise en page uniquement (variables DSFR pour les couleurs)
```

## Choix faits

- **Onglets synchronisés avec le routeur.** `DsfrTabs` reste le vrai composant d'onglets (`role="tab"`, flèches du clavier). L'index de l'onglet se calcule à partir de la route, et changer d'onglet pousse la route : l'URL, l'ouverture directe d'une URL et le bouton retour fonctionnent. Seul l'onglet actif rend son contenu (`RouterView`), pour éviter les identifiants en double.
- **Pas de liens vers une section** : un lien ouvre un onglet, pas un endroit précis de l'onglet. Les ancres se battaient avec l'animation de glissement des onglets DSFR. Si les onglets sont sortis de l'écran (lien en bas de la Synthèse), la page remonte au début des onglets.
- **Onglet Accompagnement** (ajouté après le brief) : il regroupe ce qui concerne le suivi social, pour accueillir les futures fonctionnalités des travailleurs sociaux. Il contient, dans l'ordre : l'organisme d'accompagnement sociojuridique (on désigne la structure, pas une personne), puis les Commissions (déplacées depuis Informations : date, instance, statut). Informations garde « Acteurs et contacts » : commissaire de justice et autres contacts (avocat, curateur, proche…), avec « Ajouter un contact ».
- **Navigation DSaaSFR** : barre latérale (Accueil, Dossiers et procédures, Commissions, Administration) au lieu de l'en-tête DSFR horizontal. Commissions et Administration sont hors périmètre du prototype.
- **Listes de dossiers** : une page par motif dans la barre latérale (« Impayés de loyer », « Autres motifs ») au lieu d'une colonne Motif. Tableau DSFR (`fr-table--sm`, marges DSFR inchangées) qui **tient dans un écran de 1280 px sans défilement horizontal**, aperçu compris. Chaque ligne fait **toujours deux lignes de texte** (56 px, 10 dossiers visibles en 900 px) : la seconde, petite et grise, complète la première et se lit seule, ce qui permet des intitulés courts. Colonnes : Dossier (n° / « Modifié le jj/mm/aaaa »), Titulaire du bail (« NOM Prénom », « + n » s'il y a plusieurs titulaires / « n occupants »), Commune (commune / code postal ; rue en infobulle et dans l'aperçu), Bailleur (social ou privé), Stade (libellés courts : CDP, CQL… ; peut passer sur deux lignes), Dette (montant de la dernière information / « depuis n mois »), Référent (le premier en « J. NOM » pour laisser la place au titulaire, nom complet au survol et dans l'aperçu / « + n autres »), Aperçu (bouton œil). Retirés pour la largeur : Vulnérabilité (filtre Situation et aperçu), Organisme d'accompagnement (aperçu et onglet Accompagnement). Tri avec les boutons DSFR (`fr-btn--sort`, `aria-sort`) sur Titulaire, Commune, Stade et Dette (montant) ; n° de dossier fixe à gauche (`fr-cell--fixed`) sous 1280 px ; pagination `DsfrPagination` (30 par page). Textes longs coupés avec « … » (texte entier au survol). Filtres groupés DSaaSFR à droite de la barre d'outils (Étape, Situation, Référent ; chaque option indique le nombre de dossiers, désactivée s'il est nul), filtres choisis à droite sous les boutons. Recherche comme en prod : libellé « Rechercher par numéro de dossier, occupant, bailleur, adresse ou référent », aide « Saisissez au moins 2 lettres ou chiffres… », barre de recherche DSFR, mise à jour automatique dès 2 caractères, puis « n dossiers correspondent à votre recherche. Page x sur y. » ; elle porte sur **tous les occupants**, pas seulement le titulaire affiché. Bouton « Créer un dossier » (gestionnaire, administrateur ; sans effet). N° de dossier en lien DSFR (`fr-link fr-link--sm`). Aperçu du dossier avec précédent / suivant. Une variante à une ligne de texte et en-têtes groupés (« Dette » au-dessus de Montant / Ancienneté) a été essayée puis écartée : 1 400 px de large, défilement horizontal sous 1920 px. Pas de `DsfrDataTable` : il rend chaque cellule focusable (une tabulation par cellule, près de 300 sur une page), à signaler à Vue DSFR.
- **Profil dans l'URL** (`?profil=…`), changé depuis le menu utilisateur ; les liens le gardent.
- **Lecture seule** : les boutons d'action sont retirés du DOM, pas désactivés.
- **Pas de graphique** : le graphique de l'évolution de la dette a été retiré (peu d'apport pour beaucoup de place). Le détail est dans le tableau de la dette, dans Informations.
- **« soit X mois de loyer »** : calculé, pas saisi : « Dont loyer » de la dernière information sur la dette ÷ « Montant du dernier loyer connu » (CAF), arrondi au dixième. Les charges et frais annexes ne sont pas comptés comme du loyer. Sans loyer CAF connu, la ligne n'apparaît pas.
- **Dette liée à la procédure** : la dette appartient à une procédure d'impayé. Dans Informations, la section « Dette locative » indique la procédure en cours à laquelle elle se rattache. Pour une procédure close, choisie dans « Procédure affichée » de l'onglet Procédure, son tableau de dette s'affiche dans cet onglet, en lecture seule (exemple : dossier « Procédure avancée », impayé de loyer clos en 2023).
- **Dette locative** : le tableau reprend les colonnes de l'application en production (origine, date de mise à jour, montant, dont loyer / charges / frais annexes, part sur l'ensemble des dettes). Il est toujours visible dans Informations (section « Dette locative »). La carte « Dette locative » de la Synthèse n'en reprend que « Dont loyer » (dernière ligne, même libellé), quelle que soit la source ; le reste du détail est dans Informations. Les ressources du foyer (loyer mensuel, aide au logement, tiers payant) sont des lignes de la liste « Logement, ressources et acteurs », seulement avec des données CAF, avec les libellés de « Situation du foyer ». Charges mensuelles et reste à charge estimé ont été retirés : ils n'existent pas dans l'application. « Ajouter une information sur la dette » est dans Informations uniquement.
- **Référents** : il n'y a pas d'organisation référente. Un dossier a 0, 1 ou plusieurs référents, qui sont des personnes (en-tête du dossier). Le gestionnaire et l'administrateur peuvent les modifier ; en lecture seule, le bouton est retiré. L'administrateur n'a pour l'instant aucun droit en plus.
- **Tableaux** : un petit composant `TableauDsfr` avec le balisage DSFR 1.14 (`fr-table__wrapper/container/content`), pour qu'ils défilent dans leur cadre à 400 % de zoom. Pourquoi pas les composants de Vue DSFR : `DsfrTable` produit l'ancien balisage, et `DsfrDataTable` rend chaque cellule focusable (une tabulation par cellule). Comme dans l'application, seules les colonnes ont des en-têtes (`th scope="col"`) : pas de colonne d'en-têtes de ligne grisée.
- **Boutons icône** (crayon, corbeille) : `DsfrButton` avec `icon-only`. Leur nom accessible contient celui de la personne ou du local (« Modifier Mme Sonia RAMIREZ-LEROUX »).
- **Données CAF seulement avec un signalement CAF** : la section « Données CAF » (Informations) et la ligne « Données CAF » (Synthèse) n'apparaissent que si le dossier vient d'un signalement CAF. Libellés, groupes (« Données spécifiques CAF », « Situation foyer ») et ordre repris de l'application ; « - » s'affiche « Non renseigné ». Comparer les états « Dossier complet (signalement CAF) » et « Dossier complet sans signalement CAF ».
- **Libellés de l'application** : « Pas de référent », « Aucun contact n'a été renseigné. ».
- **Tableaux dans Informations** : occupants, dette, locaux, bailleur, commissaire de justice et autres contacts sont des tableaux, comme dans l'application, avec les mêmes boutons icône (crayon, corbeille) sur chaque ligne. Colonnes des locaux et du bailleur reprises de l'application. Le local principal ne se supprime pas.
- **Fiche de synthèse** : lien « Télécharger la fiche de synthèse » (simple lien DSFR avec icône de téléchargement, sans format ni poids ; document Word .docx pour l'instant) dans l'en-tête du dossier, sous « Inscrire en commission » : disponible depuis tous les onglets, pour tous les profils (lecture seule comprise). Dans le prototype, il ne télécharge rien.
- **Synthèse en lecture seule** : aucune action d'édition dans l'onglet Synthèse. Les actions vivent dans Informations et Accompagnement ; dans la Synthèse, les seuls liens sont ceux des trois cartes (un par carte), aucun en dessous.
- **Synthèse** : les 3 cartes sont les seuls blocs encadrés, avec au plus un lien chacune. La liste « Logement et acteurs » masque les lignes vides. Les sources sont mentionnées une seule fois, en bas de l'onglet, une ligne par donnée (ressources du foyer : CAF ; dette : la source de la dernière information, qui peut être la CAF, le commissaire de justice ou une saisie manuelle).
- **Informations** : les champs vides restent affichés avec « Non renseigné ».
- **Titre de page** unique par onglet (« Synthèse · Dossier … – Alexi »).
- **Stepper à 9 étapes** : le stepper DSFR s'arrête à 8 étapes, alors que la procédure en compte 9. `mise-en-page.css` ajoute les deux variables manquantes (`--steps: 9`, `--current-step: 9`), sur le modèle des règles DSFR. Écart à signaler à l'équipe DSFR.
- **Largeur** : le conteneur DSFR par défaut, soit 1 200 px de contenu, comme dans l'application actuelle.
- **CSS** : uniquement la mise en page (grilles, encadrés), avec les variables de couleur DSFR. Imports DSFR en versions `*.main.min.css`, car les fichiers legacy sont rejetés par Vite 8.

## Vérifications faites

- `npm run build` sans erreur.
- Les 5 états × 4 onglets, plus les profils administrateur et lecture seule : axe-core (WCAG 2.1 AA + bonnes pratiques) ne trouve aucune violation, il n'y a aucune erreur de console et les titres sont dans l'ordre.
- À 320 px de large (équivalent à un zoom de 400 %) : pas de défilement horizontal de la page.
- Navigation : clic et flèches sur les onglets, bouton retour, listes déroulantes du prototype, liens des cartes de la Synthèse.

## Principe de la refonte : réorganiser, pas redessiner

La refonte porte sur deux choses : **un nouvel en-tête de dossier** (titre, badges, ligne occupants · adresse, ligne référents · dates) et **la réorganisation de l'information** : onglets (Synthèse, Informations, Accompagnement, Procédure), ordre et regroupement des blocs, Synthèse qui résume. **À l'intérieur d'un bloc, le format reste celui de l'application** : mêmes tableaux, colonnes, libellés, boutons et messages vides. Un bloc qui est un tableau dans l'application reste un tableau.

**Exception : le bloc « Données CAF » est repensé** (composant `DonneesCaf.vue`) : encadré gris sans bouton (données externes en lecture seule), une ligne de métadonnées (allocataire, organisme, mise à jour), chiffres clés de la situation du foyer, puis un seul bloc « Autres indicateurs et prestations sociales » : indicateurs à « Oui » en badges (sinon « Aucun signalement CAF sur les n indicateurs. »), « Prestations perçues : RSA, AAH », et un seul accordéon fermé, en dernier, avec trois listes (Logement, Situation du ménage, Prestations sociales ; une ligne par élément, valeur à droite). « Non renseigné » est en gris. Chaque bloc (titre compris) n'apparaît que si ses données existent ; la grossesse n'apparaît que si elle est transmise. « Reste à charge » est prêt mais masqué (`SHOW_RESTE_A_CHARGE = false`, en attente de validation métier). États de test : « CAF : situation foyer seule », « CAF : foyer + indicateurs », « CAF : foyer + indicateurs + prestations », « CAF : indicateurs signalés ».

## Ordre de l'onglet Informations

Occupants · Dette locative · Données CAF · Locaux · Bailleur · Mandat de gestion · Contacts · Commissaire de justice.

**Pas de titre quand il n'y a ni donnée ni moyen d'en ajouter** : « Occupants ayant quitté le logement », « Données CAF », « Mandat de gestion » et « Commissaire de justice » disparaissent quand ils sont vides. Les blocs qui ont un bouton d'ajout (contacts, locaux…) restent visibles avec leur message vide.

## Écarts voulus avec l'application actuelle (refonte)

Ces différences avec l'application actuelle sont des choix de la refonte, pas des erreurs :

- **Commissaire de justice** : section à part en fin d'onglet, et non plus sous « Bailleur » à côté du mandat de gestion. Le tableau, lui, est celui de l'application (Rôle, Identité, Téléphone, Adresse électronique ; responsable à l'étude puis commissaire, sans action).
- **En-tête du dossier** : titre « Dossier … », badges, ligne d'occupants et d'adresse, puis une seule ligne référents · dates, au lieu des dates et du référent en haut à droite.
- **Données CAF** : pas de bouton « Mettre à jour les données de la CAF » (les données arrivent automatiquement), indicateurs secondaires dans un accordéon, « Non renseigné » à la place de « - ».

## Principe : seulement les informations qui existent

Le prototype réorganise **uniquement les informations qui existent déjà dans l'application**, pour pouvoir être remis tel quel aux développeurs. Les idées de nouvelles fonctionnalités ne sont pas dans les pages : elles sont listées ci-dessous.

## Onglet Procédure

Réorganisation de la page Procédure actuelle (10 tuiles de stades, « Vue d'ensemble » = liste des documents, une page par stade) :

- **En haut** : numéro et motif, **origine** (« Créée automatiquement par le flux CNAF / du commissaire de justice (ADEC) le … » ou « Créée par … le … » au stade Prévention).
- **Prochaines échéances** remontées des stades : audience (stade Assignation), date limite de décision sur le CFP (Réquisition), exécution prévue (Décision CFP).
- **Stades sur une ligne d'étapes verticale** : les 9 stades toujours affichés, dans l'ordre de la procédure, pour situer le dossier. Un repère par stade, relié au suivant : coche bleue (franchi), cercle plein (en cours), cercle pointillé (non franchi : par exemple Signalement CAF sans CAF), cercle vide (à venir) ; filet bleu entre les stades franchis. Les stades franchis et le stade en cours sont des **accordéons DSFR** (nom, date, « Stade en cours », le stade en cours ouvert) ; les stades non franchis et à venir sont de **simples lignes, sans bouton**, avec « Non franchi » ou « À venir ». Le statut est aussi écrit pour les lecteurs d'écran (repère décoratif). Écart au DSFR : le DSFR n'a pas d'indicateur d'étapes vertical, la ligne d'étapes est faite avec les couleurs et l'espacement DSFR. Dans chaque stade : les données de l'application (libellé au-dessus de la valeur au lieu de deux colonnes éloignées), les documents, l'ajout de document.
- **Documents** : nom d'usage en premier (« Acte de commandement de payer »), format, poids et nom de fichier reçu en second ; source et date ; « Voir », « Télécharger », « Supprimer ».
- **Commentaires** de la procédure, comme dans l'application.
- Champs repris de l'application pour Signalement CAF, CDP, Assignation, Réquisition CFP et Décision CFP. Prévention, Décision judiciaire, CQL et Exécution n'ont que des documents dans le prototype : leurs champs sont à reprendre.

**Proposition** : **aperçu des documents dans Alexi** (panneau latéral DSaaSFR en mode **push** : le panneau se range à côté de la page au lieu de la recouvrir, la procédure reste lisible et défile à gauche pendant que le PDF, même de plusieurs pages, défile dans son lecteur à droite, en pleine hauteur). Bouton « Agrandir le lecteur » (panneau large, environ la moitié de l'écran), précédent / suivant. Les PDF de `public/documents/` sont fictifs.

## Fonctionnalités à venir (retirées du prototype pour l'instant)

- **Diagnostic social et financier** dans l'onglet Accompagnement : statut (demandé, réalisé), date et organisme qui l'a réalisé (voir aussi les contributions attendues, plus bas).
- **Actions sur la procédure** (à étudier avant de les construire ; essayées dans une version précédente du prototype) :
  - **Vérification des documents** reçus par flux : conforme, ou non conforme avec un motif, et courriel prérempli au commissaire de justice ; un bloc « À traiter » qui rassemble les documents à vérifier.
  - **Seuil de durée atteint** sans organisme d'accompagnement : proposer de désigner un organisme.
  - **Contributions attendues** d'autres acteurs : DSF de l'organisme d'accompagnement (Assignation), enquête de police (Réquisition) ; un PDF aujourd'hui, une saisie dans Alexi demain.
  - **Clôture avec motif** ; réouverture si un nouvel acte arrive ; archivage automatique après X mois sans nouvel acte (X à définir).
- **Historique de la procédure** : qui a fait quoi et quand (vérifications, dépôts, courriers).
- **Modèles de courrier** : l'administrateur départemental crée les modèles, le gestionnaire génère un .docx avec les informations du dossier ; à relier aux stades (quel courrier à quel stade).
- **Dispositifs mobilisés** dans l'onglet Accompagnement : FSL, plan d'apurement, ASLL…, avec statut (demandé, accordé, en cours, refusé, terminé), date, précisions et porteur, et un bouton « Ajouter un dispositif ».
- **Avis de la commission** : une colonne dans le tableau des passages en commission.
- **Étude de commissaires de justice** : un dossier peut avoir plusieurs commissaires de justice. À terme, la Synthèse affichera l'étude (pas chaque commissaire). Pour l'instant, le prototype n'en gère qu'un, plus le responsable du dossier à l'étude.

## Hors sujet

Historique des modifications, carte Géoportail, bloc « Points d'attention », sommaire, modales d'édition.
