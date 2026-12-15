<script setup lang="ts">
/**
 * Aperçu d'un document de procédure dans le panneau latéral (proposition) : le PDF s'affiche dans
 * Alexi, sans téléchargement, à côté de la procédure.
 */
import type { DocumentProcedure } from '../data/procedures'

defineProps<{ document: DocumentProcedure }>()
const base = import.meta.env.BASE_URL
</script>

<template>
  <!-- Le document (lecteur PDF du navigateur) : il défile seul, la page de la procédure reste à côté -->
  <iframe class="alexi-pdf" :src="base + document.apercu" :title="`Document : ${document.libelle}`" />
  <p class="fr-text--xs fr-text-mention--grey fr-mt-1w fr-mb-0 alexi-coupe">
    {{ document.fichier }} · {{ document.format }} · {{ document.taille }} ·
    <a class="fr-link fr-link--sm" :href="base + document.apercu" target="_blank" rel="noopener" :title="`${document.libelle} – nouvelle fenêtre`">Ouvrir dans un nouvel onglet</a>
  </p>
</template>
