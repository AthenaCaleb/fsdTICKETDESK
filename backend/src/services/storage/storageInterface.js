/**
 * Common interface every storage adapter must implement. Calling code
 * (services/attachmentService.js) only ever talks to this shape, never to
 * a concrete adapter directly - swapping localStorage.js for a future
 * cloudStorage.js (Cloudinary/S3) means changing one import in
 * storage/index.js, nothing else in the codebase.
 *
 * @typedef {Object} StorageAdapter
 * @property {(file: {buffer: Buffer, originalname: string, mimetype: string, size: number}) => Promise<{filename: string, url: string}>} upload
 * @property {(filename: string) => string} getUrl
 * @property {(filename: string) => Promise<void>} delete
 */

export default {};
