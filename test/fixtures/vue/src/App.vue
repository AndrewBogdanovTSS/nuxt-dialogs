<script setup lang="ts">
import { defineSurface, SurfaceHost, useSurfaces } from 'vue-hoverboard'
import { RouterLink, RouterView } from 'vue-router'
import MegaMenu from './components/MegaMenu.vue'

const menu = defineSurface(MegaMenu, { presentation: false, closeOnNavigation: false })
const items = ['/shoes', '/hats']
const { open, stack } = useSurfaces()
</script>

<template>
  <header>
    <button id="menu" @click="menu.open({ items })">Menu</button>
    <button id="by-name" @click="open('quickShop', { question: 'By name?' })">Ask by name</button>
    <SurfaceHost :surface="menu" :props="{ items }" keep-mounted />
    <RouterLink v-for="to in ['/', '/shop', '/shop?product=1&color=red']" :key="to" :to="to">{{ to }}</RouterLink>
    <span id="count">{{ stack.length }} open</span>
  </header>
  <RouterView />
</template>
