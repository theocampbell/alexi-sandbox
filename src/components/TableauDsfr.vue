<script setup lang="ts">
/**
 * Tableau au balisage DSFR 1.14 (fr-table__wrapper / container / content) :
 * il défile dans son cadre sur petit écran et à 400 % de zoom.
 * DsfrTable produit l'ancien balisage et DsfrDataTable rend chaque cellule focusable
 * (une tabulation par cellule), d'où ce petit composant.
 *
 * Options pour les listes denses : taille réduite (fr-table--sm), tri par colonne avec les boutons
 * DSFR (fr-btn--sort, aria-sort sur l'en-tête), première colonne fixe (fr-cell--fixed).
 */
const props = defineProps<{
  /** Légende du tableau (lue par les lecteurs d'écran) */
  titre: string
  /** En-têtes de colonne */
  entetes: string[]
  /** Affiche la légende à l'écran */
  legendeVisible?: boolean
  /** Laisse le texte des cellules passer à la ligne (fr-table--multiline) */
  multiligne?: boolean
  /** Lignes resserrées (fr-table--sm) */
  petit?: boolean
  /** En-têtes triables ; `triePar` / `trieDesc` décrivent le tri en cours */
  triables?: string[]
  triePar?: string
  trieDesc?: boolean
  /** Première colonne fixe quand le tableau défile (à partir du point de rupture md) */
  premiereFixe?: boolean
}>()

const emit = defineEmits<{ trier: [entete: string] }>()

const ariaSort = (e: string) => {
  if (!props.triables?.includes(e)) return undefined
  if (props.triePar !== e) return 'none'
  return props.trieDesc ? 'descending' : 'ascending'
}
</script>

<template>
  <div
    class="fr-table fr-mb-0"
    :class="{ 'fr-table--no-caption': !legendeVisible, 'fr-table--multiline': multiligne, 'fr-table--sm': petit }"
  >
    <div class="fr-table__wrapper">
      <!-- Zone qui défile : atteignable au clavier et nommée par la légende (RGAA 7.3 / WCAG 2.1.1) -->
      <div class="fr-table__container" tabindex="0" role="region" :aria-label="titre">
        <div class="fr-table__content">
          <table>
            <caption>{{ titre }}</caption>
            <thead>
              <tr>
                <th
                  v-for="(e, i) in entetes"
                  :key="e"
                  scope="col"
                  :aria-sort="ariaSort(e)"
                  :class="{ 'fr-cell--fixed@md': premiereFixe && i === 0 }"
                >
                  <div v-if="triables?.includes(e)" class="fr-cell--sort">
                    <span class="fr-cell__title">{{ e }}</span>
                    <button
                      type="button"
                      class="fr-btn fr-btn--sm"
                      :class="triePar === e ? (trieDesc ? 'fr-btn--sort-desc' : 'fr-btn--sort-asc') : 'fr-btn--sort'"
                      @click="emit('trier', e)"
                    >
                      Trier par {{ e }}
                    </button>
                  </div>
                  <slot v-else name="entete" :entete="e">{{ e }}</slot>
                </th>
              </tr>
            </thead>
            <tbody>
              <slot />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>
