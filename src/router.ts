import { createRouter, createWebHistory, type RouteLocationNormalizedLoaded } from 'vue-router'
import { trouverDossier } from './data'
import AccueilPage from './pages/AccueilPage.vue'
import ListePage from './pages/ListePage.vue'
import HorsPerimetre from './pages/HorsPerimetre.vue'
import DossierPage from './pages/DossierPage.vue'
import OngletSynthese from './pages/OngletSynthese.vue'
import OngletInformations from './pages/OngletInformations.vue'
import OngletAccompagnement from './pages/OngletAccompagnement.vue'
import OngletProcedure from './pages/OngletProcedure.vue'

export const ONGLETS = [
  { name: 'synthese', titre: 'Synthèse' },
  { name: 'informations', titre: 'Informations' },
  { name: 'accompagnement', titre: 'Accompagnement' },
  { name: 'procedure', titre: 'Procédure' },
] as const

export type OngletName = (typeof ONGLETS)[number]['name']

// Mesuré avant la navigation : après, le contenu a changé de hauteur et la mesure ne veut plus rien dire
let ongletsHorsEcran = false

const titreDossier = (route: RouteLocationNormalizedLoaded) => `Dossier ${String(route.params.num)}`

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // Fil d'Ariane (DsaasfrBreadcrumbBar) : libellés tirés de meta.title / meta.breadcrumb
    { path: '/', name: 'accueil', component: AccueilPage, meta: { title: 'Accueil' } },
    // Une page de liste par motif ; /dossiers mène aux impayés (les chemins fixes passent avant /dossiers/:num)
    { path: '/dossiers', redirect: (to) => ({ path: '/dossiers/impayes', query: to.query }) },
    { path: '/dossiers/impayes', name: 'impayes', component: ListePage, meta: { title: 'Impayés de loyer', perimetre: 'impayes' } },
    { path: '/dossiers/autres-motifs', name: 'autres', component: ListePage, meta: { title: 'Autres motifs', perimetre: 'autres' } },
    {
      path: '/dossiers/:num',
      component: DossierPage,
      // Numéro inconnu : retour à la liste
      beforeEnter: (to) => (trouverDossier(to.params.num) ? true : { path: '/dossiers', query: to.query }),
      children: [
        { path: '', redirect: (to) => ({ name: 'synthese', params: to.params, query: to.query }) },
        // Fil d'Ariane : « Dossier n° » sur chaque onglet (le niveau /dossiers/:num redirige, la bibliothèque le saute)
        { path: 'synthese', name: 'synthese', component: OngletSynthese, meta: { breadcrumb: titreDossier } },
        { path: 'informations', name: 'informations', component: OngletInformations, meta: { breadcrumb: titreDossier } },
        { path: 'accompagnement', name: 'accompagnement', component: OngletAccompagnement, meta: { breadcrumb: titreDossier } },
        { path: 'procedure', name: 'procedure', component: OngletProcedure, meta: { breadcrumb: titreDossier } },
      ],
    },
    { path: '/commissions', component: HorsPerimetre, meta: { title: 'Commissions' } },
    { path: '/administration', component: HorsPerimetre, meta: { title: 'Administration' } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.params.num === from.params.num) {
      // Changer d'onglet ne fait pas remonter la page… sauf si les onglets sont sortis de l'écran
      // (lien en bas d'une carte de la Synthèse par exemple) : on remonte alors au début des onglets.
      return ongletsHorsEcran ? { el: '.fr-tabs', top: 16 } : false
    }
    return { top: 0 }
  },
})

router.beforeEach(() => {
  const onglets = document.querySelector('.fr-tabs')
  ongletsHorsEcran = !!onglets && onglets.getBoundingClientRect().top < 0
})

export default router
