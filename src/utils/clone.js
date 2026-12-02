/**
 * Cloning utilities for metalsmith-sectioned-blog-pagination
 */

/**
 * Deep clone an object/array
 * @param {*} obj - Object to clone
 * @returns {*} Cloned object
 */
export function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }

  // A Buffer has to stay a Buffer. Copied key by key, the page's contents
  // would turn into a plain object that no later plugin can read.
  if (Buffer.isBuffer(obj)) {
    return Buffer.from(obj);
  }

  if (obj instanceof Date) {
    return new Date(obj.getTime());
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => deepClone(item));
  }

  const clonedObj = {};
  for (const key in obj) {
    if (Object.hasOwn(obj, key)) {
      clonedObj[key] = deepClone(obj[key]);
    }
  }

  return clonedObj;
}
