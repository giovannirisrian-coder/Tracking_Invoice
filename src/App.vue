<template>
  <router-view />
  <Toaster
    position="top-center"
    :duration="2500"
    rich-colors
    close-button
    expand
    :toast-options="{
      class: 'app-toast',
      style: { fontFamily: 'inherit' },
    }"
  />
</template>

<script setup>
import { Toaster } from 'vue-sonner'
import 'vue-sonner/style.css'
</script>
