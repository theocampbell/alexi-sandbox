<script setup lang="ts">
/**
 * Liste des dossiers (une page par motif : impayés de loyer, autres motifs) : tableau DSFR resserré,
 * une ligne par dossier sur une seule ligne de texte, tri, première colonne fixe, pagination.
 * Objectif : tenir dans la largeur d'un écran de 1280 px sans défilement horizontal.
 * La recherche porte sur tous les occupants, pas seulement le titulaire affiché.
 */
import { computed, ref, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { usePreviewQuery, type DsaasfrSelectedFilter } from '@dsaasfr/vue'
import { formatEuros, pluriel, type Dossier } from '../data'
import TableauDsfr from '../components/TableauDsfr.vue'
import { usePrototype } from '../composables/usePrototype'
import {
  adresseDe,
  ancienneteMois,
  dateTri,
  dossiersFiltres,
  filtres,
  recherche,
  GROUPES,
  indexEtape,
  nomPrenom,
  perimetre,
  retirerFiltre,
  stadeDe,
  titulaires,
  toutEffacer,
  type Perimetre,
} from '../composables/useListe'

const route = useRoute()
const { peutModifier } = usePrototype()
const apercu = usePreviewQuery()

// La page fixe le périmètre de la liste (impayés / autres motifs)
watch(
  () => route.meta.perimetre as Perimetre | undefined,
  (p) => p && (perimetre.value = p),
  { immediate: true },
)
const titre = computed(() => String(route.meta.title ?? 'Dossiers'))
watchEffect(() => (document.title = `${titre.value} – Alexi`))

/** Filtres appliqués, en étiquettes retirables sous la barre d'outils */
const selection = computed<DsaasfrSelectedFilter[]>(() =>
  GROUPES.value.filter((g) => filtres[g.id].length).map((g) => ({ key: g.id, label: g.label, values: filtres[g.id] })),
)

/**
 * Colonnes. Chaque ligne fait toujours deux lignes de texte : la seconde (petite, grise) complète la
 * première et se lit seule (« Modifié le … », « 3 occupants », « depuis 18 mois »), ce qui permet
 * des intitulés courts et un tableau qui tient dans un écran de 1280 px, aperçu compris.
 * Les triables ont une valeur de tri.
 */
const COLONNES = ['Dossier', 'Titulaire du bail', 'Commune', 'Bailleur', 'Stade', 'Dette', 'Référent', 'Aperçu']
const TRI: Record<string, (d: Dossier) => string | number> = {
  'Titulaire du bail': (d) => nomPrenom((titulaires(d)[0] ?? d.occupants[0]!).nom),
  Commune: (d) => adresseDe(d).commune,
  Stade: (d) => indexEtape(d) ?? -1,
  Dette: (d) => d.dette.montant,
}

// Tri : un clic trie par ordre croissant, un deuxième par ordre décroissant, un troisième annule
const triePar = ref<string | undefined>()
const trieDesc = ref(false)
function trier(colonne: string) {
  if (triePar.value !== colonne) {
    triePar.value = colonne
    trieDesc.value = false
  } else if (!trieDesc.value) trieDesc.value = true
  else triePar.value = undefined
}
// Ordre par défaut, comme en prod : du dossier modifié le plus récemment au plus ancien
const parDefaut = computed(() => [...dossiersFiltres.value].sort((a, b) => dateTri(b.modifie).localeCompare(dateTri(a.modifie))))
const tries = computed(() => {
  const cle = triePar.value && TRI[triePar.value]
  if (!cle) return parDefaut.value
  const liste = [...parDefaut.value].sort((a, b) => {
    const x = cle(a)
    const y = cle(b)
    return typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'fr')
  })
  return trieDesc.value ? liste.reverse() : liste
})

// Pagination (DsfrPagination) : 30 dossiers par page, retour à la première page quand la liste change
const PAR_PAGE = 30
const page = ref(0)
watch(() => [dossiersFiltres.value.length, perimetre.value], () => (page.value = 0))
const pages = computed(() =>
  Array.from({ length: Math.ceil(tries.value.length / PAR_PAGE) }, (_, n) => ({ label: String(n + 1), title: `Page ${n + 1}`, href: '#' })),
)
const visibles = computed(() => tries.value.slice(page.value * PAR_PAGE, (page.value + 1) * PAR_PAGE))

// Recherche comme en prod : les résultats se mettent à jour dès 2 caractères (ou champ vidé)
const saisie = ref(recherche.value)
watch(recherche, (t) => (saisie.value = t))
watch(saisie, (t) => {
  const q = t.trim()
  if (q.length === 0 || q.length >= 2) recherche.value = q
})
const rechercher = () => (recherche.value = saisie.value.trim())
const nbPages = computed(() => Math.max(1, Math.ceil(tries.value.length / PAR_PAGE)))

/** « Julie NAVARRO » → « J. NAVARRO », « Marc-Antoine DURAND » → « M.-A. DURAND » (nom complet en infobulle) */
const initialeNom = (nom: string) => {
  const i = nom.search(/\s[A-ZÀ-Ý'’-]{2,}/)
  if (i < 0) return nom
  const initiales = nom.slice(0, i).split('-').map((p) => `${p.trim()[0]}.`).join('-')
  return `${initiales}${nom.slice(i)}`
}

/** Date courte (jj/mm/aaaa) pour gagner de la largeur ; la date longue reste en infobulle */
const dateCourte = (texte: string) => dateTri(texte).split('-').reverse().join('/')

const avecProfil = computed(() => (route.query.profil ? { profil: route.query.profil } : {}))
</script>

<template>
  <div>
    <!-- Filtres choisis, à droite sous les boutons de filtre (comme l'exemple DSaaSFR) -->
    <DsaasfrSelectedFilters
      v-if="selection.length"
      class="fr-mb-3w alexi-filtres-choisis"
      :items="selection"
      align="end"
      @remove="retirerFiltre"
      @clear="toutEffacer"
    />
    <div class="alexi-ligne-titre fr-mb-3w">
      <h1 class="fr-h3 fr-mb-0">{{ titre }}</h1>
      <!-- Action de la prod ; sans effet dans le prototype -->
      <DsfrButton v-if="peutModifier" label="Créer un dossier" size="sm" />
    </div>
    <!-- Recherche comme en prod : libellé et aide visibles, barre de recherche DSFR, mise à jour automatique -->
    <form class="fr-mb-3w" @submit.prevent="rechercher">
      <label class="fr-label" for="recherche-dossiers">
        Rechercher par numéro de dossier, occupant, bailleur, adresse ou référent
        <span class="fr-hint-text">Saisissez au moins 2 lettres ou chiffres : les résultats se mettent à jour automatiquement.</span>
      </label>
      <div class="fr-search-bar alexi-recherche fr-mt-1w" role="search">
        <input id="recherche-dossiers" v-model="saisie" class="fr-input" type="search" autocomplete="off" />
        <button class="fr-btn" type="submit" title="Rechercher">Rechercher</button>
      </div>
    </form>
    <p class="fr-text--sm fr-icon-information-line alexi-icone-texte" role="status">
      {{ dossiersFiltres.length > 1 ? `${dossiersFiltres.length} dossiers correspondent` : `${dossiersFiltres.length} dossier correspond` }} à votre recherche.
      <template v-if="dossiersFiltres.length">Page {{ page + 1 }} sur {{ nbPages }}.</template>
      <template v-if="dossiersFiltres.length > 1 && !triePar"> Triés du plus récemment modifié au plus ancien.</template>
    </p>

    <!-- Tableau DSFR resserré : une ligne par dossier, toujours sur deux lignes de texte -->
    <TableauDsfr
      v-if="visibles.length"
      class="alexi-liste-dense"
      :titre="`Liste des dossiers : ${titre}`"
      :entetes="COLONNES"
      petit
      premiere-fixe
      :triables="Object.keys(TRI)"
      :trie-par="triePar"
      :trie-desc="trieDesc"
      @trier="trier"
    >
      <tr v-for="d in visibles" :key="d.ref" :aria-current="apercu.item.value === d.ref ? 'true' : undefined">
        <td class="fr-cell--fixed@md">
          <!-- Le cas de démonstration est en infobulle (la liste des cas est sur l'accueil) -->
          <RouterLink class="fr-link fr-link--sm" :to="{ name: 'synthese', params: { num: d.ref }, query: avecProfil }" :title="d.cas ? `Cas : ${d.cas}` : undefined">
            {{ d.ref }}
          </RouterLink>
          <span class="alexi-ligne2 fr-text--xs fr-text-mention--grey">Modifié le {{ dateCourte(d.modifie) }}</span>
        </td>
        <td>
          <span class="alexi-tronque alexi-tronque--long" :title="titulaires(d).map((t) => nomPrenom(t.nom)).join(', ')">
            {{ nomPrenom((titulaires(d)[0] ?? d.occupants[0]!).nom) }}<template v-if="titulaires(d).length > 1"> + {{ titulaires(d).length - 1 }}</template>
          </span>
          <span class="alexi-ligne2 fr-text--xs fr-text-mention--grey">{{ pluriel(d.occupants.length, 'occupant') }}</span>
        </td>
        <!-- La rue n'est pas affichée (largeur) : adresse complète en infobulle et dans l'aperçu -->
        <td>
          <span class="alexi-tronque" :title="`${adresseDe(d).adresse}, ${adresseDe(d).codePostal} ${adresseDe(d).commune}`">{{ adresseDe(d).commune }}</span>
          <span class="alexi-ligne2 fr-text--xs fr-text-mention--grey">{{ adresseDe(d).codePostal }}</span>
        </td>
        <td>{{ d.bailleur.type === 'Bailleur social' ? 'Social' : 'Privé' }}</td>
        <!-- Le stade peut passer sur deux lignes : la ligne du tableau en fait déjà deux -->
        <td class="alexi-coupable">{{ stadeDe(d) ?? '–' }}</td>
        <td class="alexi-nombre">
          {{ formatEuros(d.dette.montant) }}
          <span class="alexi-ligne2 fr-text--xs fr-text-mention--grey">{{ ancienneteMois(d) === null ? 'Ancienneté inconnue' : `depuis ${ancienneteMois(d)} mois` }}</span>
        </td>
        <td>
          <template v-if="d.referents.length">
            <span class="alexi-tronque alexi-tronque--court" :title="d.referents.map((r) => r.nom).join(', ')">{{ initialeNom(d.referents[0]!.nom) }}</span>
            <span v-if="d.referents.length > 1" class="alexi-ligne2 fr-text--xs fr-text-mention--grey">+ {{ d.referents.length - 1 }} autre{{ d.referents.length > 2 ? 's' : '' }}</span>
          </template>
          <span v-else class="fr-text-mention--grey">Aucun</span>
        </td>
        <td>
          <DsfrButton
            tertiary
            size="sm"
            icon="fr-icon-eye-line"
            icon-only
            :label="`Aperçu du dossier ${d.ref}`"
            :aria-pressed="apercu.item.value === d.ref"
            @click="apercu.open(d.ref)"
          />
        </td>
      </tr>
    </TableauDsfr>
    <DsfrPagination
      v-if="pages.length > 1"
      v-model:current-page="page"
      class="fr-mt-3w"
      :pages="pages"
      aria-label="Pages de la liste des dossiers"
    />
    <p v-else>Aucun dossier ne correspond à la recherche et aux filtres.</p>
  </div>
</template>
