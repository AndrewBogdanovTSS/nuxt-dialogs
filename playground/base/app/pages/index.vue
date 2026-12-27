<template>
  <main class="mx-auto w-full max-w-4xl p-6 lg:p-10">
    <h1 class="text-3xl font-semibold">
      vue-hoverboard
    </h1>
    <p class="mt-4 max-w-2xl leading-relaxed">
      Every surface above your page, for Vue and Nuxt: modals, panels, banners, menus. <code>open()</code> returns a promise with the answer,
      and your own components decide how it looks.
    </p>
    <h2 class="mt-10 text-xl font-semibold">
      One form on two screens
    </h2>
    <ul class="mt-3 grid gap-4 md:grid-cols-2">
      <li class="rounded-md border border-slate-200 bg-white p-4">
        <NuxtLink to="/one-component" class="font-medium text-teal-800 underline">
          One component
        </NuxtLink>
        <p class="mt-1">
          Its CSS follows the width, also while it is open.
        </p>
      </li>
      <li class="rounded-md border border-slate-200 bg-white p-4">
        <NuxtLink to="/independent" class="font-medium text-teal-800 underline">
          Independent components
        </NuxtLink>
        <p class="mt-1">
          The width chooses one when the dialog opens, and it stays.
        </p>
      </li>
    </ul>
  </main>
</template>
