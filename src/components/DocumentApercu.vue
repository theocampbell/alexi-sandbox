<script setup lang="ts">
/**
 * Aperçu d'un document de procédure dans le panneau latéral (proposition) : le PDF s'affiche dans
 * Alexi, sans téléchargement. On peut vérifier la pièce sur place : conforme ou non conforme avec un
 * motif ; pour une pièce reçue par flux, un lien prépare le courriel au commissaire de justice
 * (pas encore de flux retour).
 */
import { computed, ref, watch } from 'vue'
import type { Dossier } from '../data'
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
  <!-- Lecteur en pleine hauteur : la vérification tient en une ligne au-dessus du document -->
  <div class="alexi-lecteur">
    <div class="alexi-lecteur__barre">
      <DsfrBadge :label="LIBELLES_ETAT[etat].label" :type="LIBELLES_ETAT[etat].type" no-icon small />
      <template v-if="peutVerifier && etat === 'non-verifie' && !modeRefus">
        <span class="fr-text--sm fr-text--bold">Conforme ?</span>
        <DsfrButton size="sm" icon="fr-icon-check-line" label="Conforme" @click="verifier(document, 'conforme')" />
        <DsfrButton secondary size="sm" icon="fr-icon-close-line" label="Non conforme" @click="modeRefus = true" />
      </template>
      <template v-else-if="etat === 'non-conforme'">
        <span class="fr-text--sm"><span class="fr-text--bold">Motif :</span> {{ motifDe(document) }}</span>
        <DsfrButton v-if="peutVerifier" tertiary size="sm" label="Annuler la vérification" @click="verifier(document, 'non-verifie')" />
      </template>
      <DsfrButton v-else-if="peutVerifier && etat === 'conforme'" tertiary size="sm" label="Annuler la vérification" @click="verifier(document, 'non-verifie')" />
    </div>

    <form v-if="modeRefus" class="fr-mb-2w" @submit.prevent="refuser">
      <DsfrInput v-model="motif" label="Motif de non-conformité" label-visible is-textarea required />
      <div class="alexi-actions fr-mt-1w">
        <DsfrButton size="sm" type="submit" label="Enregistrer" :disabled="!motif.trim()" />
        <DsfrButton tertiary size="sm" label="Annuler" @click="modeRefus = false" />
      </div>
    </form>
    <p v-if="etat === 'non-conforme' && document.viaFlux && courriel" class="fr-mb-2w">
      <a class="fr-link fr-link--sm fr-icon-mail-line fr-link--icon-left" :href="courriel.href">
        Informer le commissaire de justice ({{ courriel.nom }})
      </a>
    </p>

    <!-- Le document (lecteur PDF du navigateur) : il défile seul, la page de la procédure reste à côté -->
    <iframe class="alexi-pdf" :src="base + document.apercu" :title="`Document : ${document.libelle}`" />
    <p class="fr-text--xs fr-text-mention--grey fr-mt-1w fr-mb-0 alexi-coupe">
      {{ document.fichier }} · {{ document.format }} · {{ document.taille }} ·
      <a class="fr-link fr-link--sm" :href="base + document.apercu" target="_blank" rel="noopener" :title="`${document.libelle} – nouvelle fenêtre`">Ouvrir dans un nouvel onglet</a>
    </p>
  </div>
</template>
