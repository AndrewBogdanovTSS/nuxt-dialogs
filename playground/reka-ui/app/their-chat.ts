/**
 * Stands in for the script of somebody else, such as a chat or a cookie banner. It knows nothing of Vue and of the
 * surfaces: it puts its element into `body`, above everything else.
 */
export const toggleTheirChat = () => {
  const before = document.querySelector('.their-chat')
  if (before) return before.remove()

  const chat = document.createElement('section')
  chat.className = 'their-chat'
  chat.ariaLabel = 'Chat'
  chat.style.cssText = 'position: fixed; right: 16px; bottom: 16px; z-index: 999; width: 260px; padding: 16px; border-radius: 12px; background: #1e3a8a; color: #fff;'
  chat.innerHTML = `
    <p>How can we help?</p>
    <form style="display: flex; gap: 8px; margin-top: 8px;">
      <input name="question" aria-label="Your question" style="min-width: 0; flex: 1; padding: 4px 8px; border-radius: 6px; background: #fff; color: #171717;">
      <button style="cursor: pointer; text-decoration: underline;">Send</button>
    </form>`
  chat.querySelector('form')?.addEventListener('submit', (event) => {
    event.preventDefault()
    const [text, question] = [chat.querySelector('p'), chat.querySelector('input')]
    if (text && question) text.textContent = `You asked: ${question.value}`
  })
  document.body.append(chat)
}
