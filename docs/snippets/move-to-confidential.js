lib/file-tools.mjs:161-175
    move_to_confidential: tool('move_to_confidential',
      `Move a confidential file (one that may hold secrets or API keys) into ${CONFIDENTIAL}/, creating that folder if needed. The user must approve each call.`,
      schema({ path: string('Relative path of the file, e.g. ".env"') }),
      async (root, { path }) => {
        const source = await scopedPath(root, path);
        if (!(await lstat(source)).isFile()) throw Error('Expected a regular file');
        const folder = join(root, CONFIDENTIAL);
        const stat = await lstat(folder).catch(() => null);
        if (stat && !stat.isDirectory()) throw Error(`${CONFIDENTIAL} exists but is not a folder`);
        if (!stat) await mkdir(folder);
        await link(source, join(folder, basename(source)));
        try { await unlink(source); }
        catch { return { completed: false, message: 'Copied but could not remove the original.' }; }
        return { moved: { from: path, to: `${CONFIDENTIAL}/${basename(source)}` } };
      }),
