/**
 * État des documents et contributions pendant la démonstration (non enregistré) :
 * vérification (conforme / non conforme + motif), contributions déposées, procédures closes.
 */
import { reactive } from 'vue'
import type { DocumentProcedure, EtatDocument } from '../data/procedures'

const verifications = reactive<Record<string, { etat: EtatDocument; motif: string }>>({})
const deposees = reactive<Record<string, string>>({})
const clotures = reactive<Record<string, string>>({})

export const etatDe = (doc: DocumentProcedure) => verifications[doc.id]?.etat ?? doc.etat
export const motifDe = (doc: DocumentProcedure) => verifications[doc.id]?.motif ?? ''
export const verifier = (doc: DocumentProcedure, etat: EtatDocument, motif = '') => {
  verifications[doc.id] = { etat, motif }
}

/** Contribution déposée par le travailleur social ou la police : nom du fichier choisi */
export const fichierDepose = (contribution: string) => deposees[contribution]
export const deposer = (contribution: string, fichier: string) => {
  deposees[contribution] = fichier
}

/** Clôture d'une procédure (proposition) : motif saisi, par clé « dossier-numéro » */
export const motifCloture = (cle: string) => clotures[cle]
export const clore = (cle: string, motif: string) => {
  clotures[cle] = motif
}

export const LIBELLES_ETAT: Record<EtatDocument, { label: string; type: 'info' | 'success' | 'error' }> = {
  'non-verifie': { label: 'Non vérifié', type: 'info' },
  conforme: { label: 'Conforme', type: 'success' },
  'non-conforme': { label: 'Non conforme', type: 'error' },
}
