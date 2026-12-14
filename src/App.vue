<script setup lang="ts">
/**
 * Coque DSaaSFR : barre latérale (navigation, menu utilisateur), fil d'Ariane, barre d'outils
 * de la liste, aperçu d'un dossier depuis la liste. Le contenu de chaque page vient du routeur.
 */
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePreviewQuery, type DsaasfrSidebarItem, type DsaasfrUserMenuItem } from '@dsaasfr/vue'
import { ETAPES, OPTIONS_PROFIL, trouverDossier, type ProfilId } from './data'
import { usePrototype } from './composables/usePrototype'
import { communeDe, dansPerimetre, dossiersFiltres, GROUPES, occupantPrincipal, profilListe } from './composables/useListe'
import FiltreGroupe from './components/FiltreGroupe.vue'
import DossierApercu from './components/DossierApercu.vue'
import DocumentApercu from './components/DocumentApercu.vue'
import { documentsDuDossier } from './data/procedures'


const route = useRoute()
const router = useRouter()
const { profil, peutModifier } = usePrototype()
// La liste ne montre à chaque profil que ses dossiers (rôles à venir)
watch(profil, (p) => (profilListe.value = p), { immediate: true })

// Menu utilisateur : le profil de démonstration se change ici (remplace la barre du prototype)
const descriptions: Record<ProfilId, string> = {
  gestionnaire: 'Gestionnaire · DDETS de l’Hérault',
  admin: 'Administrateur · DDETS de l’Hérault',
  lecture: 'Partenaire · lecture seule',
  social: 'Travailleur social · organisme d’accompagnement',
  police: 'Police · commissariat de Béziers',
}
const menuUtilisateur = computed<DsaasfrUserMenuItem[]>(() => [
  ...OPTIONS_PROFIL.map((o) => ({
    text: `Voir en tant que : ${o.text}${o.value === profil.value ? ' (actuel)' : ''}`,
    icon: o.value === profil.value ? 'fr-icon-check-line' : 'fr-icon-user-line',
    action: () => router.replace({ query: { ...route.query, profil: o.value === 'gestionnaire' ? undefined : o.value } }),
  })),
  { text: 'Se déconnecter', icon: 'fr-icon-logout-box-r-line', separated: true, action: () => alert('Prototype : déconnexion simulée.') },
])

const surListe = computed(() => !!route.meta.perimetre)

// Dossier ouvert (pages dossier) : sert au fil d'Ariane et à la rubrique courante
const dossierCourant = computed(() => (route.params.num ? trouverDossier(route.params.num) : undefined))
const filAriane = computed(() => {
  const d = dossierCourant.value
  if (!d) return undefined
  const impaye = dansPerimetre(d, 'impayes')
  return [
    { text: 'Accueil', to: avecProfil('/') },
    { text: impaye ? 'Impayés de loyer' : 'Autres motifs', to: avecProfil(impaye ? '/dossiers/impayes' : '/dossiers/autres-motifs') },
    { text: `Dossier ${d.ref}` },
  ]
})

// Les liens gardent le profil de démonstration (?profil=…)
const avecProfil = (path: string) => ({ path, query: route.query.profil ? { profil: route.query.profil } : {} })
const items = computed<DsaasfrSidebarItem[]>(() => [
  { text: 'Accueil', to: avecProfil('/') },
  {
    text: 'Dossiers et procédures',
    expanded: true,
    menuItems: [
      // Sur une page dossier, la liste du motif du dossier reste marquée comme rubrique courante
      { text: 'Impayés de loyer', to: avecProfil('/dossiers/impayes'), active: route.name === 'impayes' || (!!dossierCourant.value && dansPerimetre(dossierCourant.value, 'impayes')) },
      { text: 'Autres motifs', to: avecProfil('/dossiers/autres-motifs'), active: route.name === 'autres' || (!!dossierCourant.value && dansPerimetre(dossierCourant.value, 'autres')) },
    ],
  },
  { text: 'Commissions', to: avecProfil('/commissions') },
  { text: 'Administration', to: avecProfil('/administration') },
])

// Aperçu d'un dossier depuis la liste (?apercu=…), précédent / suivant dans la liste filtrée
const apercu = usePreviewQuery()
const dossierApercu = computed(() => (surListe.value ? trouverDossier(apercu.item.value) : undefined))
const position = computed(() => dossiersFiltres.value.findIndex((d) => d.ref === apercu.item.value))
function parcourir(pas: number) {
  const suivant = dossiersFiltres.value[position.value + pas]
  if (suivant) apercu.open(suivant.ref, { replace: true })
}

// Aperçu d'un document de procédure (pages dossier), précédent / suivant parmi les documents du dossier
const documents = computed(() => (dossierCourant.value ? documentsDuDossier(dossierCourant.value) : []))
const documentApercu = computed(() => documents.value.find((d) => d.id === apercu.item.value))
const positionDoc = computed(() => documents.value.findIndex((d) => d.id === apercu.item.value))
// Le lecteur peut s'élargir (la page garde au moins sa colonne principale)
const documentLarge = ref(false)
function parcourirDocuments(pas: number) {
  const suivant = documents.value[positionDoc.value + pas]
  if (suivant) apercu.open(suivant.id, { replace: true })
}
</script>

<template>
  <!-- Aperçu d'un dossier (liste) : flottant. Aperçu d'un document (procédure) : à côté de la page, qui reste
       utilisable et défile pendant qu'on lit le PDF -->
  <DsaasfrAppShell
    v-model:preview-open="apercu.isOpen.value"
    :preview-mode="documentApercu ? 'push' : 'overlay'"
    :preview-size="documentApercu && documentLarge ? 'lg' : undefined"
  >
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
      <!-- Pages dossier : le niveau intermédiaire est la liste du motif du dossier -->
      <DsaasfrBreadcrumbBar :items="filAriane" />
    </template>

    <!-- Barre d'outils (filtres) : seulement sur la liste des dossiers ; la recherche est dans la page -->
    <template v-if="surListe" #toolbar>
      <!-- Filtres groupés à droite (comme l'exemple DSaaSFR) ; le nombre de résultats est sous la recherche, comme en prod -->
      <DsaasfrToolbar label="Filtres des dossiers">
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
    <template v-else-if="documentApercu && dossierCourant" #preview>
      <DsaasfrPreviewPanel
        :title="documentApercu.libelle"
        :description="`${ETAPES[documentApercu.etape]} · ${documentApercu.source}, le ${documentApercu.recuLe}`"
        :has-previous="positionDoc > 0"
        :has-next="positionDoc > -1 && positionDoc < documents.length - 1"
        previous-label="Document précédent"
        next-label="Document suivant"
        @previous="parcourirDocuments(-1)"
        @next="parcourirDocuments(1)"
      >
        <template #actions>
          <DsfrButton
            tertiary
            size="sm"
            icon="fr-icon-expand-left-right-line"
            :label="documentLarge ? 'Réduire le lecteur' : 'Agrandir le lecteur'"
            @click="documentLarge = !documentLarge"
          />
        </template>
        <DocumentApercu :document="documentApercu" :dossier="dossierCourant" :peut-verifier="peutModifier" />
      </DsaasfrPreviewPanel>
    </template>
  </DsaasfrAppShell>
</template>
