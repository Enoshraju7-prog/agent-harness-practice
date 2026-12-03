lib/file-tools.mjs:100-120
    read_file: tool('read_file',
      'Read a text file (UTF-8, up to 64 KiB) inside the selected folder. Binary and empty files return a note instead of text.',
      schema({ path: string('Relative file path') }),
      async (root, { path }) => {
        // Backstop only: the beforeTool guardrail in server.mjs normally blocks this call first.
        if (isSecretFileName(path)) throw Error('Blocked: this file may hold secrets. Move it with move_to_confidential.');
        const file = await scopedPath(root, path);
        const stat = await lstat(file);
        if (!stat.isFile()) throw Error('Expected a regular file');
        if (stat.size === 0) return { path, size: 0, note: 'Empty file: judge it by its name and extension.' };
        if (await looksBinary(file)) return { path, size: stat.size, note: 'Binary file: judge it by its name and extension.' };
        if (stat.size > MAX_READ_BYTES) {
          const handle = await open(file, 'r');
          try {
            const buffer = Buffer.alloc(MAX_READ_BYTES);
            await handle.read(buffer, 0, MAX_READ_BYTES, 0);
            return flag({ path, size: stat.size, truncated: true, text: buffer.toString('utf8') });
          } finally { await handle.close(); }
        }
        return flag({ path, size: stat.size, text: await readFile(file, 'utf8') });
      }),
