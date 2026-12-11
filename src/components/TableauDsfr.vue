<script setup lang="ts">
import { computed } from 'vue'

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
  /**
   * En-têtes groupés sur deux rangées : chaque groupe coiffe des colonnes consécutives
   * (th scope="colgroup" + colgroup). Les autres colonnes occupent les deux rangées.
   */
  groupes?: { libelle: string; colonnes: string[] }[]
}>()

const emit = defineEmits<{ trier: [entete: string] }>()


type Cellule = { type: 'colonne'; entete: string; index: number; rangs: number } | { type: 'groupe'; libelle: string; span: number }

/** Rangée du haut (groupes + colonnes seules) et rangée du bas (colonnes groupées) */
const disposition = computed(() => {
  const groupeDe = (e: string) => props.groupes?.find((g) => g.colonnes.includes(e))
  const haut: Cellule[] = []
  const bas: Cellule[] = []
  const colgroups: number[] = []
  props.entetes.forEach((e, index) => {
    const g = groupeDe(e)
    if (!g) {
      haut.push({ type: 'colonne', entete: e, index, rangs: props.groupes?.length ? 2 : 1 })
      colgroups.push(1)
      return
    }
    if (g.colonnes[0] === e) {
      haut.push({ type: 'groupe', libelle: g.libelle, span: g.colonnes.length })
      colgroups.push(g.colonnes.length)
    }
    bas.push({ type: 'colonne', entete: e, index, rangs: 1 })
  })
  return { haut, bas, colgroups }
})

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
            <colgroup v-for="(span, i) in groupes?.length ? disposition.colgroups : []" :key="i" :span="span" />
            <thead>
              <tr v-for="(rangee, r) in disposition.bas.length ? [disposition.haut, disposition.bas] : [disposition.haut]" :key="r">
                <template v-for="c in rangee" :key="c.type === 'groupe' ? `g-${c.libelle}` : c.entete">
                  <th v-if="c.type === 'groupe'" scope="colgroup" :colspan="c.span" class="alexi-entete-groupe">{{ c.libelle }}</th>
                  <th
                    v-else
                    scope="col"
                    :rowspan="c.rangs > 1 ? c.rangs : undefined"
                    :aria-sort="ariaSort(c.entete)"
                    :class="{ 'fr-cell--fixed@md': premiereFixe && c.index === 0 }"
                  >
                    <div v-if="triables?.includes(c.entete)" class="fr-cell--sort">
                      <span class="fr-cell__title">{{ c.entete }}</span>
                      <button
                        type="button"
                        class="fr-btn fr-btn--sm"
                        :class="triePar === c.entete ? (trieDesc ? 'fr-btn--sort-desc' : 'fr-btn--sort-asc') : 'fr-btn--sort'"
                        @click="emit('trier', c.entete)"
                      >
                        Trier par {{ c.entete }}
                      </button>
                    </div>
                    <slot v-else name="entete" :entete="c.entete">{{ c.entete }}</slot>
                  </th>
                </template>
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
