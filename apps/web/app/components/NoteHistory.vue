<template>
  <v-card rounded="lg" variant="tonal">
    <v-card-title class="d-flex align-center justify-space-between">
      <span>Note History</span>
      <span class="text-body-2 text-medium-emphasis">{{ totalItems }} record(s)</span>
    </v-card-title>

    <v-card-text>
      <v-progress-linear
        v-if="loading"
        color="primary"
        indeterminate
      />

      <v-alert
        v-else-if="items.length === 0"
        text="No history records found for this note."
        type="info"
        variant="tonal"
      />

      <v-table v-else density="comfortable">
        <thead>
          <tr>
            <th>Modified By</th>
            <th>Action</th>
            <th>Modified At</th>
            <th>Summary</th>
            <th>Changes</th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="item in items" :key="item.id">
            <td>{{ item.modifiedByName }}</td>
            <td>
              <v-chip size="small" variant="outlined">{{ item.action }}</v-chip>
            </td>
            <td>{{ formatDate(item.modifiedAt) }}</td>
            <td>{{ item.summary ?? '-' }}</td>
            <td>
              <div class="text-body-2">{{ describeChanges(item) }}</div>
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card-text>

    <v-card-actions class="justify-space-between px-4 pb-4">
      <div class="text-body-2 text-medium-emphasis">
        Page {{ page }}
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
import type { NoteHistory } from '@/types/note-history'

const props = defineProps<{
  hasNextPage: boolean
  hasPreviousPage: boolean
  items: NoteHistory[]
  loading: boolean
  page: number
  pageSize: number
  totalItems: number
}>()

const emit = defineEmits<{
  'next-page': []
  'previous-page': []
}>()

function formatDate(value: string) {
  return new Date(value).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function describeChanges(item: NoteHistory) {
  if (item.action === 'created') {
    return 'Initial version of the note.'
  }

  const changes: string[] = []

  if (item.before.title !== item.after.title) {
    changes.push(`Title: "${item.before.title ?? '-'}" -> "${item.after.title ?? '-'}"`)
  }

  if (item.before.content !== item.after.content) {
    changes.push('Content updated')
  }

  if (item.before.category !== item.after.category) {
    changes.push(`Category: ${item.before.category ?? '-'} -> ${item.after.category ?? '-'}`)
  }

  const beforeTags = item.before.tags ?? []
  const afterTags = item.after.tags ?? []

  if (beforeTags.join(',') !== afterTags.join(',')) {
    changes.push(`Tags: ${beforeTags.join(', ') || '-'} -> ${afterTags.join(', ') || '-'}`)
  }

  return changes.join(' | ') || 'No field-level difference captured.'
}
</script>
