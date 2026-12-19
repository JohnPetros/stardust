import { FileStorageFolderPath } from '../FileStorageFolderPath'

describe('FileStorageFolderPath Structure', () => {
  it('should create the galaxies lotties folder path', () => {
    expect(FileStorageFolderPath.createAsLottiesGalaxies().value).toBe('lotties/galaxies')
    expect(FileStorageFolderPath.create('lotties/galaxies').value).toBe(
      'lotties/galaxies',
    )
  })

  it('should create the story lotties folder path', () => {
    expect(FileStorageFolderPath.createAsLottiesStory().value).toBe('lotties/story')
    expect(FileStorageFolderPath.create('lotties/story').value).toBe('lotties/story')
    expect(FileStorageFolderPath.createAsLottiesStory().isStory.isFalse).toBe(true)
  })

  it('should create the catalog videos folder paths', () => {
    expect(FileStorageFolderPath.createAsVideosPlanets().value).toBe('videos/planets')
    expect(FileStorageFolderPath.createAsVideosGalaxies().value).toBe('videos/galaxies')
    expect(FileStorageFolderPath.create('videos/planets').value).toBe('videos/planets')
    expect(FileStorageFolderPath.create('videos/galaxies').value).toBe('videos/galaxies')
  })

  it('should keep creating the existing folder paths', () => {
    expect(FileStorageFolderPath.createAsImagesRockets().value).toBe('images/rockets')
    expect(FileStorageFolderPath.createAsDatabaseBackups().value).toBe('database-backups')
  })

  it('should resolve legacy folder names to the current folder paths', () => {
    expect(FileStorageFolderPath.create('rockets').value).toBe('images/rockets')
  })

  it('should throw when the folder path is not valid', () => {
    expect(() => FileStorageFolderPath.create('lotties/unknown')).toThrow()
    expect(() => FileStorageFolderPath.create('galaxies')).toThrow()
  })
})
