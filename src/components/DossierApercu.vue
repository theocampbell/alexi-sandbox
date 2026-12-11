<script setup lang="ts">
/**
 * Contenu de l'aperçu d'un dossier depuis la liste : l'essentiel de la Synthèse, en lecture seule.
 * Le lien « Ouvrir le dossier » est dans les actions du panneau.
 */
import { computed } from 'vue'
import { formatEuros, pluriel, type Dossier } from '../data'
import { communeDe, etapeDe, occupantPrincipal, prochaineCommission } from '../composables/useListe'

const props = defineProps<{ dossier: Dossier }>()

const lignes = computed(() => {
  const d = props.dossier
  const procedure = d.procedures.find((p) => !p.close)
  const commission = prochaineCommission(d)
  const mineurs = d.occupants.filter((o) => o.age !== null && o.age < 18).length
  return [
    ['Procédure', procedure ? `${procedure.motif} · ${etapeDe(d) ?? ''}` : 'Aucune procédure en cours'],
    ['Dette locative', `${formatEuros(d.dette.montant)}${d.dette.anciennete ? `, impayée depuis ${d.dette.anciennete}` : ''}`],
    ['Ménage', `${pluriel(d.occupants.length, 'occupant')}${mineurs ? ` dont ${pluriel(mineurs, 'mineur')}` : ''}`],
    ['Titulaire du bail', occupantPrincipal(d).nom],
    ['Logement', `${(d.locaux.find((l) => l.principal) ?? d.locaux[0]!).titre}, ${communeDe(d)}`],
    ['Bailleur', `${d.bailleur.nom} (${d.bailleur.type.toLowerCase()})`],
    ['Référent', d.referents.length ? d.referents.map((r) => r.nom).join(', ') : 'Pas de référent'],
    ...(d.organismeAccompagnement ? [['Organisme d’accompagnement', d.organismeAccompagnement.nom]] : []),
    ...(commission ? [['Commission', `Réunion du ${commission.date} · ${commission.instance}`]] : []),
  ] as [string, string][]
})
</script>

<template>
  <div>
    <ul v-if="dossier.vulnerable || dossier.caf" class="fr-badges-group fr-mb-2w">
      <li v-if="dossier.vulnerable"><DsfrBadge label="Vulnérabilité" type="new" no-icon small /></li>
      <li v-if="dossier.caf"><DsfrBadge label="Signalement CAF" type="info" no-icon small /></li>
    </ul>
    <dl class="fr-mb-2w">
      <template v-for="[libelle, valeur] in lignes" :key="libelle">
        <dt class="fr-text--sm fr-text--bold fr-mb-0">{{ libelle }}</dt>
        <dd class="fr-ml-0 fr-mb-2w alexi-coupe">{{ valeur }}</dd>
      </template>
    </dl>
  </div>
</template>
