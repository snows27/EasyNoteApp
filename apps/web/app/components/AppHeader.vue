<template>
  <v-app-bar class="px-2" flat>
    <v-app-bar-title class="font-weight-bold">
      Note Easy
    </v-app-bar-title>

    <div class="d-flex align-center ga-3">
      <span class="text-body-2 text-medium-emphasis">
        {{ isAuthenticated ? `Signed in as ${currentUserName}` : 'Guest mode' }}
      </span>

      <v-btn
        v-if="isAuthenticated"
        color="primary"
        :loading="authPending"
        variant="outlined"
        @click="emit('logout')"
      >
        Logout
      </v-btn>

      <v-btn
        v-else
        color="primary"
        :loading="authPending"
        variant="flat"
        @click="emit('login')"
      >
        Sign in with Google
      </v-btn>
    </div>
  </v-app-bar>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  authPending?: boolean
  isAuthenticated: boolean
  currentUserName?: string | null
}>(), {
  authPending: false,
  currentUserName: null,
})

const emit = defineEmits<{
  login: []
  logout: []
}>()
</script>
