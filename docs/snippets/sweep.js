lib/organize.mjs:91-108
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
