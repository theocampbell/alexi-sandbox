/**
 * Dossiers « ordinaires » inventés et déterministes, pour que la liste ressemble à une vraie liste.
 * Aucune personne réelle : prénoms et noms sont tirés au hasard dans des listes fixes.
 */
import type { Caf, Dossier, Occupant } from './types'
import { AUTRES_NON, cafPour, prestations } from './communs'

const PRENOMS = ['Nadia', 'Julien', 'Sarah', 'Karim', 'Élodie', 'Mathieu', 'Fatou', 'Bruno', 'Laura', 'Yassine', 'Chantal', 'Kevin']
const NOMS = ['FERRAND', 'BOYER', 'MOREAU', 'GIRAUD', 'LOPEZ', 'NAVARRE', 'TESSIER', 'BARON', 'COLLET', 'RENAUD', 'MEUNIER', 'PERRIN']
const ENFANTS = ['Léo', 'Jade', 'Hugo', 'Lina', 'Tom', 'Zoé', 'Adam', 'Mia']
const COMMUNES: [string, string][] = [
  ['34500', 'Béziers'], ['34200', 'Sète'], ['34300', 'Agde'], ['34000', 'Montpellier'], ['34400', 'Lunel'],
  ['34120', 'Pézenas'], ['34700', 'Lodève'], ['34110', 'Frontignan'], ['34130', 'Mauguio'], ['34800', 'Clermont-l’Hérault'],
]
const RUES = ['rue Victor Hugo', 'avenue de la Gare', 'rue des Écoles', 'boulevard Gambetta', 'rue du Moulin', 'impasse des Pins', 'chemin des Vignes', 'place de la République']
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.']
const REFERENTS = [
  { nom: 'Julie NAVARRO', email: 'julie.navarro@ddets.exemple.gouv.fr' },
  { nom: 'Sophie DURAND', email: 'sophie.durand@ddets.exemple.gouv.fr' },
  { nom: 'Thomas GIRAUD', email: 'thomas.giraud@ddets.exemple.gouv.fr' },
]

const pick = <T>(liste: T[], i: number, sel = 0) => liste[(i * 7 + sel * 3) % liste.length]!
const date = (i: number, decalage = 0) => {
  const j = (i * 5 + decalage) % 27 + 1
  return `${j === 1 ? '1er' : j} ${pick(MOIS, i, decalage)} 2026`
}
const euros = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n)

/** Un ménage ordinaire, n° i. `avecCaf` force la présence (ou l'absence) d'un signalement CAF. */
const AUTRES_MOTIFS = ['Congé pour vendre', 'Congé pour reprise', 'Troubles de voisinage', 'Occupation sans droit ni titre']
const ORGANISMES = [
  { nom: 'CCAS de Béziers', type: 'Centre communal d’action sociale', contact: '04 67 22 33 44 · accompagnement@ccas.exemple.fr', depuis: '3 mars 2026' },
  { nom: 'Association Logement Solidaire 34', type: 'Association agréée', contact: '04 67 88 99 00 · contact@logement-solidaire.exemple.org', depuis: '12 mai 2026' },
]

/**
 * Un ménage ordinaire, n° i. `avecCaf` force la présence (ou l'absence) d'un signalement CAF.
 * `motif` : autre motif que l'impayé de loyer (pas de signalement CAF, procédure à partir de l'assignation).
 */
export function dossierOrdinaire(i: number, avecCaf?: boolean, motif?: string): Dossier {
  const [cp, ville] = pick(COMMUNES, i, 1)
  const nom = pick(NOMS, i, 2)
  const femme = i % 2 === 0
  const titulaire: Occupant = {
    nom: `${femme ? 'Mme' : 'M.'} ${pick(PRENOMS, i, 3)} ${nom}`,
    naissance: `${(i % 27) + 1} ${pick(MOIS, i, 4)} ${1970 + (i % 25)}`,
    age: 56 - (i % 25),
    role: 'Titulaire du bail',
    titulaire: true,
    coord: i % 3 === 0 ? `06 ${String(10 + i).padStart(2, '0')} 44 21 ${String(30 + i).slice(-2)}` : null,
    activite: pick(['Salarié', 'Chômage indemnisé', 'Retraité', 'Sans activité'], i, 5),
  }
  const enfants: Occupant[] = Array.from({ length: i % 4 }, (_, k) => ({
    nom: `${pick(ENFANTS, i + k, 6)} ${nom}`,
    naissance: null,
    age: 3 + ((i + k * 5) % 14),
    role: 'Occupant',
    titulaire: false,
    coord: null,
    activite: 'Scolarisé',
  }))

  const loyer = 420 + ((i * 53) % 480)
  const etape = motif ? 3 + (i % 6) : i % 9
  const montant = Math.round(loyer * (1.5 + (i % 7)) / 10) * 10
  const partLoyer = Math.round(montant * 0.88)
  const caf = motif ? false : (avecCaf ?? i % 3 !== 2)
  const depuis = date(i, 2)

  const donneesCaf: Caf | null = caf
    ? cafPour({
        matricule: String(600000 + i * 7919).slice(0, 6),
        loyer: euros(loyer),
        typeAide: i % 2 ? 'Aide personnalisée au logement' : 'Allocation de logement familiale',
        montantAide: euros(Math.round(loyer * 0.55)),
        surface: `${35 + ((i * 11) % 60)} m²`,
        tiersPayant: i % 4 !== 1,
        autres: AUTRES_NON,
        prestations: i % 5 === 0 ? prestations({ rsa: 'Oui' }) : [],
      })
    : null

  return {
    ref: `2026-034-${String(1040000 + i * 613).padStart(7, '0')}`,
    vulnerable: i % 4 === 0,
    referents: i % 4 === 3 ? [] : [pick(REFERENTS, i, 7)],
    cree: depuis,
    modifie: date(i, 9),
    occupants: [titulaire, ...enfants],
    occupantsPartis: [],
    locaux: [{ principal: true, titre: `${(i * 13) % 120 + 1} ${pick(RUES, i, 8)}`, ligne2: `${cp} ${ville}`, type: 'Habitation' }],
    caf: donneesCaf,
    dette: {
      montant,
      anciennete: `${2 + (i % 10)} mois`,
      evolution: [
        {
          origine: caf ? 'CAF' : etape >= 2 ? 'Commissaire de justice' : 'Saisie manuelle (DDETS de l’Hérault)',
          date: depuis,
          montant,
          loyer: partLoyer,
          charges: montant - partLoyer,
          fraisAnnexes: null,
          partSurDettes: null,
        },
      ],
    },
    procedures: [{ motif: motif ?? 'Impayé de loyer', etape, depuis, close: false, prochaine: null }],
    bailleur:
      i % 3 === 0
        ? {
            nom: 'Habitat Sud Logement',
            type: 'Bailleur social',
            nature: 'Personne morale',
            siret: '412 345 678 00021',
            adresse: ['100 rue des Platanes', '34000 Montpellier'],
            contact: '04 67 00 00 00 · contact@habitat-sud.exemple.fr',
            depuis: '1er janv. 2018',
            mandat: null,
            precedents: [],
          }
        : {
            nom: `${femme ? 'M.' : 'Mme'} ${pick(PRENOMS, i, 9)} ${pick(NOMS, i, 10)}`,
            type: 'Bailleur privé',
            nature: 'Personne physique',
            siret: null,
            adresse: null,
            contact: null,
            depuis: null,
            mandat: null,
            precedents: [],
          },
    cj:
      etape >= 2
        ? { commissaire: { nom: 'Me Julien MERCIER', telephone: '04 67 11 22 33', email: 'etude@mercier-cj.exemple.fr' }, responsable: null }
        : null,
    contacts: [],
    organismeAccompagnement: i % 5 === 1 ? pick(ORGANISMES, i, 11) : null,
    commissions:
      etape >= 3 && i % 2 === 1
        ? [{ date: `${(i % 20) + 2} janvier 2027`, heure: '09h30 (Paris)', instance: 'CCAPEX Centrale - Hérault', statut: 'À venir' }]
        : [],
  }
}

/** Les dossiers ordinaires de la liste : impayés de loyer, puis autres motifs */
export const ORDINAIRES: Dossier[] = [
  ...Array.from({ length: 22 }, (_, i) => dossierOrdinaire(i)),
  ...Array.from({ length: 8 }, (_, k) => dossierOrdinaire(200 + k, false, AUTRES_MOTIFS[k % AUTRES_MOTIFS.length])),
]
