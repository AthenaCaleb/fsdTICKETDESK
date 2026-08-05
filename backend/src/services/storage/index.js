// Single point of adapter selection. Everything else in the codebase
// imports storage from here, never from a concrete adapter file directly -
// this is the one line that would change to move from local disk to
// Cloudinary/S3 (e.g. `export * from './cloudStorage.js'`).
export * from './localStorage.js';
