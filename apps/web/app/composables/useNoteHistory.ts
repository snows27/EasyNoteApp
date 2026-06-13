import { collection, doc, getDoc, getDocs, limit, orderBy, query, startAfter } from 'firebase/firestore'
import type { DocumentData, QueryConstraint, QueryDocumentSnapshot } from 'firebase/firestore'
import type { Ref } from 'vue'
import { HISTORY_PAGE_SIZE } from '@/constants/note'
import type { Note } from '@/types/note'
import type { NoteHistory } from '@/types/note-history'

let pageCursors: Array<QueryDocumentSnapshot<DocumentData> | null> = [null]
let lastVisibleDoc: QueryDocumentSnapshot<DocumentData> | null = null
let currentNoteId = ''

export function useNoteHistory() {
  const { firestore } = useFirebase()

  const note = ref<Note | null>(null)
  const historyEntries = ref<NoteHistory[]>([])
  const historyLoading = ref(false)
  const historyError = ref<string | null>(null)
  const currentPage = ref(1)
  const hasNextPage = ref(false)
  const hasPreviousPage = ref(false)

  async function loadNoteHistory(noteId: string) {
    if (currentNoteId !== noteId) {
      currentNoteId = noteId
      resetPagination(currentPage)
      await loadNote(noteId)
    }

    await fetchHistoryPage()
  }

  async function goToNextPage() {
    if (!hasNextPage.value || !lastVisibleDoc) {
      return
    }

    pageCursors[currentPage.value] = lastVisibleDoc
    currentPage.value += 1
    hasPreviousPage.value = currentPage.value > 1
    await fetchHistoryPage()
  }

  async function goToPreviousPage() {
    if (currentPage.value <= 1) {
      return
    }

    currentPage.value -= 1
    hasPreviousPage.value = currentPage.value > 1
    await fetchHistoryPage()
  }

  return {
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
  }

  async function loadNote(noteId: string) {
    const noteRef = doc(firestore, 'notes', noteId)
    const noteSnapshot = await getDoc(noteRef)

    note.value = noteSnapshot.exists()
      ? { id: noteSnapshot.id, ...(noteSnapshot.data() as Omit<Note, 'id'>) }
      : null
  }

  async function fetchHistoryPage() {
    historyLoading.value = true
    historyError.value = null

    try {
      const constraints: QueryConstraint[] = [orderBy('modifiedAt', 'desc')]
      const cursor = pageCursors[currentPage.value - 1]

      if (cursor) {
        constraints.push(startAfter(cursor))
      }

      constraints.push(limit(HISTORY_PAGE_SIZE + 1))

      const historyQuery = query(
        collection(firestore, 'notes', currentNoteId, 'history'),
        ...constraints,
      )
      const historySnapshot = await getDocs(historyQuery)
      const docs = historySnapshot.docs
      const visibleDocs = docs.slice(0, HISTORY_PAGE_SIZE)

      historyEntries.value = visibleDocs.map((entry) => ({
        id: entry.id,
        ...(entry.data() as Omit<NoteHistory, 'id'>),
      }))

      lastVisibleDoc = visibleDocs.at(-1) ?? null
      hasNextPage.value = docs.length > HISTORY_PAGE_SIZE
      hasPreviousPage.value = currentPage.value > 1
    } catch (error) {
      historyError.value = error instanceof Error ? error.message : 'Failed to load note history.'
      historyEntries.value = []
      hasNextPage.value = false
      hasPreviousPage.value = currentPage.value > 1
    } finally {
      historyLoading.value = false
    }
  }
}

function resetPagination(currentPage: Ref<number>) {
  pageCursors = [null]
  lastVisibleDoc = null
  currentPage.value = 1
}
