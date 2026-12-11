<script setup lang="ts">
/**
 * Un groupe de filtres de la liste (Étape, Situation, Référent) : bouton DSaaSFR qui ouvre un
 * panneau de cases à cocher. On coche dans un brouillon, « Afficher n dossiers » applique.
 */
import { computed, ref, watch } from 'vue'
import { filtrer, filtres, type GroupeId } from '../composables/useListe'
import { pluriel } from '../data'

const props = defineProps<{ id: GroupeId; label: string; icon: string; options: string[] }>()

const ouvert = ref(false)
const brouillon = ref<string[]>([])
// À l'ouverture, le brouillon repart des filtres appliqués
watch(ouvert, (o) => o && (brouillon.value = [...filtres[props.id]]))

const resultats = computed(() => filtrer({ groupe: props.id, valeurs: brouillon.value }).length)
/**
 * Comme dans l'exemple DSaaSFR : chaque option affiche le nombre de dossiers qu'elle donnerait
 * avec les autres filtres appliqués ; une option qui ne donnerait rien est désactivée.
 */
const options = computed(() =>
  props.options.map((o, i) => {
    const n = filtrer({ groupe: props.id, valeurs: [o] }).length
    return {
      name: `filtre-${props.id}`,
      id: `filtre-${props.id}-${i}`,
      value: o,
      label: `${o} (${n})`,
      disabled: n === 0 && !brouillon.value.includes(o),
    }
  }),
)

function appliquer() {
  filtres[props.id] = [...brouillon.value]
  ouvert.value = false
}
</script>

<template>
  <DsaasfrFilterDropdown
    v-model:open="ouvert"
    :label="label"
    :icon="icon"
    :data-filtre="id"
    :count="filtres[id].length"
    :apply-label="resultats ? `Afficher ${pluriel(resultats, 'dossier')}` : 'Aucun dossier'"
    :reset-disabled="brouillon.length === 0"
    @apply="appliquer"
    @reset="brouillon = []"
  >
    <DsfrCheckboxSet v-model="brouillon" :legend="label" small :options="options" />
  </DsaasfrFilterDropdown>
</template>
