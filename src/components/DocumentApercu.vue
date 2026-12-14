<script setup lang="ts">
/**
 * Aperçu d'un document de procédure dans le panneau latéral (proposition) : le PDF s'affiche dans
 * Alexi, sans téléchargement. On peut vérifier la pièce sur place : conforme ou non conforme avec un
 * motif ; pour une pièce reçue par flux, un lien prépare le courriel au commissaire de justice
 * (pas encore de flux retour).
 */
import { computed, ref, watch } from 'vue'
import { ETAPES, type Dossier } from '../data'
import type { DocumentProcedure } from '../data/procedures'
import { etatDe, LIBELLES_ETAT, motifDe, verifier } from '../composables/useDocuments'

const props = defineProps<{ document: DocumentProcedure; dossier: Dossier; peutVerifier: boolean }>()

const base = import.meta.env.BASE_URL
const etat = computed(() => etatDe(props.document))
const modeRefus = ref(false)
const motif = ref('')
watch(
  () => props.document.id,
  () => {
    modeRefus.value = false
    motif.value = ''
  },
)

function refuser() {
  if (!motif.value.trim()) return
  verifier(props.document, 'non-conforme', motif.value.trim())
  modeRefus.value = false
}

/** Courriel prérempli au commissaire de justice du dossier */
const courriel = computed(() => {
  const cj = props.dossier.cj?.commissaire
  if (!cj?.email) return null
  const sujet = `Dossier ${props.dossier.ref} – ${props.document.libelle} non conforme`
  const corps = `Bonjour,\n\nLe document « ${props.document.libelle} » reçu le ${props.document.recuLe} pour le dossier ${props.dossier.ref} n’est pas conforme.\n\nMotif : ${motifDe(props.document)}\n\nCordialement`
  return { nom: cj.nom, href: `mailto:${cj.email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}` }
})
</script>

<template>
  <div>
    <p class="fr-mb-2w">
      <DsfrBadge :label="LIBELLES_ETAT[etat].label" :type="LIBELLES_ETAT[etat].type" no-icon small />
    </p>

    <!-- Vérification de la pièce -->
    <div v-if="peutVerifier && etat === 'non-verifie'" class="alexi-carte fr-mb-3w">
      <p class="fr-text--bold fr-mb-1w">Ce document est-il conforme ?</p>
      <template v-if="!modeRefus">
        <div class="alexi-actions">
          <DsfrButton size="sm" icon="fr-icon-check-line" label="Conforme" @click="verifier(document, 'conforme')" />
          <DsfrButton secondary size="sm" icon="fr-icon-close-line" label="Non conforme" @click="modeRefus = true" />
        </div>
      </template>
      <form v-else @submit.prevent="refuser">
        <DsfrInput v-model="motif" label="Motif de non-conformité" label-visible is-textarea required />
        <div class="alexi-actions fr-mt-2w">
          <DsfrButton size="sm" type="submit" label="Enregistrer" :disabled="!motif.trim()" />
          <DsfrButton tertiary size="sm" label="Annuler" @click="modeRefus = false" />
        </div>
      </form>
    </div>
    <div v-else-if="etat === 'non-conforme'" class="alexi-carte fr-mb-3w">
      <p class="fr-text--sm fr-mb-1w"><span class="fr-text--bold">Motif :</span> {{ motifDe(document) }}</p>
      <p v-if="document.viaFlux && courriel" class="fr-mb-0">
        <a class="fr-link fr-link--sm fr-icon-mail-line fr-link--icon-left" :href="courriel.href">
          Informer le commissaire de justice ({{ courriel.nom }})
        </a>
      </p>
      <p v-if="peutVerifier" class="fr-mt-1w fr-mb-0">
        <DsfrButton tertiary size="sm" label="Annuler la vérification" @click="verifier(document, 'non-verifie')" />
      </p>
    </div>

    <!-- Le document lui-même (lecteur PDF du navigateur) -->
    <iframe class="alexi-pdf" :src="base + document.apercu" :title="`Document : ${document.libelle}`" />
    <p class="fr-mt-1w">
      <a class="fr-link fr-link--sm" :href="base + document.apercu" target="_blank" rel="noopener" :title="`${document.libelle} – nouvelle fenêtre`">
        Ouvrir dans un nouvel onglet
      </a>
    </p>

    <dl class="alexi-dl fr-mt-3w">
      <dt class="fr-text--sm fr-text--bold fr-mb-0">Stade lié</dt>
      <dd class="fr-ml-0 fr-mb-2w">{{ ETAPES[document.etape] }}</dd>
      <dt class="fr-text--sm fr-text--bold fr-mb-0">Type</dt>
      <dd class="fr-ml-0 fr-mb-2w">{{ document.type }}</dd>
      <dt class="fr-text--sm fr-text--bold fr-mb-0">Source</dt>
      <dd class="fr-ml-0 fr-mb-2w">{{ document.source }}, le {{ document.recuLe }}</dd>
      <dt class="fr-text--sm fr-text--bold fr-mb-0">Fichier</dt>
      <dd class="fr-ml-0 fr-mb-2w alexi-coupe">{{ document.fichier }} · {{ document.format }} · {{ document.taille }}</dd>
    </dl>
  </div>
</template>
