/**
 * Détail d'une procédure : ses étapes (stades), leurs données clés, leurs documents et les
 * contributions attendues. Généré de façon déterministe à partir du dossier, pour que chaque cas
 * de démonstration ait une procédure cohérente (dates croissantes, montants liés à la dette).
 *
 * Champs repris de l'application actuelle : Signalement CAF, CDP, Assignation, Réquisition CFP,
 * Décision CFP. Les autres stades (Prévention, Décision judiciaire, CQL, Exécution CFP) n'ont que
 * des documents dans le prototype : leurs champs sont à reprendre de l'application.
 */
import { ETAPES, type Dossier, type Procedure } from './types'

export type EtatDocument = 'non-verifie' | 'conforme' | 'non-conforme'

export interface DocumentProcedure {
  id: string
  /** Nom d'usage : ce que l'utilisateur reconnaît (« Acte de commandement de payer ») */
  libelle: string
  /** Nom du fichier reçu, souvent illisible quand il vient d'un flux */
  fichier: string
  format: string
  taille: string
  /** Type de l'application (Acte, DSF, Courrier…) */
  type: string
  /** « Reçu via le flux ADEC » ou « Ajouté par Prénom NOM » */
  source: string
  /** Un document reçu par flux peut être signalé non conforme au commissaire de justice */
  viaFlux: boolean
  recuLe: string
  etat: EtatDocument
  /** Index du stade lié */
  etape: number
  /** Fichier de démonstration affiché dans l'aperçu */
  apercu: string
}

/** Contribution attendue d'un acteur : PDF aujourd'hui, formulaire saisi demain */
export interface Contribution {
  id: string
  libelle: string
  acteur: string
  /** Profil qui peut la déposer */
  profil: 'social' | 'police'
  recue: DocumentProcedure | null
}

export type StatutEtape = 'franchie' | 'en-cours' | 'non-franchie' | 'a-venir'

export interface EtapeProcedure {
  index: number
  nom: string
  statut: StatutEtape
  /** Date d'entrée dans le stade (stades franchis et en cours) */
  date: string | null
  /** Données clés du stade : [libellé, valeur] */
  donnees: [string, string][]
  /** Alerte affichée sous les données (seuil de durée du signalement CAF) */
  alerte: string | null
  documents: DocumentProcedure[]
  attendues: Contribution[]
}

export interface Commentaire {
  texte: string
  publie: string
  auteur: string
}

export interface DetailProcedure {
  numero: number
  /** « Créée automatiquement par le flux CNAF le … » ou « Créée par Prénom NOM le … » */
  origine: string
  etapes: EtapeProcedure[]
  /** Échéances à venir : [libellé, valeur] */
  echeances: [string, string][]
  /** Seuil de durée atteint sans organisme d'accompagnement : à traiter */
  seuilSansOrganisme: string | null
  commentaires: Commentaire[]
}

/** Date du jour du prototype : les dates passées restent avant, les échéances après */
export const AUJOURDHUI = new Date(2026, 11, 14)

const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const MOIS_LONGS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']

/** « 28 oct. 2026 » ou « 1er mars 2026 » → Date */
const lire = (texte: string) => {
  const [j, m, a] = texte.replace('1er', '1').split(' ')
  return new Date(Number(a), Math.max(0, MOIS.indexOf(m ?? '')), Number(j))
}
const jour = (d: Date) => (d.getDate() === 1 ? '1er' : String(d.getDate()))
/** « 7 sept. 2026 » */
export const dateCourte = (d: Date) => `${jour(d)} ${MOIS[d.getMonth()]} ${d.getFullYear()}`
/** « 7 septembre 2026 » */
const dateLongue = (d: Date) => `${jour(d)} ${MOIS_LONGS[d.getMonth()]} ${d.getFullYear()}`
const plus = (d: Date, jours: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + jours)
const euros = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n)

/** Petit générateur pseudo-aléatoire déterministe à partir du numéro de dossier */
const graine = (ref: string) => [...ref].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7)
const hash = (n: number, long = 32) => {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz0123456789'
  let s = ''
  for (let i = 0; i < long; i++) s += c[(n * (i + 3) * 7919 + i * 104729) % c.length]
  return s
}

// Index des stades (ETAPES)
const PREVENTION = 0, SIGNALEMENT = 1, CDP = 2, ASSIGNATION = 3, DECISION_JUDICIAIRE = 4, CQL = 5, REQUISITION = 6, DECISION_CFP = 7

/** Documents type de chaque stade (reçus par flux du commissaire de justice, sauf mention) */
const ACTES: Partial<Record<number, { libelle: string; type: string; flux: boolean }>> = {
  [PREVENTION]: { libelle: 'Courrier d’information au locataire', type: 'Courrier', flux: false },
  [CDP]: { libelle: 'Acte de commandement de payer', type: 'Acte', flux: true },
  [ASSIGNATION]: { libelle: 'Acte d’assignation', type: 'Acte', flux: true },
  [DECISION_JUDICIAIRE]: { libelle: 'Signification de la décision de justice', type: 'Acte', flux: true },
  [CQL]: { libelle: 'Commandement de quitter les lieux', type: 'Acte', flux: true },
  [REQUISITION]: { libelle: 'Réquisition du concours de la force publique', type: 'Acte', flux: true },
  [DECISION_CFP]: { libelle: 'Décision de la préfecture sur le concours de la force publique', type: 'Courrier', flux: false },
}

export function detailProcedure(d: Dossier, p: Procedure, numero: number): DetailProcedure {
  const g = graine(d.ref) + numero
  const enCours = p.close ? null : p.etape
  const debut = lire(p.depuis)

  // Origine : créée à la main au stade Prévention, ou automatiquement par un flux
  // (CNAF au signalement CAF, commissaire de justice à partir du CDP)
  const auto = enCours !== null && g % 3 !== 0 && enCours >= (d.caf ? SIGNALEMENT : CDP)
  const premier = !auto ? PREVENTION : d.caf ? SIGNALEMENT : CDP
  const origine = !auto
    ? `Créée par Julie NAVARRO (DDETS de l’Hérault) le ${p.depuis}`
    : premier === SIGNALEMENT
      ? `Créée automatiquement par le flux CNAF (signalement CAF) le ${p.depuis}`
      : `Créée automatiquement par le flux du commissaire de justice (ADEC) le ${p.depuis}`

  // Dates des stades franchis : régulières entre le début et aujourd'hui
  const franchis = enCours === null ? [] : Array.from({ length: enCours - premier + 1 }, (_, k) => premier + k)
  const ecart = Math.max(6, Math.min(45, Math.floor((AUJOURDHUI.getTime() - debut.getTime()) / 864e5 / Math.max(1, franchis.length))))
  const dateDe = new Map(franchis.map((e, k) => [e, plus(debut, k * ecart)]))

  // Audience : 75 jours après l'assignation, et avant la décision judiciaire si elle est rendue
  const dateAudience = (assignation: Date) => {
    const decision = dateDe.get(DECISION_JUDICIAIRE)
    const prevue = plus(assignation, 75)
    return decision && prevue >= decision ? plus(decision, -2) : prevue
  }

  // Montant de la dette au moment d'un acte : en hausse jusqu'au montant actuel
  const dette = d.dette.montant
  const detteA = (e: number) => Math.round(dette * (0.6 + 0.4 * (franchis.indexOf(e) + 1) / Math.max(1, franchis.length)) * 100) / 100

  let n = 0
  const doc = (e: number, libelle: string, type: string, flux: boolean, etat: EtatDocument): DocumentProcedure => {
    const date = dateDe.get(e) ?? debut
    n++
    return {
      id: `${d.ref}-p${numero}-d${n}`,
      libelle,
      fichier: flux ? hash(g + n) : `${libelle.replace(/[’']/g, '-').replace(/\s+/g, '-').toLowerCase()}.pdf`,
      format: 'PDF',
      taille: `${(0.3 + ((g * (n + 2)) % 280) / 100).toFixed(2).replace('.', ',')} Mo`,
      type,
      source: flux ? 'Reçu via le flux ADEC' : 'Ajouté par Julie NAVARRO',
      viaFlux: flux,
      recuLe: `${dateLongue(plus(date, flux ? 1 : 0))} à ${9 + ((g + n) % 8)}h${String((g * n) % 60).padStart(2, '0')}`,
      etat,
      etape: e,
      apercu: type === 'Acte' ? 'documents/acte-fictif.pdf' : 'documents/courrier-fictif.pdf',
    }
  }

  const etapes: EtapeProcedure[] = ETAPES.map((nom, index) => {
    const date = dateDe.get(index) ?? null
    const statut: StatutEtape =
      enCours === null ? 'non-franchie'
        : index === enCours ? 'en-cours'
          : date ? 'franchie'
            : index < enCours ? 'non-franchie' : 'a-venir'
    const e: EtapeProcedure = { index, nom, statut, date: date ? dateCourte(date) : null, donnees: [], alerte: null, documents: [], attendues: [] }
    if (!date) return e

    // Données clés, avec les libellés de l'application
    if (index === SIGNALEMENT) {
      e.donnees.push(['Date du premier signalement', dateCourte(date)])
      if (g % 2 === 0) e.alerte = `Seuil de durée atteint le ${dateCourte(plus(date, 30))}`
    }
    if (index === CDP) {
      e.donnees.push(
        ['Date d’émission de l’acte de commandement de payer', dateCourte(plus(date, -1))],
        ['Date de réception dans Alexi de l’acte de commandement de payer', dateCourte(date)],
        ['Montant de la dette locative au moment du commandement de payer', euros(detteA(CDP))],
      )
    }
    if (index === ASSIGNATION) {
      const audience = dateAudience(date)
      e.donnees.push(
        ['Date et heure de l’audience', `le ${dateLongue(audience)} à 9h00`],
        ['Date d’émission de l’acte d’assignation', dateCourte(plus(date, -2))],
        ['Date de réception dans Alexi de l’acte d’assignation', dateCourte(date)],
        ['Montant de la dette locative au moment de l’assignation', euros(detteA(ASSIGNATION))],
      )
    }
    if (index === REQUISITION) {
      e.donnees.push(
        ['Date de réquisition du CFP auprès de la Préfète ou du Préfet', dateCourte(date)],
        ['Date limite de décision', dateCourte(plus(date, 61))],
        ['Ajout d’une enquête de police à la procédure', g % 2 ? 'Oui' : 'Non'],
      )
    }
    if (index === DECISION_CFP) {
      e.donnees.push(
        ['Décision de la Préfète ou du Préfet', 'Accord'],
        ['Date de décision de la Préfète ou du Préfet', dateCourte(date)],
        ['Date prévue de l’exécution du CFP', dateCourte(plus(date, 45))],
      )
    }

    // Documents : celui du stade en cours, reçu par flux, reste à vérifier
    const acte = ACTES[index]
    if (acte && (index !== PREVENTION || !auto)) {
      e.documents.push(doc(index, acte.libelle, acte.type, acte.flux, acte.flux && statut === 'en-cours' ? 'non-verifie' : 'conforme'))
    }

    // Contributions attendues (proposition) : DSF avant l'audience, enquête de police à la réquisition
    if (index === ASSIGNATION) {
      const recue = g % 3 === 1 && statut !== 'en-cours'
      e.attendues.push({
        id: `${d.ref}-p${numero}-dsf`,
        libelle: 'Diagnostic social et financier (DSF)',
        acteur: d.organismeAccompagnement?.nom ?? 'Organisme d’accompagnement (non désigné)',
        profil: 'social',
        recue: recue ? doc(index, 'Diagnostic social et financier (DSF)', 'DSF', false, 'conforme') : null,
      })
    }
    if (index === REQUISITION && g % 2) {
      e.attendues.push({
        id: `${d.ref}-p${numero}-police`,
        libelle: 'Enquête de police',
        acteur: 'Commissariat de police de Béziers',
        profil: 'police',
        recue: statut !== 'en-cours' ? doc(index, 'Rapport d’enquête de police', 'Enquête', false, 'conforme') : null,
      })
    }
    return e
  })

  // Échéances à venir, remontées des stades
  const echeances: [string, string][] = []
  const assignation = dateDe.get(ASSIGNATION)
  if (assignation && enCours === ASSIGNATION && dateAudience(assignation) > AUJOURDHUI) {
    echeances.push(['Audience', `le ${dateLongue(dateAudience(assignation))} à 9h00`])
  }
  const requisition = dateDe.get(REQUISITION)
  if (requisition && enCours === REQUISITION) echeances.push(['Date limite de décision sur le CFP', dateCourte(plus(requisition, 61))])
  const decision = dateDe.get(DECISION_CFP)
  if (decision && plus(decision, 45) > AUJOURDHUI) echeances.push(['Exécution du CFP prévue', `le ${dateCourte(plus(decision, 45))}`])

  const signalement = etapes[SIGNALEMENT]!
  const seuilSansOrganisme = signalement.alerte && !d.organismeAccompagnement ? signalement.alerte : null

  const commentaires: Commentaire[] =
    g % 3 === 0 && franchis.length > 1
      ? [{ texte: 'Locataire joint par téléphone : un échéancier est en discussion avec le bailleur.', publie: `le ${dateLongue(plus(dateDe.get(franchis[1]!)!, 3))} à 14h20`, auteur: 'Julie NAVARRO' }]
      : []

  return { numero, origine, etapes, echeances, seuilSansOrganisme, commentaires }
}

/** Toutes les procédures du dossier, détaillées (numérotées dans l'ordre du dossier) */
export const proceduresDetaillees = (d: Dossier) => d.procedures.map((p, i) => detailProcedure(d, p, i + 1))

/** Tous les documents du dossier (stades et contributions reçues), pour l'aperçu */
export const documentsDuDossier = (d: Dossier) =>
  proceduresDetaillees(d).flatMap((p) =>
    p.etapes.flatMap((e) => [...e.documents, ...e.attendues.flatMap((c) => (c.recue ? [c.recue] : []))]),
  )
