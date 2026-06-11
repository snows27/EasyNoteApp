import type { NoteCategory } from './note'
export type NoteHistoryAction = 'created' | 'modified' | 'deleted'

export type NoteHistory = {
    id: string
    noteId: string
    modifiedByUid: string
    modifiedByName: string
    modifiedAt: string
    action: NoteHistoryAction
    summary?: string
    before: {
        title: string | null
        content: string | null
        category: NoteCategory | null
        tags: string[] | null
    }
    after: {
        title: string | null
        content: string | null
        category: NoteCategory | null
        tags: string[] | null
    }
}
