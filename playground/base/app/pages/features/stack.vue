<script setup lang="ts">
import { LazyQuickShopForGuests } from '#components'
import newAccount from '../../components/NewAccount.vue?raw&highlight'
import shopForGuests from '../../components/QuickShopForGuests.vue?raw&highlight'
import signIn from '../../components/SignIn.vue?raw&highlight'
import source from './stack.vue?raw&highlight'

const product = { name: 'Linen shirt', price: 49 }
const shop = defineSurface(LazyQuickShopForGuests, { presentation: 'modal', presentationProps: { title: 'Quick shop' } })
/** None for a guest. */
const account = ref<string>()
const { stack } = useSurfaces()
const { result, show } = useResult()

const buy = async () => {
  const answer = shop.open({ product, account: account.value })
  void show(answer)
  const order = await answer
  if (order.status === 'resolved') account.value = order.value.account
}
</script>

<template>
  <ExamplePage
    title="Stack" :result
    :sources="{ 'stack.vue': source, 'QuickShopForGuests.vue': shopForGuests, 'SignIn.vue': signIn, 'NewAccount.vue': newAccount }"
  >
    <p>
      The quick shop asks a guest to sign in. That surface stands on top of it, with the mode <code>stack</code>, because the guest comes
      back: the purchase goes on with the size that they chose. Nobody goes back from a new account to signing in, so that one
      has the mode <code>replace</code>, and below it is still the quick shop.
    </p>
    <p>
      You are <strong>{{ account ?? 'a guest' }}</strong>. Whoever closes a form without an answer has bought nothing, because the code looks
      at <code>status</code>.
    </p>
    <div class="flex flex-wrap gap-3">
      <button class="button-main" @click="buy">
        Buy a shirt
      </button>
      <button v-if="account" class="button" @click="account = undefined">
        Sign out
      </button>
    </div>
    <p>
      <code>useSurfaces().stack</code> is what is open now, from the bottom to the top. Escape and <code>closeTop()</code> close the top one,
      and <code>closeAll()</code> closes them all:
    </p>
    <ol class="list-decimal pl-6">
      <li v-for="entry in stack" :key="entry.level">
        {{ entry.content.presentation?.props?.title }}, level {{ entry.level }}{{ entry.isTop ? ', the top one' : '' }}
      </li>
      <li v-if="stack.length === 0" class="list-none">
        Nothing
      </li>
    </ol>
  </ExamplePage>
</template>
