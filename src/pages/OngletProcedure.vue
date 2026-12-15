<script setup lang="ts">
/**
 * Onglet Procédure : réorganisation de la page Procédure actuelle.
 * - En haut : la procédure (numéro, motif, origine) et ses prochaines échéances.
 * - Les stades : les 9 stades dans l'ordre, sur une ligne d'étapes verticale. Les stades franchis
 *   et le stade en cours s'ouvrent (accordéons DSFR, le stade en cours ouvert) ; les stades non
 *   franchis et à venir sont de simples lignes, pour situer le dossier dans la procédure.
 *   Remplace les 10 tuiles et la « Vue d'ensemble ».
 * - Les documents : nom d'usage, source, aperçu dans le panneau latéral (proposition).
 */
import { computed, ref, watch } from 'vue'
import { usePreviewQuery } from '@dsaasfr/vue'
import { usePrototype } from '../composables/usePrototype'
import { proceduresDetaillees, type StatutEtape } from '../data/procedures'
import DetteTableau from '../components/DetteTableau.vue'
import TableauDsfr from '../components/TableauDsfr.vue'

const { dossier, profil, peutModifier } = usePrototype()
const REQUISITION_CFP = 6
const apercu = usePreviewQuery()
const base = import.meta.env.BASE_URL

// Procédure affichée (liste quand le dossier en compte plusieurs)
const detaillees = computed(() => proceduresDetaillees(dossier.value))
const options = computed(() =>
  dossier.value.procedures.map((p, i) => ({
    value: String(i),
    text: `Procédure n°${i + 1} · ${p.motif} · ${p.close ? `close le ${p.fin}` : `en cours depuis le ${p.depuis}`}`,
  })),
)
const choix = ref('0')
watch(dossier, () => (choix.value = '0'))
const procedure = computed(() => dossier.value.procedures[Number(choix.value)]!)
const detail = computed(() => detaillees.value[Number(choix.value)]!)
const cle = computed(() => `${dossier.value.ref}-${detail.value.numero}`)

// Stades : la police (rôle à venir) ne voit que la réquisition du CFP
const etapes = computed(() =>
  profil.value === 'police' ? detail.value.etapes.filter((e) => e.index === REQUISITION_CFP) : detail.value.etapes,
)
const renseignes = computed(() => etapes.value.filter((e) => e.statut === 'franchie' || e.statut === 'en-cours'))
const ouvrable = (s: StatutEtape) => s === 'franchie' || s === 'en-cours'
// Accordéon ouvert : index parmi les stades qui s'ouvrent (le stade en cours par défaut)
const ouverte = ref(0)
watch(renseignes, (f) => (ouverte.value = Math.max(0, f.findIndex((e) => e.statut === 'en-cours'))), { immediate: true })

/** Texte du statut, lu par les lecteurs d'écran à la place du repère visuel */
const STATUTS: Record<StatutEtape, string> = {
  franchie: 'Stade franchi',
  'en-cours': 'Stade en cours',
  'non-franchie': 'Stade non franchi',
  'a-venir': 'Stade à venir',
}
</script>

<template>
  <div>
    <div v-if="dossier.procedures.length > 1 && profil !== 'police'" class="fr-mb-4w alexi-choix-procedure">
      <DsfrSelect
        select-id="sel-proc"
        label="Procédure affichée"
        :model-value="choix"
        :options="options"
        @update:model-value="(v: unknown) => (choix = String(v))"
      />
    </div>

    <!-- La procédure : numéro, motif, origine, actions -->
    <div class="alexi-ligne-titre fr-mb-3w">
      <div>
        <h2 class="fr-h4 fr-mb-1v">
          Procédure n°{{ detail.numero }}
          <DsfrBadge :label="procedure.motif" type="warning" no-icon small class="fr-ml-1w alexi-badge-titre" />
          <DsfrBadge v-if="procedure.close" label="Close" type="info" no-icon small class="fr-ml-1v alexi-badge-titre" />
        </h2>
        <p class="fr-text--sm fr-text-mention--grey fr-mb-0">
          {{ detail.origine }}
          <template v-if="procedure.close"> · Close le {{ procedure.fin }}</template>
        </p>
      </div>
    </div>

    <!-- Prochaines échéances, remontées des stades -->
    <section v-if="!procedure.close && detail.echeances.length" class="alexi-carte alexi-echeances fr-mb-4w" aria-labelledby="titre-echeances">
      <h3 id="titre-echeances" class="fr-h6 fr-mb-2w">Prochaines échéances</h3>
      <dl class="alexi-dl alexi-donnees-stade fr-mb-0">
        <div v-for="[l, v] in detail.echeances" :key="l">
          <dt class="fr-text--sm fr-text-mention--grey">{{ l }}</dt>
          <dd class="fr-mb-0">{{ v }}</dd>
        </div>
      </dl>
    </section>

    <!-- Stades : les 9 stades dans l'ordre sur une ligne d'étapes verticale ; ceux qui ont eu lieu s'ouvrent -->
    <section aria-labelledby="titre-stades">
      <h3 id="titre-stades" class="fr-h5">Stades de la procédure</h3>
      <p v-if="!renseignes.length" class="fr-mb-3w">Aucun stade n’est renseigné pour cette procédure.</p>
      <DsfrAccordionsGroup v-else v-model="ouverte" class="fr-mb-2w">
        <ol class="alexi-etapes">
          <li v-for="e in etapes" :key="e.index" :class="`alexi-etape alexi-etape--${e.statut}`">
            <span class="alexi-etape__repere" aria-hidden="true">
              <span v-if="e.statut === 'franchie'" class="fr-icon-check-line fr-icon--sm" />
            </span>

            <DsfrAccordion v-if="ouvrable(e.statut)" :id="`stade-${cle}-${e.index}`" :title="e.nom" title-tag="h4">
              <template #title>
                <span class="alexi-titre-stade">
                  <span>{{ e.nom }}<span class="fr-text--regular fr-text-mention--grey"> · {{ e.date }}</span></span>
                  <DsfrBadge v-if="e.statut === 'en-cours'" label="Stade en cours" type="info" no-icon small />
                  <span v-else class="fr-sr-only">{{ STATUTS[e.statut] }}</span>
                </span>
              </template>

              <!-- Données clés du stade (libellés de l'application) -->
              <dl v-if="e.donnees.length" class="alexi-dl alexi-donnees-stade fr-mb-1w">
                <div v-for="[l, v] in e.donnees" :key="l" class="fr-mb-2w">
                  <dt class="fr-text--sm fr-text-mention--grey">{{ l }}</dt>
                  <dd>{{ v }}</dd>
                </div>
              </dl>
              <p v-if="e.alerte"><DsfrBadge :label="e.alerte" type="warning" small /></p>

              <h5 class="fr-text--md fr-text--bold fr-mb-1w">Documents</h5>
              <TableauDsfr v-if="e.documents.length" :titre="`Documents du stade ${e.nom}`" :entetes="['Document', 'Source', 'Actions']">
                <tr v-for="d in e.documents" :key="d.id">
                  <td>
                    {{ d.libelle }}
                    <span class="alexi-ligne2 fr-text--xs fr-text-mention--grey alexi-tronque" :title="d.fichier">{{ d.format }} · {{ d.taille }} · {{ d.fichier }}</span>
                  </td>
                  <td>
                    {{ d.source }}
                    <span class="alexi-ligne2 fr-text--xs fr-text-mention--grey">le {{ d.recuLe }}</span>
                  </td>
                  <td>
                    <div class="alexi-actions">
                      <DsfrButton tertiary size="sm" icon="fr-icon-eye-line" label="Voir" :aria-label="`Voir : ${d.libelle}`" @click="apercu.open(d.id)" />
                      <a
                        class="fr-btn fr-btn--tertiary fr-btn--sm fr-icon-download-line"
                        :href="base + d.apercu"
                        :download="`${d.libelle}.pdf`"
                        :title="`Télécharger : ${d.libelle}`"
                      >Télécharger : {{ d.libelle }}</a>
                      <DsfrButton v-if="peutModifier" tertiary size="sm" icon="fr-icon-delete-line" icon-only :label="`Supprimer : ${d.libelle}`" />
                    </div>
                  </td>
                </tr>
              </TableauDsfr>
              <p v-else class="fr-text--sm">Aucun document n’a été lié à ce stade de la procédure.</p>

              <div v-if="peutModifier && !procedure.close" class="alexi-actions fr-mt-3w">
                <DsfrButton secondary size="sm" icon="fr-icon-add-line" label="Ajouter un document" />
              </div>
            </DsfrAccordion>

            <!-- Stade non franchi ou à venir : une simple ligne, sans bouton -->
            <p v-else class="alexi-etape__ligne fr-mb-0">
              <span class="fr-text-mention--grey">{{ e.nom }}</span>
              <span class="fr-text--sm fr-text-mention--grey fr-mb-0">{{ e.statut === 'a-venir' ? 'À venir' : 'Non franchi' }}</span>
            </p>
          </li>
        </ol>
      </DsfrAccordionsGroup>
    </section>

    <!-- Commentaires de la procédure (contenu de l'application) -->
    <section v-if="profil !== 'police'" class="fr-mt-6w" aria-labelledby="titre-commentaires">
      <h3 id="titre-commentaires" class="fr-h5">Commentaires</h3>
      <TableauDsfr
        v-if="detail.commentaires.length"
        titre="Commentaires de la procédure"
        :entetes="['Commentaire', 'Détails'].concat(peutModifier ? ['Actions'] : [])"
      >
        <tr v-for="c in detail.commentaires" :key="c.publie">
          <td>{{ c.texte }}</td>
          <td class="fr-text--sm">Publié {{ c.publie }}<br />par {{ c.auteur }}</td>
          <td v-if="peutModifier">
            <div class="alexi-actions">
              <DsfrButton tertiary size="sm" icon="fr-icon-edit-line" icon-only label="Modifier le commentaire" />
              <DsfrButton tertiary size="sm" icon="fr-icon-delete-line" icon-only label="Supprimer le commentaire" />
            </div>
          </td>
        </tr>
      </TableauDsfr>
      <p v-else class="fr-text--sm">Aucun commentaire.</p>
      <DsfrButton v-if="peutModifier && !procedure.close" class="fr-mt-2w" secondary size="sm" icon="fr-icon-add-line" label="Ajouter un commentaire" />
    </section>

    <!-- Procédure close : sa dette, en lecture seule (celle de la procédure en cours est dans Informations) -->
    <section v-if="procedure.close && procedure.dette" class="fr-mt-6w" aria-labelledby="titre-dette-close">
      <h3 id="titre-dette-close" class="fr-h5 fr-mb-1w">Dette locative</h3>
      <DetteTableau :points="procedure.dette" :titre="`Informations sur la dette locative de la procédure close le ${procedure.fin}`" />
    </section>
  </div>
</template>
