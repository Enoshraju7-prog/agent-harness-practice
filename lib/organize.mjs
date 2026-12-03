// Deterministic steps the app runs itself (no LLM involved):
//   1. resolveTarget  - only folders inside this project are allowed
//   2. flatten        - move every nested file to the root, then remove empty folders
//   3. sweepLeftovers - after the agent, anything still at the root goes into "Other/"
import { lstat, mkdir, readdir, realpath, rename, rmdir, unlink } from 'node:fs/promises';
import { extname, basename, join, relative, resolve, sep } from 'node:path';

// Folders the organizer must never touch, even though they sit in the project.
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

async function exists(path) {
  return lstat(path).then(() => true, () => false);
}

// "notes.txt" -> "notes (2).txt" if the name is taken.
export async function freeName(dir, name) {
  if (!(await exists(join(dir, name)))) return name;
  const ext = extname(name);
  const stem = ext && ext !== name ? name.slice(0, -ext.length) : name;
  for (let i = 2; ; i++) {
    const candidate = `${stem} (${i})${ext}`;
    if (!(await exists(join(dir, candidate)))) return candidate;
  }
}

const posix = p => p.split(sep).join('/');

export async function flatten(root, emit) {
  const subdirs = [];
  const nestedFiles = [];
  async function walk(dir) {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isSymbolicLink()) {
        emit({ action: 'skip', detail: `${posix(relative(root, full))} (symlink left in place)` });
      } else if (entry.isDirectory()) {
        subdirs.push(full);
        await walk(full);
      } else if (dir !== root) {
        nestedFiles.push(full);
      }
    }
  }
  await walk(root);

  let moved = 0;
  for (const file of nestedFiles) {
    if (basename(file) === '.DS_Store') { // macOS Finder metadata, recreated automatically
      await unlink(file);
      continue;
    }
    const name = await freeName(root, basename(file));
    await rename(file, join(root, name));
    moved++;
    emit({ action: 'move', detail: `${posix(relative(root, file))} → ${name}` });
  }

  let removed = 0;
  // Deepest folders first so parents are empty by the time we reach them.
  for (const dir of subdirs.sort((a, b) => b.length - a.length)) {
    try {
      await unlink(join(dir, '.DS_Store')).catch(() => {});
      await rmdir(dir);
      removed++;
      emit({ action: 'rmdir', detail: `${posix(relative(root, dir))}/` });
    } catch (error) {
      emit({ action: 'skip', detail: `${posix(relative(root, dir))}/ not removed (${error.code ?? error.message})` });
    }
  }
  return { moved, removed };
}

export async function sweepLeftovers(root, emit, folderName = 'Other') {
  const leftovers = (await readdir(root, { withFileTypes: true }))
    .filter(e => e.isFile() && e.name !== '.DS_Store');
  if (!leftovers.length) return { swept: 0 };
  let folder = folderName;
  const stat = await lstat(join(root, folder)).catch(() => null);
  if (stat && !stat.isDirectory()) folder = await freeName(root, folderName);
  if (!stat || !stat.isDirectory()) {
    await mkdir(join(root, folder));
    emit({ action: 'mkdir', detail: `${folder}/` });
  }
  for (const entry of leftovers) {
    const name = await freeName(join(root, folder), entry.name);
    await rename(join(root, entry.name), join(root, folder, name));
    emit({ action: 'move', detail: `${entry.name} → ${folder}/${name}` });
  }
  return { swept: leftovers.length };
}

export async function folderTree(root) {
  const looseFiles = [];
  const folders = [];
  for (const entry of (await readdir(root, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name === '.DS_Store') continue;
    if (entry.isDirectory()) {
      const files = (await readdir(join(root, entry.name), { recursive: true, withFileTypes: true }))
        .filter(e => !e.isDirectory() && e.name !== '.DS_Store')
        .map(e => posix(relative(join(root, entry.name), join(e.parentPath ?? e.path, e.name))))
        .sort();
      folders.push({ name: entry.name, files });
    } else {
      looseFiles.push(entry.name);
    }
  }
  return { folders, looseFiles };
}
