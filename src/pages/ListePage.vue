<script setup lang="ts">
/**
 * Liste des dossiers (une page par motif : impayés de loyer, autres motifs), avec le tableau de
 * données de Vue DSFR : une ligne par dossier, tri sur les colonnes chiffrées, première colonne fixe,
 * pagination. La recherche porte sur tous les occupants, pas seulement le titulaire affiché.
 */
import { computed, ref, watch, watchEffect } from 'vue'
import { useRoute } from 'vue-router'
import { usePreviewQuery, type DsaasfrSelectedFilter } from '@dsaasfr/vue'
import type { DsfrDataTableColumn } from '@gouvminint/vue-dsfr'
import { formatEuros, pluriel } from '../data'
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

const COLONNES: DsfrDataTableColumn[] = [
  { key: 'ref', label: 'N° dossier', fixed: 'md' },
  { key: 'titulaire', label: 'Titulaire du bail' },
  { key: 'occupants', label: 'Occupants' },
  { key: 'adresse', label: 'Adresse' },
  { key: 'codePostal', label: 'Code postal' },
  { key: 'commune', label: 'Commune' },
  { key: 'bailleur', label: 'Bailleur' },
  { key: 'stade', label: 'Stade' },
  { key: 'dette', label: 'Montant de la dette' },
  { key: 'anciennete', label: 'Ancienneté de la dette' },
  { key: 'referents', label: 'Référent' },
  { key: 'organisme', label: 'Organisme d’accompagnement' },
  { key: 'modifie', label: 'Modifié le' },
  { key: 'apercu', label: 'Aperçu' },
]
const TRIABLES = ['titulaire', 'occupants', 'commune', 'stade', 'dette', 'anciennete', 'modifie']

/** Une cellule : ce qu'on affiche et la valeur de tri */
type Cellule = { tri: string | number; texte: string; [cle: string]: unknown }
type Ligne = Record<string, Cellule>

const lignes = computed<Ligne[]>(() =>
  dossiersFiltres.value.map((d) => {
    const t = titulaires(d)
    const premier = t[0] ?? d.occupants[0]!
    const a = adresseDe(d)
    const mois = ancienneteMois(d)
    return {
      ref: { tri: d.ref, texte: d.ref, cas: d.cas },
      titulaire: { tri: nomPrenom(premier.nom), texte: nomPrenom(premier.nom), autres: Math.max(0, t.length - 1), vulnerable: d.vulnerable },
      occupants: { tri: d.occupants.length, texte: String(d.occupants.length) },
      adresse: { tri: a.adresse, texte: a.adresse },
      codePostal: { tri: a.codePostal, texte: a.codePostal },
      commune: { tri: a.commune, texte: a.commune },
      bailleur: { tri: d.bailleur.type, texte: d.bailleur.type === 'Bailleur social' ? 'Social' : 'Privé' },
      stade: { tri: indexEtape(d) ?? -1, texte: stadeDe(d) ?? '' },
      dette: { tri: d.dette.montant, texte: formatEuros(d.dette.montant) },
      anciennete: { tri: mois ?? -1, texte: mois === null ? '' : `${mois} mois` },
      referents: { tri: d.referents.map((r) => r.nom).join(', '), texte: d.referents.map((r) => r.nom).join(', ') },
      organisme: { tri: d.organismeAccompagnement?.nom ?? '', texte: d.organismeAccompagnement?.nom ?? '' },
      modifie: { tri: dateTri(d.modifie), texte: d.modifie },
      apercu: { tri: d.ref, texte: d.ref },
    }
  }),
)

// Tri : sur la valeur de tri de la colonne choisie
const triePar = ref<string | undefined>()
const trieDesc = ref(false)
const trier = (a: unknown, b: unknown) => {
  const cle = triePar.value
  if (!cle) return 0
  const x = (a as Ligne)[cle]!.tri
  const y = (b as Ligne)[cle]!.tri
  return typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'fr')
}

// Pagination : retour à la première page quand la liste change (recherche, filtres, page)
const page = ref(0)
const parPage = ref(20)
watch(() => [dossiersFiltres.value.length, perimetre.value], () => (page.value = 0))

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

    <DsfrDataTable
      v-if="lignes.length"
      v-model:sorted-by="triePar"
      v-model:sorted-desc="trieDesc"
      v-model:current-page="page"
      v-model:rows-per-page="parPage"
      :title="`Liste des dossiers : ${titre}`"
      no-caption
      multiline-table
      :columns="COLONNES"
      :rows="lignes"
      row-key="ref"
      :sortable-rows="TRIABLES"
      :sort-fn="trier"
      pagination
      :pagination-options="[20, 50, 100]"
    >
      <template #cell="{ colKey, cell }">
        <template v-if="colKey === 'ref'">
          <RouterLink
            class="alexi-sans-coupure"
            :to="{ name: 'synthese', params: { num: (cell as Cellule).texte }, query: avecProfil }"
          >{{ (cell as Cellule).texte }}</RouterLink>
          <!-- Cas de démonstration : pour retrouver facilement les dossiers à tester -->
          <span v-if="(cell as Cellule).cas" class="fr-text--xs fr-text-mention--grey alexi-bloc">{{ (cell as Cellule).cas }}</span>
        </template>
        <template v-else-if="colKey === 'titulaire'">
          <span class="alexi-coupe">{{ (cell as Cellule).texte }}</span>
          <span v-if="(cell as Cellule).autres" class="fr-text--xs alexi-bloc">
            + {{ pluriel((cell as Cellule).autres as number, 'titulaire') }}
          </span>
          <DsfrBadge v-if="(cell as Cellule).vulnerable" class="fr-mt-1v" label="Vulnérabilité" type="new" no-icon small />
        </template>
        <!-- Adresse coupée avec « … » en affichage ; le texte entier reste dans la page (lecteurs d'écran, recherche) -->
        <span v-else-if="colKey === 'adresse'" class="alexi-tronque" :title="(cell as Cellule).texte">{{ (cell as Cellule).texte }}</span>
        <DsfrButton
          v-else-if="colKey === 'apercu'"
          tertiary
          size="sm"
          icon="fr-icon-eye-line"
          icon-only
          :label="`Aperçu du dossier ${(cell as Cellule).texte}`"
          :aria-pressed="apercu.item.value === (cell as Cellule).texte"
          @click="apercu.open((cell as Cellule).texte)"
        />
        <span v-else-if="(cell as Cellule).texte === ''" class="fr-text-mention--grey">–</span>
        <template v-else>{{ (cell as Cellule).texte }}</template>
      </template>
    </DsfrDataTable>
    <p v-else>Aucun dossier ne correspond à la recherche et aux filtres.</p>
  </div>
</template>
