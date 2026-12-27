/** Nothing here runs: `vue-tsc` checks what a page gets from the auto-imports and from `#components`. */
import { LazyConfirm } from '#components'

const confirm = defineDialog(LazyConfirm)

export const answer = async (): Promise<boolean> => {
  const result = await confirm.open({ message: 'Delete?' })
  // @ts-expect-error it may be dismissed
  void result.value
  if (result.status === 'dismissed') return false
  // @ts-expect-error the value is a boolean
  const wrong: string = result.value
  void wrong
  return result.value
}

// @ts-expect-error `message` is missing
void confirm.open()
// @ts-expect-error the type is wrong
void useDialogs().open(LazyConfirm, { message: 1 })
// @ts-expect-error the value is a boolean
useDialogContext<boolean>().resolve('yes')
