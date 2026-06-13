import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  where,
  writeBatch,
} from 'firebase/firestore'
import type { DocumentData, QueryConstraint, QueryDocumentSnapshot } from 'firebase/firestore'
import type { Ref } from 'vue'
import { NOTES_PAGE_SIZE } from '@/constants/note'
import type { CreateNoteInput, Note, NoteCategory, NoteSortOptions } from '@/types/note'
import type { UserProfile } from '@/types/user'

type FirestoreNoteData = Omit<Note, 'id'> & {
  tagSearchTokens: string[]
}

let pageCursors: Array<QueryDocumentSnapshot<DocumentData> | null> = [null]
let lastVisibleDoc: QueryDocumentSnapshot<DocumentData> | null = null
let currentSortBy: NoteSortOptions = 'latest'
let currentCategory: NoteCategory | 'all' = 'all'
let currentTag = ''

export function useNotes() {
  const { firestore } = useFirebase()

  const notes = useState<Note[]>('firestore-notes', () => [])
  const notesLoading = useState<boolean>('firestore-notes-loading', () => true)
  const notesError = useState<string | null>('firestore-notes-error', () => null)
  const currentPage = useState<number>('firestore-notes-page', () => 1)
  const hasNextPage = useState<boolean>('firestore-notes-has-next', () => false)
  const hasPreviousPage = useState<boolean>('firestore-notes-has-previous', () => false)

  function clearNotesError() {
    notesError.value = null
  }

  async function initNotes(
    sortBy: NoteSortOptions = currentSortBy,
    category: NoteCategory | 'all' = currentCategory,
    tag = currentTag,
  ) {
    currentSortBy = sortBy
    currentCategory = category
    currentTag = tag
    resetPagination(currentPage)
    await fetchNotesPage()
  }

  async function updateNotesQuery(sortBy: NoteSortOptions, category: NoteCategory | 'all', tag: string) {
    currentSortBy = sortBy
    currentCategory = category
    currentTag = tag
    resetPagination(currentPage)
    await fetchNotesPage()
  }

  async function goToNextPage() {
    if (!hasNextPage.value || !lastVisibleDoc) {
      return
    }

    pageCursors[currentPage.value] = lastVisibleDoc
    currentPage.value += 1
    hasPreviousPage.value = currentPage.value > 1
    await fetchNotesPage()
  }

  async function goToPreviousPage() {
    if (currentPage.value <= 1) {
      return
    }

    currentPage.value -= 1
    hasPreviousPage.value = currentPage.value > 1
    await fetchNotesPage()
  }

  async function createNote(input: CreateNoteInput, user: UserProfile) {
    notesError.value = null

    const timestamp = new Date().toISOString()
    const noteRef = doc(collection(firestore, 'notes'))
    const historyRef = doc(collection(firestore, 'notes', noteRef.id, 'history'))

    const noteData: FirestoreNoteData = {
      title: input.title.trim(),
      content: input.content.trim(),
      category: input.category,
      tags: [...input.tags],
      tagSearchTokens: buildTagSearchTokens(input.tags),
      createdByUid: user.uid,
      createdByName: user.displayName,
      createdAt: timestamp,
      modifiedAt: timestamp,
    }

    const batch = writeBatch(firestore)
    batch.set(noteRef, noteData)
    batch.set(historyRef, {
      noteId: noteRef.id,
      modifiedByUid: user.uid,
      modifiedByName: user.displayName,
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
        title: noteData.title,
        content: noteData.content,
        category: noteData.category,
        tags: [...noteData.tags],
      },
    })

    try {
      await batch.commit()
      resetPagination(currentPage)
      await fetchNotesPage()
    } catch (error) {
      notesError.value = error instanceof Error ? error.message : 'Failed to create note.'
      throw error
    }
  }

  async function updateNote(existingNote: Note, input: CreateNoteInput, user: UserProfile) {
    notesError.value = null

    const timestamp = new Date().toISOString()
    const updatedNote: FirestoreNoteData = {
      ...existingNote,
      title: input.title.trim(),
      content: input.content.trim(),
      category: input.category,
      tags: [...input.tags],
      tagSearchTokens: buildTagSearchTokens(input.tags),
      modifiedAt: timestamp,
    }

    const noteRef = doc(firestore, 'notes', existingNote.id)
    const historyRef = doc(collection(firestore, 'notes', existingNote.id, 'history'))
    const batch = writeBatch(firestore)

    batch.update(noteRef, updatedNote)
    batch.set(historyRef, {
      noteId: existingNote.id,
      modifiedByUid: user.uid,
      modifiedByName: user.displayName,
      modifiedAt: timestamp,
      action: 'modified',
      summary: buildHistorySummary(existingNote, updatedNote),
      before: {
        title: existingNote.title,
        content: existingNote.content,
        category: existingNote.category,
        tags: [...existingNote.tags],
      },
      after: {
        title: updatedNote.title,
        content: updatedNote.content,
        category: updatedNote.category,
        tags: [...updatedNote.tags],
      },
    })

    try {
      await batch.commit()
      await fetchNotesPage()
    } catch (error) {
      notesError.value = error instanceof Error ? error.message : 'Failed to update note.'
      throw error
    }
  }

  return {
    clearNotesError,
    createNote,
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
  }

  async function fetchNotesPage() {
    notesLoading.value = true
    notesError.value = null

    try {
      const constraints = buildNotesQueryConstraints()
      const cursor = pageCursors[currentPage.value - 1]

      if (cursor) {
        constraints.push(startAfter(cursor))
      }

      constraints.push(limit(NOTES_PAGE_SIZE + 1))

      const snapshot = await getDocs(query(collection(firestore, 'notes'), ...constraints))
      const docs = snapshot.docs
      const visibleDocs = docs.slice(0, NOTES_PAGE_SIZE)

      notes.value = visibleDocs.map((entry) => ({
        id: entry.id,
        ...(entry.data() as Omit<Note, 'id'>),
      }))

      lastVisibleDoc = visibleDocs.at(-1) ?? null
      hasNextPage.value = docs.length > NOTES_PAGE_SIZE
      hasPreviousPage.value = currentPage.value > 1
    } catch (error) {
      notesError.value = error instanceof Error ? error.message : 'Failed to load notes.'
      notes.value = []
      hasNextPage.value = false
      hasPreviousPage.value = currentPage.value > 1
    } finally {
      notesLoading.value = false
    }
  }
}

function buildNotesQueryConstraints() {
  const constraints: QueryConstraint[] = []

  if (currentCategory !== 'all') {
    constraints.push(where('category', '==', currentCategory))
  }

  if (currentTag) {
    constraints.push(where('tagSearchTokens', 'array-contains', currentTag.toLowerCase()))
  }

  switch (currentSortBy) {
    case 'latest':
      constraints.push(orderBy('createdAt', 'desc'))
      break
    case 'oldest':
      constraints.push(orderBy('createdAt', 'asc'))
      break
    case 'category':
      constraints.push(orderBy('category', 'asc'))
      constraints.push(orderBy('createdAt', 'desc'))
      break
    case 'modifiedAt':
      constraints.push(orderBy('modifiedAt', 'desc'))
      break
  }

  return constraints
}

function resetPagination(currentPage?: Ref<number>) {
  pageCursors = [null]
  lastVisibleDoc = null

  if (currentPage) {
    currentPage.value = 1
  }
}

function buildHistorySummary(before: Note, after: Omit<Note, 'id'>) {
  const changedFields: string[] = []

  if (before.title !== after.title) {
    changedFields.push('title')
  }

  if (before.content !== after.content) {
    changedFields.push('content')
  }

  if (before.category !== after.category) {
    changedFields.push('category')
  }

  if (before.tags.join(',') !== after.tags.join(',')) {
    changedFields.push('tags')
  }

  if (changedFields.length === 0) {
    return 'No content changes'
  }

  return `Updated ${changedFields.join(', ')}`
}

function buildTagSearchTokens(tags: string[]) {
  const tokens = new Set<string>()

  for (const rawTag of tags) {
    const tag = rawTag.trim().toLowerCase()

    if (!tag) {
      continue
    }

    for (let index = 1; index <= tag.length; index += 1) {
      tokens.add(tag.slice(0, index))
    }
  }

  return [...tokens]
}
