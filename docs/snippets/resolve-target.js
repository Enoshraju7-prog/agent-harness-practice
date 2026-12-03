lib/organize.mjs:9-27
const PROTECTED = new Set(['node_modules', 'lib', 'public']);

export async function resolveTarget(projectRoot, input) {
  const name = String(input ?? '').trim();
  if (!name) throw Error('Enter a folder name, e.g. test_downloads/');
  const target = resolve(projectRoot, name);
  const rel = relative(projectRoot, target);
  if (!rel || rel.startsWith('..') || resolve(projectRoot, rel) !== target)
    throw Error(`Choose a folder inside ${basename(projectRoot)}/ (for example test_downloads/)`);
  const parts = rel.split(sep);
  if (parts.some(part => part.startsWith('.') || part.startsWith('backup_') || PROTECTED.has(part)))
    throw Error(`"${rel}" is a protected folder`);
  const stat = await lstat(target).catch(() => null);
  if (!stat) throw Error(`Folder "${rel}" does not exist`);
  if (stat.isSymbolicLink() || !stat.isDirectory()) throw Error(`"${rel}" is not a folder`);
  const real = await realpath(target);
  if (real !== target) throw Error(`"${rel}" resolves somewhere else`);
  return { root: real, label: rel.split(sep).join('/') + '/' };
}
