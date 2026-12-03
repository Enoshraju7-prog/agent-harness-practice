lib/organize.mjs:46-89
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
