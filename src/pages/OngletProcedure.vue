<script setup lang="ts">
/**
 * Onglet Procédure : réorganisation de la page Procédure actuelle.
 * - En haut : la procédure (origine, actions), ce qui est « À traiter » pour le profil, les échéances.
 * - Les stades : une ligne par stade franchi (accordéon), le stade en cours ouvert ; les stades non
 *   franchis et à venir en une ligne. Remplace les 10 tuiles et la « Vue d'ensemble ».
 * - Les documents : nom d'usage, source, état de vérification, aperçu dans le panneau latéral.
 * Propositions (nouvelles fonctionnalités) marquées comme telles : contributions attendues
 * (DSF, enquête de police), clôture avec motif, rôles travailleur social et police.
 */
import { computed, ref, watch } from 'vue'
import { usePreviewQuery } from '@dsaasfr/vue'
import { usePrototype } from '../composables/usePrototype'
import { proceduresDetaillees, type DocumentProcedure, type EtapeProcedure } from '../data/procedures'
import { clore, deposer, etatDe, fichierDepose, LIBELLES_ETAT, motifCloture } from '../composables/useDocuments'
import DetteTableau from '../components/DetteTableau.vue'
import TableauDsfr from '../components/TableauDsfr.vue'

const { dossier, profil, peutModifier, lien } = usePrototype()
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
const close = computed(() => procedure.value.close || !!motifCloture(cle.value))

// Stades : la police (rôle à venir) ne voit que la réquisition du CFP
const etapes = computed(() =>
  profil.value === 'police' ? detail.value.etapes.filter((e) => e.index === REQUISITION_CFP) : detail.value.etapes,
)
const franchies = computed(() => etapes.value.filter((e) => e.statut === 'franchie' || e.statut === 'en-cours'))
const nonFranchies = computed(() => etapes.value.filter((e) => e.statut === 'non-franchie'))
const aVenir = computed(() => etapes.value.filter((e) => e.statut === 'a-venir'))
const ouverte = ref(0)
watch(franchies, (f) => (ouverte.value = Math.max(0, f.findIndex((e) => e.statut === 'en-cours'))), { immediate: true })

const aVerifier = (e: EtapeProcedure) => e.documents.filter((d) => etatDe(d) === 'non-verifie').length

/** Ce que le profil a à faire sur cette procédure */
const aTraiter = computed(() => {
  if (close.value) return { documents: [], seuil: null, contributions: [] }
  const tous = detail.value.etapes
  return {
    documents: peutModifier.value ? tous.flatMap((e) => e.documents.filter((d) => etatDe(d) === 'non-verifie')) : [],
    seuil: peutModifier.value ? detail.value.seuilSansOrganisme : null,
    contributions: tous.flatMap((e) =>
      e.attendues.filter((c) => c.profil === profil.value && !c.recue).map((c) => ({ ...c, etape: e.nom })),
    ),
  }
})
const rienATraiter = computed(
  () => !aTraiter.value.documents.length && !aTraiter.value.seuil && !aTraiter.value.contributions.length,
)
const montrerATraiter = computed(() => peutModifier.value || profil.value === 'social' || profil.value === 'police')

const nomEtape = (d: DocumentProcedure) => detail.value.etapes[d.etape]?.nom ?? ''

// Clôture (proposition) : motif obligatoire
const clotureOuverte = ref(false)
const motif = ref('')
function confirmerCloture() {
  if (!motif.value.trim()) return
  clore(cle.value, motif.value.trim())
  clotureOuverte.value = false
  motif.value = ''
}

// Dépôt d'une contribution (démonstration : le fichier n'est pas envoyé)
function choisirFichier(id: string, e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (f) deposer(id, f.name)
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
          <DsfrBadge v-if="close" label="Close" type="info" no-icon small class="fr-ml-1v alexi-badge-titre" />
        </h2>
        <p class="fr-text--sm fr-text-mention--grey fr-mb-0">
          {{ detail.origine }}
          <template v-if="procedure.close"> · Close le {{ procedure.fin }}</template>
        </p>
        <p v-if="motifCloture(cle)" class="fr-text--sm fr-mb-0">Close à l’instant · Motif : {{ motifCloture(cle) }}</p>
      </div>
      <div v-if="peutModifier && !close" class="alexi-actions">
        <DsfrButton secondary size="sm" icon="fr-icon-file-text-line" label="Générer un document à partir d’un modèle" />
        <DsfrButton tertiary size="sm" icon="fr-icon-close-circle-line" label="Clore la procédure" @click="clotureOuverte = true" />
      </div>
    </div>

    <!-- À traiter et échéances : ce qui demande une action, toutes étapes confondues -->
    <div v-if="!close && (montrerATraiter || detail.echeances.length)" class="fr-grid-row fr-grid-row--gutters fr-mb-4w">
      <section v-if="montrerATraiter" class="fr-col-12 fr-col-lg-7" aria-labelledby="titre-a-traiter">
        <div class="alexi-carte">
          <h3 id="titre-a-traiter" class="fr-h6 fr-mb-2w">À traiter</h3>
          <p v-if="rienATraiter" class="fr-mb-0">Rien à traiter pour le moment.</p>
          <ul v-else class="alexi-liste-simple alexi-a-traiter">
            <li v-for="d in aTraiter.documents" :key="d.id">
              <div>
                <p class="fr-text--bold fr-mb-0">{{ d.libelle }}</p>
                <p class="fr-text--sm fr-text-mention--grey fr-mb-0">{{ nomEtape(d) }} · {{ d.source }} le {{ d.recuLe }}</p>
              </div>
              <DsfrButton size="sm" icon="fr-icon-eye-line" label="Vérifier" @click="apercu.open(d.id)" />
            </li>
            <li v-if="aTraiter.seuil">
              <div>
                <p class="fr-text--bold fr-mb-0">{{ aTraiter.seuil }}</p>
                <p class="fr-text--sm fr-text-mention--grey fr-mb-0">Aucun organisme d’accompagnement n’est désigné pour reprendre le dossier.</p>
              </div>
              <RouterLink class="fr-btn fr-btn--secondary fr-btn--sm" :to="lien('accompagnement')">Désigner un organisme</RouterLink>
            </li>
            <li v-for="c in aTraiter.contributions" :key="c.id">
              <div>
                <p class="fr-text--bold fr-mb-0">
                  {{ c.libelle }}
                  <DsfrBadge label="Proposition" type="new" no-icon small class="fr-ml-1v" />
                </p>
                <p class="fr-text--sm fr-text-mention--grey fr-mb-0">Stade {{ c.etape }} · à fournir par {{ c.acteur }}</p>
                <p v-if="fichierDepose(c.id)" class="fr-text--sm fr-mb-0">Déposé : {{ fichierDepose(c.id) }} (démonstration, non envoyé)</p>
              </div>
              <div v-if="!fichierDepose(c.id)" class="fr-upload-group alexi-depot">
                <label class="fr-label" :for="`depot-${c.id}`">
                  Déposer le document
                  <span class="fr-hint-text">Format PDF. Plus tard : saisie directe dans Alexi.</span>
                </label>
                <input :id="`depot-${c.id}`" class="fr-upload" type="file" accept=".pdf" @change="choisirFichier(c.id, $event)" />
              </div>
            </li>
          </ul>
        </div>
      </section>
      <section v-if="detail.echeances.length" class="fr-col-12 fr-col-lg-5" aria-labelledby="titre-echeances">
        <div class="alexi-carte">
          <h3 id="titre-echeances" class="fr-h6 fr-mb-2w">Prochaines échéances</h3>
          <dl class="alexi-dl alexi-dl--colonne fr-mb-0">
            <template v-for="[l, v] in detail.echeances" :key="l">
              <dt class="fr-text--sm fr-text-mention--grey">{{ l }}</dt>
              <dd class="fr-mb-2w">{{ v }}</dd>
            </template>
          </dl>
        </div>
      </section>
    </div>

    <!-- Stades : un accordéon par stade franchi, le stade en cours ouvert -->
    <section aria-labelledby="titre-stades">
      <h3 id="titre-stades" class="fr-h5">Stades de la procédure</h3>
      <p v-if="!franchies.length" class="fr-mb-3w">Aucun stade n’est renseigné pour cette procédure.</p>
      <DsfrAccordionsGroup v-else v-model="ouverte" class="fr-mb-2w">
        <DsfrAccordion v-for="e in franchies" :id="`stade-${cle}-${e.index}`" :key="e.index" :title="e.nom" title-tag="h4">
          <template #title>
            <span class="alexi-titre-stade">
              <span>{{ e.nom }}<span class="fr-text--regular fr-text-mention--grey"> · {{ e.date }}</span></span>
              <DsfrBadge v-if="e.statut === 'en-cours'" label="Stade en cours" type="info" no-icon small />
              <DsfrBadge v-if="aVerifier(e) && peutModifier" :label="`${aVerifier(e)} à vérifier`" type="warning" no-icon small />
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
          <TableauDsfr
            v-if="e.documents.length"
            :titre="`Documents du stade ${e.nom}`"
            :entetes="['Document', 'Source', 'État', 'Actions']"
          >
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
                <DsfrBadge :label="LIBELLES_ETAT[etatDe(d)].label" :type="LIBELLES_ETAT[etatDe(d)].type" no-icon small />
              </td>
              <td>
                <div class="alexi-actions">
                  <DsfrButton
                    tertiary
                    size="sm"
                    icon="fr-icon-eye-line"
                    :label="etatDe(d) === 'non-verifie' && peutModifier ? 'Vérifier' : 'Voir'"
                    :aria-label="`${etatDe(d) === 'non-verifie' && peutModifier ? 'Vérifier' : 'Voir'} : ${d.libelle}`"
                    @click="apercu.open(d.id)"
                  />
                  <a
                    class="fr-btn fr-btn--tertiary fr-btn--sm fr-icon-download-line"
                    :href="base + d.apercu"
                    :download="`${d.libelle}.pdf`"
                    :title="`Télécharger : ${d.libelle}`"
                  >Télécharger : {{ d.libelle }}</a>
                  <DsfrButton
                    v-if="peutModifier"
                    tertiary
                    size="sm"
                    icon="fr-icon-delete-line"
                    icon-only
                    :label="`Supprimer : ${d.libelle}`"
                  />
                </div>
              </td>
            </tr>
          </TableauDsfr>
          <p v-else class="fr-text--sm">Aucun document n’a été lié à ce stade de la procédure.</p>

          <!-- Contributions attendues d'autres acteurs (proposition) -->
          <template v-if="e.attendues.length">
            <h5 class="fr-text--md fr-text--bold fr-mt-3w fr-mb-1w">
              Contributions attendues <DsfrBadge label="Proposition" type="new" no-icon small class="fr-ml-1v" />
            </h5>
            <ul class="alexi-liste-simple">
              <li v-for="c in e.attendues" :key="c.id" class="alexi-contribution">
                <span>
                  {{ c.libelle }}
                  <span class="fr-text--sm fr-text-mention--grey"> · à fournir par {{ c.acteur }}</span>
                </span>
                <DsfrBadge v-if="c.recue" :label="`Reçu le ${c.recue.recuLe.split(' à ')[0]}`" type="success" no-icon small />
                <DsfrBadge v-else-if="fichierDepose(c.id)" label="Déposé (démonstration)" type="success" no-icon small />
                <DsfrBadge v-else label="Non reçu" type="info" no-icon small />
                <DsfrButton v-if="c.recue" tertiary size="sm" icon="fr-icon-eye-line" label="Voir" :aria-label="`Voir : ${c.libelle}`" @click="apercu.open(c.recue.id)" />
              </li>
            </ul>
          </template>

          <div v-if="peutModifier && !close" class="alexi-actions fr-mt-3w">
            <DsfrButton secondary size="sm" icon="fr-icon-add-line" label="Ajouter un document" />
          </div>
        </DsfrAccordion>
      </DsfrAccordionsGroup>
      <p v-if="nonFranchies.length && profil !== 'police'" class="fr-text--sm fr-text-mention--grey fr-mb-1w">
        Stades non franchis : {{ nonFranchies.map((e) => e.nom).join(', ') }}.
      </p>
      <p v-if="aVenir.length && profil !== 'police'" class="fr-text--sm fr-text-mention--grey">
        Stades à venir : {{ aVenir.map((e) => e.nom).join(', ') }}.
      </p>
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
      <DsfrButton v-if="peutModifier && !close" class="fr-mt-2w" secondary size="sm" icon="fr-icon-add-line" label="Ajouter un commentaire" />
    </section>

    <!-- Procédure close : sa dette, en lecture seule (celle de la procédure en cours est dans Informations) -->
    <section v-if="procedure.close && procedure.dette" class="fr-mt-6w" aria-labelledby="titre-dette-close">
      <h3 id="titre-dette-close" class="fr-h5 fr-mb-1w">Dette locative</h3>
      <DetteTableau :points="procedure.dette" :titre="`Informations sur la dette locative de la procédure close le ${procedure.fin}`" />
    </section>

    <!-- Clôture avec motif (proposition) -->
    <DsfrModal
      v-if="clotureOuverte"
      :opened="clotureOuverte"
      :title="`Clore la procédure n°${detail.numero}`"
      :actions="[
        { label: 'Clore la procédure', onClick: confirmerCloture, disabled: !motif.trim() },
        { label: 'Annuler', secondary: true, onClick: () => (clotureOuverte = false) },
      ]"
      @close="clotureOuverte = false"
    >
      <p>
        La procédure ne sera plus suivie. Elle sera rouverte si un nouvel acte est reçu.
        <DsfrBadge label="Proposition" type="new" no-icon small class="fr-ml-1v" />
      </p>
      <DsfrInput v-model="motif" label="Motif de la clôture" label-visible is-textarea required />
    </DsfrModal>
  </div>
</template>
