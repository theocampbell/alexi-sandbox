<script setup lang="ts">
/**
 * Liste des dossiers (une page par motif : impayés de loyer, autres motifs) : tableau DSFR resserré,
 * une ligne par dossier sur une seule ligne de texte, tri, première colonne fixe, pagination.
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

/** Colonnes ; les triables ont une valeur de tri */
const COLONNES = [
  'N° dossier', 'Titulaire du bail', 'Vulnérabilité', 'Occupants', 'Adresse', 'Code postal', 'Commune', 'Bailleur', 'Stade',
  'Montant de la dette', 'Ancienneté de la dette', 'Référent', 'Organisme d’accompagnement', 'Modifié le', 'Aperçu',
]
const TRI: Record<string, (d: Dossier) => string | number> = {
  'Titulaire du bail': (d) => nomPrenom((titulaires(d)[0] ?? d.occupants[0]!).nom),
  Occupants: (d) => d.occupants.length,
  Commune: (d) => adresseDe(d).commune,
  Stade: (d) => indexEtape(d) ?? -1,
  'Montant de la dette': (d) => d.dette.montant,
  'Ancienneté de la dette': (d) => ancienneteMois(d) ?? -1,
  'Modifié le': (d) => dateTri(d.modifie),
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

const avecProfil = computed(() => (route.query.profil ? { profil: route.query.profil } : {}))
</script>

<template>
  <div>
    <DsaasfrSelectedFilters
      v-if="selection.length"
      class="fr-mb-2w"
      :items="selection"
      align="end"
      @remove="retirerFiltre"
      @clear="toutEffacer"
    />
    <h1 class="fr-h3">{{ titre }}</h1>
    <p class="fr-text--sm" role="status">{{ pluriel(dossiersFiltres.length, 'dossier') }}</p>

    <!-- Tableau DSFR resserré : une ligne par dossier, sur une seule ligne de texte -->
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
          <RouterLink :to="{ name: 'synthese', params: { num: d.ref }, query: avecProfil }" :title="d.cas ? `Cas : ${d.cas}` : undefined">
            {{ d.ref }}
          </RouterLink>
        </td>
        <td>
          <span class="alexi-tronque" :title="titulaires(d).map((t) => nomPrenom(t.nom)).join(', ')">
            {{ nomPrenom((titulaires(d)[0] ?? d.occupants[0]!).nom) }}<template v-if="titulaires(d).length > 1"> + {{ titulaires(d).length - 1 }}</template>
          </span>
        </td>
        <td><DsfrBadge v-if="d.vulnerable" label="Oui" type="new" no-icon small /></td>
        <td class="alexi-nombre">{{ d.occupants.length }}</td>
        <td><span class="alexi-tronque" :title="adresseDe(d).adresse">{{ adresseDe(d).adresse }}</span></td>
        <td>{{ adresseDe(d).codePostal }}</td>
        <td>{{ adresseDe(d).commune }}</td>
        <td>{{ d.bailleur.type === 'Bailleur social' ? 'Social' : 'Privé' }}</td>
        <td>{{ stadeDe(d) ?? '–' }}</td>
        <td class="alexi-nombre">{{ formatEuros(d.dette.montant) }}</td>
        <td class="alexi-nombre">{{ ancienneteMois(d) === null ? '–' : `${ancienneteMois(d)} mois` }}</td>
        <td>
          <span v-if="d.referents.length" class="alexi-tronque" :title="d.referents.map((r) => r.nom).join(', ')">
            {{ d.referents.map((r) => r.nom).join(', ') }}
          </span>
          <span v-else class="fr-text-mention--grey">–</span>
        </td>
        <td>
          <span v-if="d.organismeAccompagnement" class="alexi-tronque" :title="d.organismeAccompagnement.nom">{{ d.organismeAccompagnement.nom }}</span>
          <span v-else class="fr-text-mention--grey">–</span>
        </td>
        <td>{{ d.modifie }}</td>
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
