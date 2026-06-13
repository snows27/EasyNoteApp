<template>
  <v-card rounded="lg" variant="tonal">
    <v-card-title class="d-flex align-center justify-space-between">
      <span>Notes</span>
      <span class="text-body-2 text-medium-emphasis">{{ notes.length }} item(s)</span>
    </v-card-title>

    <v-card-text>
      <v-progress-linear
        v-if="loading"
        color="primary"
        indeterminate
      />

      <v-alert
        v-else-if="notes.length === 0"
        text="No notes match the current filter."
        type="info"
        variant="tonal"
      />

      <v-table v-else density="comfortable">
        <thead>
          <tr>
            <th>Title</th>
            <th>Content</th>
            <th>Category</th>
            <th>Created By</th>
            <th>Created At</th>
            <th>Modified At</th>
            <th>Tags</th>
            <th class="text-right">Actions</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="note in notes" :key="note.id">
            <td>
              <div class="font-weight-medium">{{ note.title }}</div>
            </td>
            <td>
              <div class="text-body-2 text-medium-emphasis">{{ note.content }}</div>
            </td>
            <td>
              <v-chip size="small" variant="outlined">{{ note.category }}</v-chip>
            </td>
            <td>{{ note.createdByName }}</td>
            <td>{{ formatDate(note.createdAt) }}</td>
            <td>{{ formatDate(note.modifiedAt) }}</td>
            <td>
              <div class="d-flex flex-wrap ga-1">
                <v-chip
                  v-for="tag in note.tags"
                  :key="`${note.id}-${tag}`"
                  size="x-small"
                  variant="tonal"
                >
                  #{{ tag }}
                </v-chip>
              </div>
            </td>
            <td class="text-right">
              <v-btn
                v-if="note.createdByUid === currentUserUid"
                color="secondary"
                size="small"
                variant="text"
                @click="emit('edit-note', note.id)"
              >
                Edit
              </v-btn>
              <v-btn
                color="primary"
                size="small"
                variant="text"
                @click="emit('view-history', note.id)"
              >
                View History
              </v-btn>
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card-text>

    <v-card-actions class="justify-space-between px-4 pb-4">
      <div class="text-body-2 text-medium-emphasis">
        Page {{ currentPage }}
      </div>

      <div class="d-flex ga-2">
        <v-btn
          :disabled="!hasPreviousPage || loading"
          variant="text"
          @click="emit('previous-page')"
        >
          Previous
        </v-btn>

        <v-btn
          :disabled="!hasNextPage || loading"
          color="primary"
          variant="text"
          @click="emit('next-page')"
        >
          Next
        </v-btn>
      </div>
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import type { Note } from '@/types/note'

defineProps<{
  currentPage: number
  currentUserUid: string | null
  hasNextPage: boolean
  hasPreviousPage: boolean
  notes: Note[]
  loading: boolean
}>()

const emit = defineEmits<{
  'edit-note': [noteId: string]
  'next-page': []
  'previous-page': []
  'view-history': [noteId: string]
}>()

function formatDate(value: string) {
  return new Date(value).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}
</script>
