<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ONGLETS } from '../router'
import { usePrototype } from '../composables/usePrototype'
import DossierEntete from '../components/DossierEntete.vue'

const route = useRoute()
const router = useRouter()
const { dossier, lien, profil } = usePrototype()

/** Police (rôle à venir) : seulement l'onglet Procédure, où elle dépose son enquête */
const onglets = computed(() => (profil.value === 'police' ? ONGLETS.filter((o) => o.name === 'procedure') : ONGLETS))
watchEffect(() => {
  if (profil.value === 'police' && route.name !== 'procedure') router.replace(lien('procedure'))
})

const titresOnglets = computed(() => onglets.value.map((o) => ({ title: o.titre, tabId: `tab-${o.name}`, panelId: `panel-${o.name}` })))

/*
 * Onglets DSFR synchronisés avec le routeur :
 * - l'onglet sélectionné se déduit de la route (ouvrir une URL ouvre le bon onglet, retour arrière compris) ;
 * - changer d'onglet (clic ou flèches du clavier) pousse la route correspondante.
 */
const indexOnglet = computed({
  get: () => Math.max(0, onglets.value.findIndex((o) => o.name === route.name)),
  set(i: number) {
    const cible = onglets.value[i]
    if (cible && cible.name !== route.name) router.push(lien(cible.name))
  },
})


// Titre de page unique par onglet (RGAA 8.6)
watchEffect(() => {
  const onglet = onglets.value[indexOnglet.value]!
  document.title = `${onglet.titre} · Dossier ${dossier.value.ref} – Alexi`
})
</script>

<template>
  <!-- Conteneur, marges et fil d'Ariane : fournis par le shell DSaaSFR -->
  <div>
    <DossierEntete />

    <DsfrTabs v-model="indexOnglet" tab-list-name="Sections du dossier" :tab-titles="titresOnglets">
      <DsfrTabContent
        v-for="(onglet, i) in onglets"
        :key="onglet.name"
        :panel-id="`panel-${onglet.name}`"
        :tab-id="`tab-${onglet.name}`"
      >
        <RouterView v-if="i === indexOnglet" />
      </DsfrTabContent>
    </DsfrTabs>
  </div>
</template>
