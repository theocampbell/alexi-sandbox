/**
 * État de la liste des dossiers (recherche et filtres), partagé entre la barre d'outils,
 * le tableau et l'aperçu (précédent / suivant parcourent la liste filtrée).
 */
import { computed, reactive, ref } from 'vue'
import { DOSSIERS, ETAPES, ETAPES_COURTES, MOTIF_IMPAYE, type Dossier, type ProfilId } from '../data'

export const recherche = ref('')

/** Page de liste : impayés de loyer ou autres motifs (fixé par la page) */
export type Perimetre = 'impayes' | 'autres'
export const perimetre = ref<Perimetre>('impayes')

/** Valeurs cochées par groupe de filtres */
export const filtres = reactive<Record<GroupeId, string[]>>({ etape: [], situation: [], referent: [] })

export type GroupeId = 'etape' | 'situation' | 'referent'

const procedure = (d: Dossier) => d.procedures.find((p) => !p.close) ?? null
export const etapeDe = (d: Dossier) => {
  const e = procedure(d)?.etape
  return e === null || e === undefined ? null : ETAPES[e]
}
export const occupantPrincipal = (d: Dossier) => d.occupants.find((o) => o.titulaire) ?? d.occupants[0]!

/** Motif de la procédure en cours (ou de la plus récente) */
export const motifDe = (d: Dossier) => (procedure(d) ?? d.procedures[0])?.motif ?? MOTIF_IMPAYE
export const dansPerimetre = (d: Dossier, p: Perimetre) => (motifDe(d) === MOTIF_IMPAYE) === (p === 'impayes')

/** « Mme Sonia RAMIREZ-LEROUX » → « RAMIREZ-LEROUX Sonia » (nom en capitales d'abord, sans civilité) */
export const nomPrenom = (nom: string) => {
  const mots = nom.replace(/^(Mme|M\.|Mlle|Me)\s+/, '').split(/\s+/)
  const estNom = (m: string) => m === m.toUpperCase() && /\p{L}/u.test(m)
  const debut = mots.findIndex(estNom)
  if (debut < 0) return mots.join(' ')
  return [...mots.slice(debut), ...mots.slice(0, debut)].join(' ')
}
export const titulaires = (d: Dossier) => d.occupants.filter((o) => o.titulaire)

/** Adresse du local principal, découpée en adresse / code postal / commune */
export const adresseDe = (d: Dossier) => {
  const l = d.locaux.find((x) => x.principal) ?? d.locaux[0]!
  const m = l.ligne2.match(/^(.*?)\s*(\d{5})\s+(.+)$/)
  const avant = m?.[1]?.trim()
  return { adresse: avant ? `${l.titre}, ${avant}` : l.titre, codePostal: m?.[2] ?? '', commune: m?.[3] ?? l.ligne2 }
}

/** Index de l'étape en cours (pour trier) et libellé court (colonne « Stade ») */
export const indexEtape = (d: Dossier) => procedure(d)?.etape ?? null
export const stadeDe = (d: Dossier) => {
  const e = indexEtape(d)
  return e === null ? null : ETAPES_COURTES[e]
}

/** « 11 mois » → 11 */
export const ancienneteMois = (d: Dossier) => {
  const m = d.dette.anciennete?.match(/\d+/)
  return m ? Number(m[0]) : null
}

const MOIS_COURTS: Record<string, number> = {
  'janv.': 1, 'févr.': 2, mars: 3, 'avr.': 4, mai: 5, juin: 6, 'juil.': 7, août: 8, 'sept.': 9, 'oct.': 10, 'nov.': 11, 'déc.': 12,
}
/** « 16 nov. 2026 » → « 2026-11-16 » (pour trier) */
export const dateTri = (date: string) => {
  const [j, m, a] = date.replace('1er', '1').split(' ')
  return `${a}-${String(MOIS_COURTS[m ?? ''] ?? 0).padStart(2, '0')}-${String(j).padStart(2, '0')}`
}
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
  const dossiers = DOSSIERS.filter((d) => dansPerimetre(d, perimetre.value))
  const referents = [...new Set(dossiers.flatMap((d) => d.referents.map((r) => r.nom)))].sort()
  return [
    { id: 'etape' as const, label: 'Étape', icon: 'fr-icon-git-commit-line', options: ETAPES.filter((e) => dossiers.some((d) => etapeDe(d) === e)) },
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

/**
 * Profil de démonstration (mis à jour par App.vue) : rôles à venir, chacun ne voit que ses dossiers.
 * Travailleur social : les dossiers confiés à son organisme. Police : les dossiers au stade Réquisition CFP.
 */
export const profilListe = ref<ProfilId>('gestionnaire')
const REQUISITION_CFP = 6

/** Dossiers filtrés ; `ignorer` exclut un groupe (pour compter les résultats d'un brouillon) */
export function filtrer(brouillon?: { groupe: GroupeId; valeurs: string[] }) {
  const q = normaliser(recherche.value.trim())
  return DOSSIERS.filter((d) => {
    if (!dansPerimetre(d, perimetre.value)) return false
    if (profilListe.value === 'social' && !d.organismeAccompagnement) return false
    if (profilListe.value === 'police' && indexEtape(d) !== REQUISITION_CFP) return false
    if (q) {
      // Comme en prod : numéro de dossier, occupants, bailleur, adresse, référents
      const l = d.locaux.find((x) => x.principal) ?? d.locaux[0]!
      const texte = normaliser([d.ref, ...d.occupants.map((o) => o.nom), d.bailleur.nom, l.titre, l.ligne2, ...d.referents.map((r) => r.nom)].join(' '))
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
