<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const titre = computed(() => String(route.meta.title ?? ''))
watchEffect(() => (document.title = `${titre.value} – Alexi (prototype)`))
</script>

<template>
  <div>
    <h1 class="fr-h3">{{ titre }}</h1>
    <DsfrCallout content="Cette rubrique ne fait pas partie du prototype : elle reste inchangée dans l’application." />
  </div>
</template>
