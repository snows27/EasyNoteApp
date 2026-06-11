<template>
  <v-card rounded="lg" variant="tonal">
    <v-card-title>{{ isEditing ? 'Edit Note' : 'Create Note' }}</v-card-title>
    <v-card-text>
      <v-row>
        <v-col cols="12">
          <v-text-field
            label="Title"
            :model-value="modelValue.title"
            variant="outlined"
            @update:model-value="updateField('title', $event)"
          />
        </v-col>

        <v-col cols="12">
          <v-textarea
            label="Content"
            :model-value="modelValue.content"
            rows="5"
            variant="outlined"
            @update:model-value="updateField('content', $event)"
          />
        </v-col>

        <v-col cols="12" md="6">
          <v-select
            label="Category"
            :items="NOTE_CATEGORIES"
            :model-value="modelValue.category"
            variant="outlined"
            @update:model-value="updateCategory"
          />
        </v-col>

        <v-col cols="12" md="6">
          <v-combobox
            chips
            closable-chips
            multiple
            label="Tags"
            :model-value="modelValue.tags"
            variant="outlined"
            @update:model-value="updateTags"
          />
        </v-col>
      </v-row>
    </v-card-text>

    <v-card-actions class="px-4 pb-4">
      <v-btn
        v-if="isEditing"
        variant="text"
        @click="emit('cancel')"
      >
        Cancel
      </v-btn>
      <v-spacer />
      <v-btn
        color="primary"
        :loading="submitting"
        @click="emit('submit')"
      >
        {{ isEditing ? 'Save Changes' : 'Create Note' }}
      </v-btn>
    </v-card-actions>
  </v-card>
</template>

<script setup lang="ts">
import { NOTE_CATEGORIES } from '@/constants/note'
import type { CreateNoteInput, NoteCategory } from '@/types/note'

const props = defineProps<{
  isEditing: boolean
  modelValue: CreateNoteInput
  submitting: boolean
}>()

const emit = defineEmits<{
  cancel: []
  'update:modelValue': [value: CreateNoteInput]
  submit: []
}>()

function updateField(field: 'title' | 'content', value: string | null) {
  emit('update:modelValue', {
    ...props.modelValue,
    [field]: value ?? '',
  })
}

function updateCategory(value: NoteCategory | null) {
  if (!value) {
    return
  }

  emit('update:modelValue', {
    ...props.modelValue,
    category: value,
  })
}

function updateTags(value: string[] | null) {
  emit('update:modelValue', {
    ...props.modelValue,
    tags: (value ?? []).map((tag) => tag.trim()).filter(Boolean),
  })
}
</script>
