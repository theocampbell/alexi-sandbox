import type { Dossier, ProfilId } from './types'
import { ORDINAIRES } from './ordinaires'
import complet from './etats/complet'
import incomplet from './etats/incomplet'
import sansCaf from './etats/sansCaf'
import avance from './etats/avance'
import nombreux from './etats/nombreux'
import { cafFoyer, cafIndicateurs, cafPrestations, cafSignalements } from './etats/variantesCaf'

export * from './types'

/** Tous les dossiers : d'abord les cas de démonstration, puis les dossiers ordinaires */
export const DOSSIERS: Dossier[] = [
  complet,
  sansCaf,
  incomplet,
  avance,
  nombreux,
  cafFoyer,
  cafIndicateurs,
  cafPrestations,
  cafSignalements,
  ...ORDINAIRES,
]

/** Dossier par son numéro */
export const trouverDossier = (ref: unknown) => DOSSIERS.find((d) => d.ref === ref)

export const OPTIONS_PROFIL: { value: ProfilId; text: string }[] = [
  { value: 'gestionnaire', text: 'Gestionnaire DDETS' },
  { value: 'admin', text: 'Administrateur' },
  { value: 'lecture', text: 'Lecture seule (partenaire)' },
  { value: 'social', text: 'Travailleur social (rôle à venir)' },
  { value: 'police', text: 'Police (rôle à venir)' },
]

export const DOSSIER_PAR_DEFAUT = complet.ref

const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
export const formatEuros = (n: number) => euros.format(n)

/** « 3 occupants », « 1 mineur »… */
export const pluriel = (n: number, singulier: string, plurielForme = `${singulier}s`) =>
  `${n} ${n > 1 ? plurielForme : singulier}`
