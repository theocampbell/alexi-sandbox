<script setup lang="ts">
/**
 * Coque DSaaSFR : barre latérale (navigation, menu utilisateur), fil d'Ariane, barre d'outils
 * de la liste, aperçu d'un dossier depuis la liste. Le contenu de chaque page vient du routeur.
 */
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePreviewQuery, type DsaasfrSidebarItem, type DsaasfrUserMenuItem } from '@dsaasfr/vue'
import { OPTIONS_PROFIL, trouverDossier, type ProfilId } from './data'
import { usePrototype } from './composables/usePrototype'
import { communeDe, dossiersFiltres, GROUPES, occupantPrincipal, recherche } from './composables/useListe'
import FiltreGroupe from './components/FiltreGroupe.vue'
import DossierApercu from './components/DossierApercu.vue'

const route = useRoute()
const router = useRouter()
const { profil } = usePrototype()

// Les liens gardent le profil de démonstration (?profil=…)
const avecProfil = (path: string) => ({ path, query: route.query.profil ? { profil: route.query.profil } : {} })
const items = computed<DsaasfrSidebarItem[]>(() => [
  { text: 'Accueil', to: avecProfil('/') },
  { text: 'Dossiers et procédures', to: avecProfil('/dossiers') },
  { text: 'Commissions', to: avecProfil('/commissions') },
  { text: 'Administration', to: avecProfil('/administration') },
])

// Menu utilisateur : le profil de démonstration se change ici (remplace la barre du prototype)
const descriptions: Record<ProfilId, string> = {
  gestionnaire: 'Gestionnaire · DDETS de l’Hérault',
  admin: 'Administrateur · DDETS de l’Hérault',
  lecture: 'Partenaire · lecture seule',
}
const menuUtilisateur = computed<DsaasfrUserMenuItem[]>(() => [
  ...OPTIONS_PROFIL.map((o) => ({
    text: `Voir en tant que : ${o.text}${o.value === profil.value ? ' (actuel)' : ''}`,
    icon: o.value === profil.value ? 'fr-icon-check-line' : 'fr-icon-user-line',
    action: () => router.replace({ query: { ...route.query, profil: o.value === 'gestionnaire' ? undefined : o.value } }),
  })),
  { text: 'Se déconnecter', icon: 'fr-icon-logout-box-r-line', separated: true, action: () => alert('Prototype : déconnexion simulée.') },
])

const surListe = computed(() => route.name === 'dossiers')

// Aperçu d'un dossier depuis la liste (?apercu=…), précédent / suivant dans la liste filtrée
const apercu = usePreviewQuery()
const dossierApercu = computed(() => (surListe.value ? trouverDossier(apercu.item.value) : undefined))
const position = computed(() => dossiersFiltres.value.findIndex((d) => d.ref === apercu.item.value))
function parcourir(pas: number) {
  const suivant = dossiersFiltres.value[position.value + pas]
  if (suivant) apercu.open(suivant.ref, { replace: true })
}
</script>

<template>
  <DsaasfrAppShell v-model:preview-open="apercu.isOpen.value" preview-mode="overlay">
    <template #sidebar>
      <DsaasfrSidebar
        service-title="Alexi"
        service-description="Prévention des expulsions locatives"
        :home-to="avecProfil('/')"
        :items="items"
      >
        <template #footer>
          <DsaasfrUserMenu name="Prénom NOM" :description="descriptions[profil]" :items="menuUtilisateur" placement="top" />
        </template>
      </DsaasfrSidebar>
    </template>

    <template #breadcrumb>
      <DsaasfrBreadcrumbBar />
    </template>

    <!-- Barre d'outils : seulement sur la liste des dossiers -->
    <template v-if="surListe" #toolbar>
      <DsaasfrToolbar label="Recherche et filtres des dossiers">
        <template #start>
          <DsfrInput
            v-model="recherche"
            class="alexi-recherche"
            label="Rechercher un dossier"
            label-visible
            type="search"
            placeholder="N° de dossier, nom, commune, bailleur"
          />
        </template>
        <template #end>
          <FiltreGroupe v-for="g in GROUPES" :key="g.id" v-bind="g" />
        </template>
      </DsaasfrToolbar>
    </template>

    <RouterView />

    <template v-if="dossierApercu" #preview>
      <DsaasfrPreviewPanel
        :title="`Dossier ${dossierApercu.ref}`"
        :description="`${occupantPrincipal(dossierApercu).nom} · ${communeDe(dossierApercu)}`"
        :has-previous="position > 0"
        :has-next="position > -1 && position < dossiersFiltres.length - 1"
        previous-label="Dossier précédent"
        next-label="Dossier suivant"
        @previous="parcourir(-1)"
        @next="parcourir(1)"
      >
        <template #actions>
          <RouterLink
            class="fr-btn fr-btn--secondary fr-btn--sm"
            :to="{ name: 'synthese', params: { num: dossierApercu.ref }, query: route.query.profil ? { profil: route.query.profil } : {} }"
          >
            Ouvrir le dossier
          </RouterLink>
        </template>
        <DossierApercu :dossier="dossierApercu" />
      </DsaasfrPreviewPanel>
    </template>
  </DsaasfrAppShell>
</template>
