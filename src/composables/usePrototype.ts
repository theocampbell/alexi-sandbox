import { computed } from 'vue'
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import { DOSSIERS, ETAPES, trouverDossier, type ProfilId } from '../data'

const PROFIL_IDS: ProfilId[] = ['gestionnaire', 'admin', 'lecture']

/**
 * Le dossier affiché vient du numéro dans l'URL (/dossiers/:num/…). Seul le profil reste un
 * réglage de démonstration (?profil=…), pour partager un lien vers un cas précis.
 */
export function usePrototype() {
  const route = useRoute()
  const router = useRouter()

  const profil = computed<ProfilId>({
    get() {
      const q = route.query.profil
      return typeof q === 'string' && PROFIL_IDS.includes(q as ProfilId) ? (q as ProfilId) : 'gestionnaire'
    },
    set(v) {
      router.replace({ query: { ...route.query, profil: v } })
    },
  })

  const dossier = computed(() => trouverDossier(route.params.num) ?? DOSSIERS[0]!)
  const procedureEnCours = computed(() => dossier.value.procedures.find((p) => !p.close) ?? null)
  const etapeEnCours = computed(() => {
    const e = procedureEnCours.value?.etape
    return e === null || e === undefined ? null : ETAPES[e]
  })

  /** Le profil lecture seule n'a aucune action : les boutons sont retirés, pas désactivés */
  const peutModifier = computed(() => profil.value !== 'lecture')
  const estAdmin = computed(() => profil.value === 'admin')

  /** Lien vers un onglet du dossier courant, en gardant ?profil */
  const lien = (name: string): RouteLocationRaw => ({
    name,
    params: { num: dossier.value.ref },
    query: route.query,
  })

  return { profil, dossier, procedureEnCours, etapeEnCours, peutModifier, estAdmin, lien }
}
