<template>
  <v-container class="py-6" max-width="1200">
    <div class="d-flex align-center justify-space-between mb-4">
      <div>
        <div class="text-overline">Note History</div>
        <h1 class="text-h4 font-weight-bold">{{ pageTitle }}</h1>
      </div>

      <v-btn prepend-icon="mdi-arrow-left" variant="text" @click="navigateTo('/')">
        Back to Notes
      </v-btn>
    </div>

    <p class="text-body-1 text-medium-emphasis mb-6">
      {{ pageDescription }}
    </p>

    <v-alert
      v-if="historyError"
      class="mb-6"
      :text="historyError"
      type="error"
      variant="tonal"
    />

    <NoteHistory
      :has-next-page="hasNextPage"
      :has-previous-page="hasPreviousPage"
      :items="historyEntries"
      :loading="historyLoading"
      :page="currentPage"
      :page-size="HISTORY_PAGE_SIZE"
      :total-items="historyEntries.length"
      @next-page="handleNextPage"
      @previous-page="handlePreviousPage"
    />
  </v-container>
</template>

<script setup lang="ts">
import { HISTORY_PAGE_SIZE } from '@/constants/note'
import { useNoteHistory } from '@/composables/useNoteHistory'

const route = useRoute()
const {
  currentPage,
  goToNextPage,
  goToPreviousPage,
  hasNextPage,
  hasPreviousPage,
  historyEntries,
  historyError,
  historyLoading,
  loadNoteHistory,
  note,
} = useNoteHistory()
const noteId = computed(() => String(route.params.noteId))

const pageTitle = computed(() => {
  return note.value ? note.value.title : 'Unknown note'
})

const pageDescription = computed(() => {
  if (!note.value) {
    return `No note was found for id ${noteId.value}.`
  }

  return `Viewing edit history for the "${note.value.title}" note.`
})

watch(noteId, () => {
  loadNoteHistory(noteId.value)
})

onMounted(() => {
  loadNoteHistory(noteId.value)
})

async function handleNextPage() {
  await goToNextPage()
}

async function handlePreviousPage() {
  await goToPreviousPage()
}
</script>
