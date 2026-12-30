<script setup lang="ts">
/** The quick shop, which asks a guest who they are before it answers. */
import { LazyNewAccount, LazySignIn } from '#components'

const { account } = defineProps<{ product: { name: string, price: number }, account?: string }>()
const emit = defineEmits<{ resolve: [order: { name: string, size: string, account: string }], dismiss: [] }>()

// On top of the shop, because the guest comes back to it. `once`, because the button can be clicked again while it loads.
const signIn = defineSurface(LazySignIn, { presentation: 'modal', presentationProps: { title: 'Sign in' }, once: true })
// In the place of signing in, because nobody goes back there
const newAccount = defineSurface(LazyNewAccount, { presentation: 'modal', presentationProps: { title: 'New account' }, mode: 'replace' })

const askWho = async () => {
  let asked = signIn.open({
    onRegister: (email) => {
      asked = newAccount.open({ email })
    }
  })
  const answer = await asked
  // Signing in has no answer then. The one that took its place has.
  return answer.status === 'dismissed' && answer.reason === 'replaced' ? asked : answer
}

const buy = async (item: { name: string, size: string }) => {
  if (account) return emit('resolve', { ...item, account })
  const answer = await askWho()
  // Without an answer the shop stays open, and nothing is bought
  if (answer.status === 'resolved') emit('resolve', { ...item, account: answer.value })
}
</script>

<template>
  <QuickShop :product @resolve="buy" @dismiss="emit('dismiss')" />
</template>
