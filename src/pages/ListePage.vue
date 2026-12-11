<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { usePreviewQuery, type DsaasfrSelectedFilter } from '@dsaasfr/vue'
import { formatEuros, pluriel } from '../data'
import {
  communeDe,
  dossiersFiltres,
  etapeDe,
  filtres,
  GROUPES,
  occupantPrincipal,
  retirerFiltre,
  toutEffacer,
} from '../composables/useListe'
import TableauDsfr from '../components/TableauDsfr.vue'

const route = useRoute()
const apercu = usePreviewQuery()

document.title = 'Dossiers et procédures – Alexi'

/** Filtres appliqués, en étiquettes retirables sous la barre d'outils */
const selection = computed<DsaasfrSelectedFilter[]>(() =>
  GROUPES.value.filter((g) => filtres[g.id].length).map((g) => ({ key: g.id, label: g.label, values: filtres[g.id] })),
)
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
    <h1 class="fr-h3">Dossiers et procédures</h1>
    <p class="fr-text--sm" role="status">{{ pluriel(dossiersFiltres.length, 'dossier') }}</p>

    <TableauDsfr
      v-if="dossiersFiltres.length"
      titre="Liste des dossiers"
      multiligne
      :entetes="['Dossier', 'Occupant principal', 'Commune', 'Étape', 'Dette locative', 'Référent', 'Modifié le', 'Aperçu']"
    >
      <tr v-for="d in dossiersFiltres" :key="d.ref" :aria-current="apercu.item.value === d.ref ? 'true' : undefined">
        <td>
          <RouterLink class="alexi-sans-coupure" :to="{ name: 'synthese', params: { num: d.ref }, query: { profil: route.query.profil } }">{{ d.ref }}</RouterLink>
          <!-- Cas de démonstration : pour retrouver facilement les dossiers à tester -->
          <span v-if="d.cas" class="fr-text--xs fr-text-mention--grey alexi-bloc">{{ d.cas }}</span>
        </td>
        <td class="alexi-coupe">
          {{ occupantPrincipal(d).nom }}
          <span v-if="d.occupants.length > 1" class="fr-text--xs alexi-bloc">+ {{ pluriel(d.occupants.length - 1, 'autre occupant', 'autres occupants') }}</span>
          <DsfrBadge v-if="d.vulnerable" class="fr-mt-1v" label="Vulnérabilité" type="new" no-icon small />
        </td>
        <td>{{ communeDe(d) }}</td>
        <td>{{ etapeDe(d) ?? 'Aucune procédure en cours' }}</td>
        <td>{{ formatEuros(d.dette.montant) }}</td>
        <td>
          <template v-if="d.referents.length">{{ d.referents.map((r) => r.nom).join(', ') }}</template>
          <span v-else class="fr-text-mention--grey">Pas de référent</span>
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
    <p v-else>Aucun dossier ne correspond à la recherche et aux filtres.</p>
  </div>
</template>
