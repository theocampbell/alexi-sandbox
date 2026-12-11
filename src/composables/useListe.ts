/**
 * État de la liste des dossiers (recherche et filtres), partagé entre la barre d'outils,
 * le tableau et l'aperçu (précédent / suivant parcourent la liste filtrée).
 */
import { computed, reactive, ref } from 'vue'
import { DOSSIERS, ETAPES, type Dossier } from '../data'

export const recherche = ref('')

/** Valeurs cochées par groupe de filtres */
export const filtres = reactive<Record<GroupeId, string[]>>({ etape: [], situation: [], referent: [] })

export type GroupeId = 'etape' | 'situation' | 'referent'

const procedure = (d: Dossier) => d.procedures.find((p) => !p.close) ?? null
export const etapeDe = (d: Dossier) => {
  const e = procedure(d)?.etape
  return e === null || e === undefined ? null : ETAPES[e]
}
export const occupantPrincipal = (d: Dossier) => d.occupants.find((o) => o.titulaire) ?? d.occupants[0]!
/** Commune du local principal : ce qui suit le code postal, en fin d'adresse */
export const communeDe = (d: Dossier) => {
  const ligne = (d.locaux.find((l) => l.principal) ?? d.locaux[0]!).ligne2
  return ligne.match(/\d{5}\s+(.+)$/)?.[1] ?? ligne
}
export const prochaineCommission = (d: Dossier) => d.commissions.find((c) => c.statut === 'À venir') ?? null

const SITUATIONS: Record<string, (d: Dossier) => boolean> = {
  Vulnérabilité: (d) => d.vulnerable,
  'Signalement CAF': (d) => d.caf !== null,
  'Commission à venir': (d) => prochaineCommission(d) !== null,
}

/** Définition des groupes de filtres : libellé et options (avec le nombre de dossiers) */
export const GROUPES = computed(() => {
  const referents = [...new Set(DOSSIERS.flatMap((d) => d.referents.map((r) => r.nom)))].sort()
  return [
    { id: 'etape' as const, label: 'Étape', icon: 'fr-icon-git-commit-line', options: ETAPES.filter((e) => DOSSIERS.some((d) => etapeDe(d) === e)) },
    { id: 'situation' as const, label: 'Situation', icon: 'fr-icon-flag-line', options: Object.keys(SITUATIONS) },
    { id: 'referent' as const, label: 'Référent', icon: 'fr-icon-user-line', options: [...referents, 'Sans référent'] },
  ]
})

const correspond = (d: Dossier, groupe: GroupeId, valeurs: string[], ignorer?: GroupeId) => {
  if (groupe === ignorer || valeurs.length === 0) return true
  if (groupe === 'etape') return valeurs.includes(etapeDe(d) ?? '')
  if (groupe === 'situation') return valeurs.every((v) => SITUATIONS[v]?.(d))
  return valeurs.some((v) => (v === 'Sans référent' ? d.referents.length === 0 : d.referents.some((r) => r.nom === v)))
}

const normaliser = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

/** Dossiers filtrés ; `ignorer` exclut un groupe (pour compter les résultats d'un brouillon) */
export function filtrer(brouillon?: { groupe: GroupeId; valeurs: string[] }) {
  const q = normaliser(recherche.value.trim())
  return DOSSIERS.filter((d) => {
    if (q) {
      const texte = normaliser([d.ref, ...d.occupants.map((o) => o.nom), communeDe(d), d.bailleur.nom].join(' '))
      if (!texte.includes(q)) return false
    }
    return (Object.keys(filtres) as GroupeId[]).every((g) =>
      brouillon && g === brouillon.groupe ? correspond(d, g, brouillon.valeurs) : correspond(d, g, filtres[g]),
    )
  })
}

export const dossiersFiltres = computed(() => filtrer())

export function retirerFiltre(groupe: string) {
  if (groupe in filtres) filtres[groupe as GroupeId] = []
}
export function toutEffacer() {
  ;(Object.keys(filtres) as GroupeId[]).forEach((g) => (filtres[g] = []))
}
