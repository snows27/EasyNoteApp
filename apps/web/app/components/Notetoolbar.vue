<template>
  <v-card class="mb-4" rounded="lg" variant="tonal">
    <v-card-text>
      <v-row>
        <v-col cols="12" md="6">
          <v-select
            label="Sort notes"
            :items="sortOptionItems"
            item-title="title"
            item-value="value"
            :model-value="sortBy"
            variant="outlined"
            @update:model-value="onSortChange"
          />
        </v-col>

        <v-col cols="12" md="6">
          <v-select
            label="Filter by category"
            :items="categoryItems"
            item-title="title"
            item-value="value"
            :model-value="selectedCategory"
            variant="outlined"
            @update:model-value="onCategoryChange"
          />
        </v-col>
      </v-row>
    </v-card-text>
  </v-card>
</template>

<script setup lang="ts">
import { NOTE_CATEGORIES, NOTE_SORT_OPTIONS } from '@/constants/note'
import type { NoteCategory, NoteSortOptions } from '@/types/note'

type NoteToolbarCategory = NoteCategory | 'all'

defineProps<{
  sortBy: NoteSortOptions
  selectedCategory: NoteToolbarCategory
}>()

const emit = defineEmits<{
  'update:sortBy': [value: NoteSortOptions]
  'update:selectedCategory': [value: NoteToolbarCategory]
}>()

const sortOptionItems = NOTE_SORT_OPTIONS.map((value) => ({
  title: formatSortOptionLabel(value),
  value,
}))

const categoryItems = [
  { title: 'All categories', value: 'all' as const },
  ...NOTE_CATEGORIES.map((value) => ({
    title: formatCategoryLabel(value),
    value,
  })),
]

function onSortChange(value: NoteSortOptions | null) {
  if (!value) {
    return
  }

  emit('update:sortBy', value)
}

function onCategoryChange(value: NoteToolbarCategory | null) {
  if (!value) {
    return
  }

  emit('update:selectedCategory', value)
}

function formatSortOptionLabel(value: NoteSortOptions) {
  switch (value) {
    case 'latest':
      return 'Latest first'
    case 'oldest':
      return 'Oldest first'
    case 'category':
      return 'Category'
    case 'modifiedAt':
      return 'Recently modified'
  }
}

function formatCategoryLabel(value: NoteCategory) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
</script>
