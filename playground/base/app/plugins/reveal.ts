/**
 * `v-reveal` lets an element rise when somebody gets to it, once. The animation itself is in `assets/theme.css`. Only what
 * came in the HTML does so: from page to page there is a view transition, and two motions at once are one too many.
 */
export default defineNuxtPlugin(({ vueApp }) => {
  let observer: IntersectionObserver | undefined
  const look = (entries: IntersectionObserverEntry[]) => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      // What is on the screen at first has played already, before any script. Only what is further down has to wait.
      const isBelow = !isIntersecting && boundingClientRect.top >= innerHeight
      const isWaiting = target.getAttribute('data-reveal') === 'below'
      if (isBelow || (isWaiting && !isIntersecting)) target.setAttribute('data-reveal', 'below')
      else {
        target.setAttribute('data-reveal', '')
        observer?.unobserve(target)
      }
    }
  }
  vueApp.directive<HTMLElement>('reveal', {
    getSSRProps: () => ({ 'data-reveal': '' }),
    mounted: (element) => {
      if (!element.hasAttribute('data-reveal')) return
      observer ??= new IntersectionObserver(look, { rootMargin: '0px 0px -10% 0px' })
      observer.observe(element)
    },
    beforeUnmount: (element) => observer?.unobserve(element)
  })
})
