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

    <v-alert
      v-if="actionError"
      class="mt-4"
      :text="actionError"
      type="warning"
      variant="tonal"
    />

    <v-alert
      v-if="notesError"
      class="mt-4"
      :text="notesError"
      type="error"
      variant="tonal"
    />

    <v-row class="mt-4">
      <v-col cols="12">
        <NoteToolbar
          :sort-by="sortBy"
          :selected-category="selectedCategory"
          :selected-tag="selectedTag"
          @update:sort-by="handleSortChange"
          @update:selected-category="handleCategoryChange"
          @update:selected-tag="handleTagChange"
        />
      </v-col>

      <v-col cols="12" lg="4">
        <NoteForm
          :is-editing="isEditing"
          :model-value="noteForm"
          :submitting="submitting"
          @cancel="handleCancelEdit"
          @update:model-value="handleNoteFormChange"
          @submit="handleSubmitNote"
        />
      </v-col>

      <v-col cols="12" lg="8">
        <NoteList
          :current-page="currentPage"
          :current-user-uid="currentUser?.uid ?? null"
          :has-next-page="hasNextPage"
          :has-previous-page="hasPreviousPage"
          :notes="notes"
          :loading="notesLoading || !authReady"
          @edit-note="handleEditNote"
          @next-page="handleNextPage"
          @previous-page="handlePreviousPage"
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
import { useNotes } from '@/composables/useNotes'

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

const {
  createNote,
  clearNotesError,
  currentPage,
  goToNextPage,
  goToPreviousPage,
  hasNextPage,
  hasPreviousPage,
  initNotes,
  notes,
  notesError,
  notesLoading,
  updateNote,
  updateNotesQuery,
} = useNotes()
const sortBy = ref<NoteSortOptions>('latest')
const selectedCategory = ref<NoteCategory | 'all'>('all')
const selectedTag = ref('')
const noteForm = ref<CreateNoteInput>({
  title: '',
  content: '',
  category: 'other',
  tags: [],
})
const editingNoteId = ref<string | null>(null)
const submitting = ref(false)
const actionError = ref<string | null>(null)

const isEditing = computed(() => editingNoteId.value !== null)

onMounted(() => {
  initAuth()
  initNotes(sortBy.value, selectedCategory.value, selectedTag.value)
})

async function handleLogin() {
  actionError.value = null
  clearNotesError()
  await signInWithGoogle()
}

async function handleLogout() {
  actionError.value = null
  clearNotesError()
  await logout()
}

async function handleSubmitNote() {
  if (isEditing.value) {
    await handleUpdateNote()
    return
  }

  await handleCreateNote()
}

async function handleCreateNote() {
  const title = noteForm.value.title.trim()
  const content = noteForm.value.content.trim()

  actionError.value = null

  if (!title || !content) {
    return
  }

  if (!authReady.value) {
    return
  }

  if (!currentUser.value) {
    actionError.value = 'Please login to create note'
    return
  }

  submitting.value = true

  try {
    await createNote(noteForm.value, currentUser.value)
    resetNoteForm()
  } catch (error) {
    actionError.value = mapNoteActionError(error, 'create')
  } finally {
    submitting.value = false
  }
}

async function handleUpdateNote() {
  const title = noteForm.value.title.trim()
  const content = noteForm.value.content.trim()
  const noteId = editingNoteId.value

  actionError.value = null

  if (!title || !content || !noteId) {
    return
  }

  if (!authReady.value) {
    return
  }

  if (!currentUser.value) {
    actionError.value = 'Please login to edit note'
    return
  }

  const existingNote = notes.value.find((note) => note.id === noteId)

  if (!existingNote) {
    return
  }

  submitting.value = true

  try {
    await updateNote(existingNote, noteForm.value, currentUser.value)
    resetNoteForm()
  } catch (error) {
    actionError.value = mapNoteActionError(error, 'edit')
  } finally {
    submitting.value = false
  }
}

function handleEditNote(noteId: string) {
  const note = notes.value.find((entry) => entry.id === noteId)

  if (!note) {
    return
  }

  editingNoteId.value = note.id
  noteForm.value = {
    title: note.title,
    content: note.content,
    category: note.category,
    tags: [...note.tags],
  }
}

function handleCancelEdit() {
  actionError.value = null
  resetNoteForm()
}

function handleViewHistory(noteId: string) {
  navigateTo(`/history/${noteId}`)
}
async function handleSortChange(value: NoteSortOptions) {
  sortBy.value = value
  await updateNotesQuery(sortBy.value, selectedCategory.value, selectedTag.value)
}
async function handleCategoryChange(value: NoteCategory | 'all') {
  selectedCategory.value = value
  await updateNotesQuery(sortBy.value, selectedCategory.value, selectedTag.value)
}
async function handleTagChange(value: string) {
  selectedTag.value = value
  await updateNotesQuery(sortBy.value, selectedCategory.value, selectedTag.value)
}
function handleNoteFormChange(value: CreateNoteInput) {
  actionError.value = null
  noteForm.value = value
}

async function handleNextPage() {
  await goToNextPage()
}

async function handlePreviousPage() {
  await goToPreviousPage()
}

function resetNoteForm() {
  editingNoteId.value = null
  noteForm.value = {
    title: '',
    content: '',
    category: NOTE_CATEGORIES[0],
    tags: [],
  }
}

function mapNoteActionError(error: unknown, mode: 'create' | 'edit') {
  if (error instanceof Error && error.message.includes('Missing or insufficient permissions')) {
    return mode === 'create' ? 'Please login to create note' : 'You can only edit your own note'
  }

  return error instanceof Error ? error.message : `Failed to ${mode} note`
}
</script>
