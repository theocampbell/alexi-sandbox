import type { Dossier } from '../types'
import { BASE_OCCUPANTS, cafPour } from '../communs'

const dossier: Dossier = {
  ref: '2025-034-0983114',
  cas: 'Procédure avancée et plusieurs procédures',
  vulnerable: true,
  referents: [
    { nom: 'Sophie DURAND', email: 'sophie.durand@ddets.exemple.gouv.fr' },
    { nom: 'Thomas GIRAUD', email: 'thomas.giraud@ddets.exemple.gouv.fr' },
  ],
  cree: '4 févr. 2025',
  modifie: '10 nov. 2026',
  occupants: BASE_OCCUPANTS.slice(0, 3),
  occupantsPartis: BASE_OCCUPANTS.slice(3, 4).map((o) => ({ ...o })),
  locaux: [{ principal: true, titre: '21 avenue Jean Jaurès', ligne2: '34500 Béziers', type: 'Habitation' }],
  // Même allocataire que le dossier complet, autre logement ; aide suspendue (impayé)
  caf: cafPour({ surface: '48 m²', montantAide: null, tiersPayant: false }),
  dette: {
    montant: 4850,
    anciennete: '11 mois',
    evolution: [
      { origine: 'CAF', date: '3 déc. 2025', montant: 1200, loyer: 1110, charges: 90, fraisAnnexes: null, partSurDettes: null },
      { origine: 'Commissaire de justice', date: '6 févr. 2026', montant: 2000.45, loyer: 1665, charges: 135, fraisAnnexes: 200.45, partSurDettes: null },
      { origine: 'Commissaire de justice', date: '14 sept. 2026', montant: 4850, loyer: 4150, charges: 405, fraisAnnexes: 295, partSurDettes: null },
      { origine: 'Saisie manuelle (CCAS de Béziers)', date: '2 oct. 2026', montant: 4850, loyer: 4150, charges: 405, fraisAnnexes: 295, partSurDettes: 72 },
    ],
  },
  procedures: [
    { motif: 'Impayé de loyer', etape: 3, depuis: '14 sept. 2026', close: false, prochaine: 'Audience le 8 déc. 2026 à 10h45 · Tribunal judiciaire de Béziers' },
    { motif: 'Congé pour vendre', etape: null, depuis: '2 mars 2024', close: true, fin: '2 mars 2025' },
    {
      motif: 'Impayé de loyer',
      etape: null,
      depuis: '9 janv. 2023',
      close: true,
      fin: '30 juin 2023',
      dette: [
        { origine: 'CAF', date: '9 janv. 2023', montant: 980, loyer: 980, charges: 0, fraisAnnexes: null, partSurDettes: null },
        { origine: 'Commissaire de justice', date: '3 mars 2023', montant: 1340, loyer: 1180, charges: 90, fraisAnnexes: 70, partSurDettes: null },
        { origine: 'Saisie manuelle (CCAS de Béziers)', date: '30 juin 2023', montant: 0, loyer: 0, charges: 0, fraisAnnexes: 0, partSurDettes: null },
      ],
    },
  ],
  bailleur: {
    nom: 'Habitat Sud Logement',
    type: 'Bailleur social',
    nature: 'Personne morale',
    siret: '412 345 678 00021',
    adresse: ['100 rue des Platanes', '34000 Montpellier'],
    contact: '04 67 00 00 00 · contact@habitat-sud.exemple.fr',
    depuis: '1er janv. 2018',
    mandat: null,
    precedents: [],
  },
  cj: {
    commissaire: { nom: 'Me Julien MERCIER', telephone: '04 67 11 22 33', email: 'etude@mercier-cj.exemple.fr' },
    responsable: { nom: 'M. Antoine FAURE', telephone: '04 05 06 07 08', email: 'a.faure@mercier-cj.exemple.fr' },
  },
  contacts: [
    { nom: 'Me Hélène PICARD', role: 'Avocate de la locataire', telephone: '04 67 55 66 77', email: 'h.picard@avocats.exemple.fr' },
  ],
  organismeAccompagnement: {
    nom: 'CCAS de Béziers',
    type: 'Centre communal d’action sociale',
    contact: '04 67 22 33 44 · accompagnement@ccas.exemple.fr',
    depuis: '20 janv. 2026',
  },
  commissions: [
    { date: '18 novembre 2026', heure: '05h00 (Paris)', instance: 'CCAPEX Centrale - Hérault', statut: 'À venir' },
    { date: '14 mars 2026', heure: '09h30 (Paris)', instance: 'CCAPEX Centrale - Hérault', statut: 'Passée' },
  ],
}

export default dossier
