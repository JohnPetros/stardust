export type FileStorageFolderPathValue =
  | 'images/story'
  | 'audios/story'
  | 'images/planets'
  | 'images/rockets'
  | 'images/avatars'
  | 'images/achievements'
  | 'images/rankings'
  | 'images/insignias'
  | 'images/feedback-reports'
  | `images/feedback-messages/${string}/${string}`
  | 'database-backups'
  | 'lotties/galaxies'
  | 'lotties/story'
  | 'videos/planets'
  | 'videos/galaxies'

export type FileStorageFolderPathName =
  | 'story'
  | 'rockets'
  | 'avatars'
  | 'planets'
  | 'achievements'
  | 'rankings'
  | 'database-backups'
  | 'feedback-reports'
  | 'insignias'

export type FileFileStorageFolderPathName = FileStorageFolderPathValue
