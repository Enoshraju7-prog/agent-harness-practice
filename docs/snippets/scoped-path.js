lib/file-tools.mjs:24-48
export async function scopedPath(root, value, { missingLeaf = false } = {}) {
  if (typeof value !== 'string' || !value || value.includes('\0') ||
      isAbsolute(value) || /^[A-Za-z]:/.test(value) || value.includes('\\'))
    throw Error('Use a relative path inside the selected folder');
  const cleaned = value.replace(/\/+$/, '') || '.';
  if (cleaned.split('/').some(part => part === '..' || part === ''))
    throw Error('Use a relative path inside the selected folder');
  const path = resolve(root, cleaned);
  const rel = relative(root, path);
  if (rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel)) throw Error('Outside the selected folder');
  const parts = rel ? rel.split(sep) : [];
  let current = root;
  for (let i = 0; i < parts.length; i++) {
    current = join(current, parts[i]);
    try {
      const stat = await lstat(current);
      if (stat.isSymbolicLink()) throw Error('Symlinks are not allowed');
      if (i < parts.length - 1 && !stat.isDirectory()) throw Error('Parent is not a directory');
    } catch (error) {
      if (error.code === 'ENOENT' && missingLeaf && i === parts.length - 1) return path;
      throw error;
    }
  }
  return path;
}
