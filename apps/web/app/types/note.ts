import { NOTE_CATEGORIES } from '../constants/note'

export type NoteCategory = typeof NOTE_CATEGORIES[number]

export type Note = {
    id: string
    title: string
    content: string
    category: NoteCategory
    tags: string[]
    createdByUid: string
    createdByName: string
    createdAt: string
    modifiedAt: string
}

export type CreateNoteInput = {
    title: string
    content: string
    category: NoteCategory
    tags: string[]
}

export type UpdateNoteInput = Partial<CreateNoteInput>

export type NoteSortOptions = 'latest' | 'oldest' | 'category' | 'modifiedAt'