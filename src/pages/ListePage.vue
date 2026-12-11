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
/**
 * Variante à comparer (?variante=entetes) : une seule ligne de texte par dossier et des en-têtes
 * groupés sur deux rangées (« Dette » au-dessus de « Montant » et « Ancienneté »…).
 * Plus large : tient sur un écran de 1920 px, pas de 1280 px.
 */
const variante = computed(() => route.query.variante === 'entetes')
const COLONNES_ENTETES = [
  'Dossier', 'Titulaire du bail', 'Occupants', 'Commune', 'Code postal', 'Bailleur', 'Stade', 'Montant', 'Ancienneté',
  'Référent', 'Modifié le', 'Aperçu',
]
const GROUPES_ENTETES = [
  { libelle: 'Ménage', colonnes: ['Titulaire du bail', 'Occupants'] },
  { libelle: 'Adresse', colonnes: ['Commune', 'Code postal'] },
  { libelle: 'Dette', colonnes: ['Montant', 'Ancienneté'] },
]
const TRI: Record<string, (d: Dossier) => string | number> = {
  'Titulaire du bail': (d) => nomPrenom((titulaires(d)[0] ?? d.occupants[0]!).nom),
  Commune: (d) => adresseDe(d).commune,
  Stade: (d) => indexEtape(d) ?? -1,
  Dette: (d) => d.dette.montant,
  Montant: (d) => d.dette.montant,
  Ancienneté: (d) => ancienneteMois(d) ?? -1,
}
const colonnes = computed(() => (variante.value ? COLONNES_ENTETES : COLONNES))
const triables = computed(() => Object.keys(TRI).filter((c) => colonnes.value.includes(c)))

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
const tries = computed(() => {
  const cle = triePar.value && TRI[triePar.value]
  if (!cle) return dossiersFiltres.value
  const liste = [...dossiersFiltres.value].sort((a, b) => {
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

// Recherche : un brouillon, appliqué à la validation comme les filtres
const saisie = ref(recherche.value)
watch(recherche, (t) => (saisie.value = t))
const rechercher = () => (recherche.value = saisie.value.trim())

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
    <h1 class="fr-h3">{{ titre }}</h1>
    <!-- Barre de recherche DSFR sous le titre, appliquée à la validation (Entrée ou bouton) -->
    <div class="fr-grid-row fr-mb-3w">
      <DsfrSearchBar
        id="recherche-dossiers"
        v-model="saisie"
        class="fr-col-12 fr-col-md-8"
        label="Rechercher un dossier"
        button-text="Rechercher"
        placeholder="N° de dossier, nom d’un occupant, commune, bailleur"
        @search="rechercher"
      />
    </div>

    <!-- Tableau DSFR resserré : une ligne par dossier (deux lignes de texte, ou une dans la variante) -->
    <TableauDsfr
      v-if="visibles.length"
      class="alexi-liste-dense"
      :class="{ 'alexi-liste-dense--une-ligne': variante }"
      :titre="`Liste des dossiers : ${titre}`"
      :entetes="colonnes"
      :groupes="variante ? GROUPES_ENTETES : undefined"
      petit
      premiere-fixe
      :triables="triables"
      :trie-par="triePar"
      :trie-desc="trieDesc"
      @trier="trier"
    >
      <!-- Variante : une seule ligne de texte -->
      <template v-if="variante">
        <tr v-for="d in visibles" :key="d.ref" :aria-current="apercu.item.value === d.ref ? 'true' : undefined">
          <td class="fr-cell--fixed@md">
            <RouterLink class="fr-link fr-text--sm" :to="{ name: 'synthese', params: { num: d.ref }, query: avecProfil }" :title="d.cas ? `Cas : ${d.cas}` : undefined">
              {{ d.ref }}
            </RouterLink>
          </td>
          <td>
            <span class="alexi-tronque" :title="titulaires(d).map((t) => nomPrenom(t.nom)).join(', ')">
              {{ nomPrenom((titulaires(d)[0] ?? d.occupants[0]!).nom) }}<template v-if="titulaires(d).length > 1"> + {{ titulaires(d).length - 1 }}</template>
            </span>
          </td>
          <td class="alexi-nombre">{{ d.occupants.length }}</td>
          <td>
            <span class="alexi-tronque" :title="`${adresseDe(d).adresse}, ${adresseDe(d).codePostal} ${adresseDe(d).commune}`">{{ adresseDe(d).commune }}</span>
          </td>
          <td>{{ adresseDe(d).codePostal }}</td>
          <td>{{ d.bailleur.type === 'Bailleur social' ? 'Social' : 'Privé' }}</td>
          <td>{{ stadeDe(d) ?? '–' }}</td>
          <td class="alexi-nombre">{{ formatEuros(d.dette.montant) }}</td>
          <td class="alexi-nombre">{{ ancienneteMois(d) === null ? '–' : `${ancienneteMois(d)} mois` }}</td>
          <td>
            <span v-if="d.referents.length" class="alexi-tronque" :title="d.referents.map((r) => r.nom).join(', ')">
              {{ d.referents.map((r) => r.nom).join(', ') }}
            </span>
            <span v-else class="fr-text-mention--grey">Aucun</span>
          </td>
          <td><span :title="d.modifie">{{ dateCourte(d.modifie) }}</span></td>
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
      </template>
      <tr v-for="d in visibles" v-else :key="d.ref" :aria-current="apercu.item.value === d.ref ? 'true' : undefined">
        <td class="fr-cell--fixed@md">
          <!-- Le cas de démonstration est en infobulle (la liste des cas est sur l'accueil) -->
          <RouterLink class="fr-link fr-text--sm" :to="{ name: 'synthese', params: { num: d.ref }, query: avecProfil }" :title="d.cas ? `Cas : ${d.cas}` : undefined">
            {{ d.ref }}
          </RouterLink>
          <span class="alexi-ligne2 fr-text--xs fr-text-mention--grey">Modifié le {{ dateCourte(d.modifie) }}</span>
        </td>
        <td>
          <span class="alexi-tronque" :title="titulaires(d).map((t) => nomPrenom(t.nom)).join(', ')">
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
            <span class="alexi-tronque" :title="d.referents[0]!.nom">{{ d.referents[0]!.nom }}</span>
            <span v-if="d.referents.length > 1" class="alexi-ligne2 fr-text--xs fr-text-mention--grey">+ {{ pluriel(d.referents.length - 1, 'autre référent') }}</span>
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
