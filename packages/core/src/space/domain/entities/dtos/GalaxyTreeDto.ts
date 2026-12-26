export type GalaxyTreeDto = {
  id: string
  name: string
  slug: string
  position: number
  status: 'published' | 'announced' | 'unpublished'
  planets: {
    id: string
    name: string
    position: number
    stars: {
      id: string
      number: number
      name: string
      slug: string
      isAvailable: boolean
    }[]
  }[]
}
