import type { Access, CollectionConfig } from 'payload'
import { staffOnly } from '../access/roles'
import { ebayPhotoEndpoint } from '../endpoints/ebay'

/**
 * Public: one file by its address, and photos inside a page (the site reads them through the local API).
 * Not public: the list of all files at /api/media, which also shows photos of parts that are not on the site yet.
 * With S3 the storage plugin looks the file up once more with the visitor's rights, so the file address itself
 * (/api/media/file/:filename) has to pass too, not only isReadingStaticFile.
 */
const fileOrPage: Access = ({ req, isReadingStaticFile }) =>
  Boolean(req.user) || Boolean(isReadingStaticFile) || Boolean(req.routeParams?.filename) || req.payloadAPI !== 'REST'

export const Media: CollectionConfig = {
  slug: 'media',
  admin: { group: 'Stock', description: 'All photos and files. Upload here or straight from a part, car or service.' },
  endpoints: [ebayPhotoEndpoint],
  access: { read: fileOrPage, create: staffOnly, update: staffOnly, delete: staffOnly },
  fields: [{ name: 'alt', type: 'text', required: true, localized: true }],
  upload: {
    // No SVG: it can carry scripts and would run on our own domain
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic', 'image/heif', 'image/gif'],
    imageSizes: [
      { name: 'thumb', width: 400, height: 300, position: 'centre' },
      { name: 'card', width: 800 },
      { name: 'hero', width: 1600 },
    ],
    adminThumbnail: 'thumb',
    formatOptions: { format: 'webp', options: { quality: 82 } },
  },
}
