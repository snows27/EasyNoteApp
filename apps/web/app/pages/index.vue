<template>
  <v-container class="py-6" max-width="1200">
    <AppHeader
      :auth-pending="authPending"
      :is-authenticated="isAuthenticated"
      :current-user-name="currentUserName"
      @login="handleLogin"
      @logout="handleLogout"
    />

    <v-alert
      v-if="authError"
      class="mt-4"
      :text="authError"
      type="error"
      variant="tonal"
    />

    <v-row class="mt-4">
      <v-col cols="12">
        <NoteToolbar
          :sort-by="sortBy"
          :selected-category="selectedCategory"
          @update:sort-by="handleSortChange"
          @update:selected-category="handleCategoryChange"
        />
      </v-col>

      <v-col cols="12" lg="4">
        <NoteForm
          :model-value="noteForm"
          :submitting="submitting"
          @update:model-value="handleNoteFormChange"
          @submit="handleCreateNote"
        />
      </v-col>

      <v-col cols="12" lg="8">
        <NoteList
          :notes="filteredNotes"
          :loading="notesLoading || !authReady"
          @view-history="handleViewHistory"
        />
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import type { CreateNoteInput, Note, NoteCategory, NoteSortOptions } from '@/types/note'
import { NOTE_CATEGORIES } from '@/constants/note'
import { useAuth } from '@/composables/useAuth'
import { useNoteDemoState } from '@/composables/useNoteDemoState'

const {
  authError,
  authPending,
  authReady,
  currentUser,
  currentUserName,
  initAuth,
  isAuthenticated,
  logout,
  signInWithGoogle,
} = useAuth()

const { notes, historyEntries } = useNoteDemoState()
const notesLoading = ref(false)
const sortBy = ref<NoteSortOptions>('latest')
const selectedCategory = ref<NoteCategory | 'all'>('all')
const noteForm = ref<CreateNoteInput>({
  title: '',
  content: '',
  category: 'other',
  tags: [],
})
const submitting = ref(false)

const filteredNotes = computed(() => {
  const byCategory = selectedCategory.value === 'all'
    ? [...notes.value]
    : notes.value.filter((note) => note.category === selectedCategory.value)

  return byCategory.sort((left, right) => compareNotes(left, right, sortBy.value))
})

onMounted(() => {
  initAuth()
})

async function handleLogin() {
  await signInWithGoogle()
}

async function handleLogout() {
  await logout()
}

function handleCreateNote() {
  const title = noteForm.value.title.trim()
  const content = noteForm.value.content.trim()

  if (!authReady.value || !title || !content || !currentUser.value) {
    return
  }

  submitting.value = true

  const timestamp = new Date().toISOString()
  const newNote: Note = {
    id: `note-${Date.now()}`,
    title,
    content,
    category: noteForm.value.category,
    tags: [...noteForm.value.tags],
    createdByUid: currentUser.value.uid,
    createdByName: currentUser.value.displayName,
    createdAt: timestamp,
    modifiedAt: timestamp,
  }

  notes.value = [newNote, ...notes.value]
  historyEntries.value = [
    {
      id: `history-${Date.now()}`,
      noteId: newNote.id,
      modifiedByUid: currentUser.value.uid,
      modifiedByName: currentUser.value.displayName,
      modifiedAt: timestamp,
      action: 'created',
      summary: 'Created note',
      before: {
        title: null,
        content: null,
        category: null,
        tags: null,
      },
      after: {
        title: newNote.title,
        content: newNote.content,
        category: newNote.category,
        tags: [...newNote.tags],
      },
    },
    ...historyEntries.value,
  ]

  noteForm.value = {
    title: '',
    content: '',
    category: NOTE_CATEGORIES[0],
    tags: [],
  }

  submitting.value = false
}

function handleViewHistory(noteId: string) {
  navigateTo(`/history/${noteId}`)
}
function handleSortChange(value: NoteSortOptions) {
  sortBy.value = value
}
function handleCategoryChange(value: NoteCategory | 'all') {
  selectedCategory.value = value
}
function handleNoteFormChange(value: CreateNoteInput) {
  noteForm.value = value
}

function compareNotes(left: Note, right: Note, mode: NoteSortOptions) {
  switch (mode) {
    case 'latest':
      return new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
    case 'oldest':
      return new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime()
    case 'category':
      return left.category.localeCompare(right.category)
    case 'modifiedAt':
      return new Date(right.modifiedAt).getTime() - new Date(left.modifiedAt).getTime()
  }
}
</script>
