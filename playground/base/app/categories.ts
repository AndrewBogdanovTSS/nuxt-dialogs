/** The navigation of a shop, as its server could send it. */
import type { RouteLocationRaw } from 'vue-router'

export interface ShopLink { title: string, to: RouteLocationRaw }
export interface Category extends ShopLink { groups: { title: string, links: ShopLink[] }[] }

const kinds = {
  Clothes: ['Dresses', 'Shirts', 'Jackets', 'Trousers', 'Knitwear'],
  Shoes: ['Boots', 'Sneakers', 'Sandals', 'Slippers'],
  Accessories: ['Bags', 'Belts', 'Hats', 'Scarves']
}

export const categories = ['Women', 'Men', 'Kids'].map((title): Category => {
  const category = title.toLowerCase()
  return {
    title,
    to: { query: { category } },
    groups: [
      ...Object.entries(kinds).map(([group, names]) =>
        ({ title: group, links: names.map((name) => ({ title: name, to: { query: { category, kind: name.toLowerCase() } } })) })),
      { title: 'Help', links: [{ title: 'Delivery', to: '/presentations/side-panel' }, { title: 'Sizes', to: '/presentations/none' }] }
    ]
  }
})
