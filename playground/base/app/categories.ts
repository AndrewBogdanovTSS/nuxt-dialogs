/** The navigation of a shop, as its server could send it. */
import type { RouteLocationRaw } from 'vue-router'

export interface ShopLink { title: string, to: RouteLocationRaw }
export interface Category extends ShopLink { groups: { title: string, links: ShopLink[] }[] }

const kinds = {
  Women: {
    Clothes: ['Dresses', 'Blouses', 'Skirts', 'Jackets', 'Knitwear'],
    Shoes: ['Boots', 'Heels', 'Sandals', 'Flats'],
    Accessories: ['Bags', 'Hats', 'Scarves', 'Jewellery']
  },
  Men: {
    Clothes: ['Shirts', 'Suits', 'Jeans', 'Coats'],
    Shoes: ['Boots', 'Loafers', 'Sneakers'],
    Accessories: ['Ties', 'Belts', 'Watches', 'Wallets']
  },
  Kids: {
    Clothes: ['Rompers', 'Hoodies', 'Raincoats', 'Pyjamas', 'Costumes'],
    Shoes: ['Boots', 'Trainers', 'Slippers'],
    Accessories: ['Backpacks', 'Mittens', 'Caps']
  }
}

export const categories = Object.entries(kinds).map(([title, own]): Category => {
  const category = title.toLowerCase()
  return {
    title,
    to: { query: { category } },
    groups: [
      ...Object.entries(own).map(([group, names]) =>
        ({ title: group, links: names.map((name) => ({ title: name, to: { query: { category, kind: name.toLowerCase() } } })) })),
      { title: 'Help', links: [{ title: 'Delivery', to: '/presentations/side-panel' }, { title: 'Sizes', to: '/presentations/none' }] }
    ]
  }
})
