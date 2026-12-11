<script setup lang="ts">
import { useRoute } from 'vue-router'
import { DOSSIERS } from '../data'

const route = useRoute()
document.title = 'Accueil – Alexi (prototype)'

/** Les dossiers qui illustrent un cas à tester (ancien menu « état du dossier ») */
const cas = DOSSIERS.filter((d) => d.cas)
</script>

<template>
  <div>
    <DsfrNotice class="fr-mb-3w" title="Prototype" desc="Données fictives. Ce n’est pas l’application Alexi." />
    <h1 class="fr-h3">Prototype de la refonte de la page dossier</h1>
    <p>
      Données fictives. La liste des dossiers, la page dossier (Synthèse, Informations, Accompagnement, Procédure) et
      la navigation sont celles de la proposition. Le profil (gestionnaire, administrateur, lecture seule) se change
      depuis le menu utilisateur, en bas de la barre latérale.
    </p>
    <p>
      <RouterLink class="fr-link fr-icon-arrow-right-line fr-link--icon-right" :to="{ path: '/dossiers', query: route.query }">
        Voir tous les dossiers
      </RouterLink>
    </p>

    <h2 class="fr-h5 fr-mt-6w">Cas à tester</h2>
    <ul>
      <li v-for="d in cas" :key="d.ref">
        <RouterLink :to="{ name: 'synthese', params: { num: d.ref }, query: { profil: route.query.profil } }">{{ d.cas }}</RouterLink>
        <span class="fr-text--sm fr-text-mention--grey"> · dossier {{ d.ref }}</span>
      </li>
    </ul>
  </div>
</template>
