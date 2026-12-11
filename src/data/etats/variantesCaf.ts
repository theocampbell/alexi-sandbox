import type { Dossier } from '../types'
import { AUTRES_NON, CAF_COMPLET, prestations } from '../communs'
import { dossierOrdinaire } from '../ordinaires'

/**
 * Dossiers qui testent l'affichage conditionnel des données CAF : un ménage ordinaire chacun,
 * avec des données CAF choisies.
 */
const variante = (n: number, cas: string, caf: Partial<NonNullable<Dossier['caf']>>): Dossier => {
  const d = dossierOrdinaire(100 + n, true)
  return { ...d, cas, caf: { ...CAF_COMPLET, ...d.caf, ...caf } }
}

/** Situation foyer seule : ni autres indicateurs ni prestations dans le flux */
export const cafFoyer = variante(0, 'CAF : situation foyer seule', { autres: [], prestations: [] })

/** Situation foyer + autres indicateurs, tous à « Non » */
export const cafIndicateurs = variante(1, 'CAF : foyer + indicateurs', { autres: AUTRES_NON, prestations: [] })

/** Situation foyer + indicateurs + prestations */
export const cafPrestations = variante(2, 'CAF : foyer + indicateurs + prestations', { autres: AUTRES_NON, prestations: prestations({ rsa: 'Oui', ajpp: 'Non' }) })

/** Indicateurs signalés : surendettement, mesure de protection (avec tuteur) et grossesse à « Oui » */
export const cafSignalements = variante(3, 'CAF : indicateurs signalés', {
  autres: [
    ...AUTRES_NON.map((i) => {
      if (i.libelle === 'Surendettement') return { ...i, valeur: 'Oui' }
      if (i.libelle.startsWith('Mesure de protection'))
        return {
          ...i,
          valeur: 'Oui',
          precisions: [
            { libelle: 'Raison sociale du tuteur', valeur: 'UDAF de l’Hérault' },
            { libelle: 'Identité du tuteur', valeur: null },
          ],
        }
      return i
    }),
    {
      libelle: 'Grossesse d’une des personnes occupant le logement',
      valeur: 'Oui',
      precisions: [{ libelle: 'Date de début de grossesse', valeur: '3 septembre 2026' }],
    },
  ],
  prestations: prestations({ rsa: 'Oui', aah: 'Oui', aeeh: 'Non' }),
})
