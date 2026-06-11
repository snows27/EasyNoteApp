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

    <NoteHistory
      :items="pagedHistory"
      :loading="historyLoading"
      :page="page"
      :page-size="HISTORY_PAGE_SIZE"
      :total-items="noteHistory.length"
      @update:page="handlePageChange"
    />
  </v-container>
</template>

<script setup lang="ts">
import { HISTORY_PAGE_SIZE } from '@/constants/note'
import { useNoteDemoState } from '@/composables/useNoteDemoState'

const route = useRoute()
const { notes, historyEntries } = useNoteDemoState()

const historyLoading = ref(false)
const page = ref(1)
const noteId = computed(() => String(route.params.noteId))

const note = computed(() => {
  return notes.value.find((entry) => entry.id === noteId.value) ?? null
})

const noteHistory = computed(() => {
  return historyEntries.value
    .filter((entry) => entry.noteId === noteId.value)
    .sort((left, right) => new Date(right.modifiedAt).getTime() - new Date(left.modifiedAt).getTime())
})

const pagedHistory = computed(() => {
  const start = (page.value - 1) * HISTORY_PAGE_SIZE
  const end = start + HISTORY_PAGE_SIZE

  return noteHistory.value.slice(start, end)
})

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
  page.value = 1
})

function handlePageChange(value: number) {
  page.value = value
}
</script>
