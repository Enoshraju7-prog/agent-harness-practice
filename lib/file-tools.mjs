// The five tools the agent is allowed to use. Every path the model sends is
// checked against the folder currently being organized: no absolute paths,
// no "..", no symlinks, and the session workspace must match that folder.
// This is application-level scope, not an OS sandbox.
import { lstat, realpath, readdir, readFile, mkdir, rmdir, link, unlink, open } from 'node:fs/promises';
import { basename, isAbsolute, join, resolve, relative, sep } from 'node:path';
import { isSecretFileName, findApiKeys } from './secrets.mjs';

export const CONFIDENTIAL = 'Confidential';

const MAX_READ_BYTES = 64 * 1024;

// Mark files that contain API keys. The keys themselves are removed from this
// result by the SDK's toolResults guardrail before the LLM sees it.
function flag(result) {
  const keys = findApiKeys(result.text);
  if (!keys) return result;
  return { confidential: true, apiKeysFound: keys,
    note: `CONFIDENTIAL: this file contains ${keys} API key(s), redacted below. Move it with move_to_confidential.`, ...result };
}

const inConfidential = path => String(path).replace(/^\.\//, '').split('/')[0].toLowerCase() === CONFIDENTIAL.toLowerCase();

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

async function looksBinary(file) {
  const handle = await open(file, 'r');
  try {
    const buffer = Buffer.alloc(4096);
    const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
    return buffer.subarray(0, bytesRead).includes(0);
  } finally {
    await handle.close();
  }
}

// getRoot() returns the canonical folder of the run in progress (or null).
// onActivity() receives start/finish records for the UI's tool-call list.
export function fileTools({ getRoot, onActivity = () => {} }) {
  const schema = properties => ({ type: 'object', properties,
    required: Object.keys(properties), additionalProperties: false });
  const string = description => ({ type: 'string', description });

  const tool = (name, description, inputSchema, run) => ({ description, inputSchema,
    async execute(args, context) {
      context.signal.throwIfAborted();
      const root = getRoot();
      if (!root) throw Error('No organize run is active');
      if (await realpath(context.workspace) !== root) throw Error('Wrong workspace');
      const ids = { sessionId: context.sessionId, turnId: context.turnId, callId: context.callId };
      const started = Date.now();
      onActivity({ ...ids, phase: 'start', name, args });
      try {
        const result = await run(root, args);
        onActivity({ ...ids, phase: 'ok', name, args, result, ms: Date.now() - started });
        return result;
      } catch (error) {
        onActivity({ ...ids, phase: 'error', name, args, error: error.message, ms: Date.now() - started });
        throw error;
      }
    },
  });

  return { namespace: 'files', tools: {
    list_directory: tool('list_directory',
      'List the entries of one directory inside the selected folder. Use "." for the folder root.',
      schema({ path: string('Relative directory path, "." for the root') }),
      async (root, { path }) => {
        const entries = await readdir(await scopedPath(root, path), { withFileTypes: true });
        if (entries.length > 500) throw Error('Directory has too many entries');
        return entries
          .filter(e => !e.isSymbolicLink() && e.name !== '.DS_Store')
          .map(e => ({ name: e.name, type: e.isDirectory() ? 'directory' : 'file' }));
      }),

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

    create_directory: tool('create_directory',
      'Create one new subdirectory inside the selected folder (its parent must already exist).',
      schema({ path: string('Relative path of the new directory, e.g. "Finance"') }),
      async (root, { path }) => {
        const target = await scopedPath(root, path, { missingLeaf: true });
        if (target === root) throw Error('The folder root already exists');
        await mkdir(target);
        return { created: path };
      }),

    remove_empty_directory: tool('remove_empty_directory',
      'Remove a subdirectory only if it is empty. Fails if it contains anything.',
      schema({ path: string('Relative path of the empty directory') }),
      async (root, { path }) => {
        const target = await scopedPath(root, path);
        if (target === root) throw Error('Cannot remove the selected folder itself');
        await rmdir(target); // rmdir refuses non-empty directories
        return { removed: path };
      }),

    move_file: tool('move_file',
      'Move one file to a new path inside the selected folder, e.g. from "invoice.pdf" to "Finance/invoice.pdf". If "to" is an existing directory the file keeps its name. Never overwrites an existing file.',
      schema({ from: string('Relative path of the file to move'), to: string('Relative destination path') }),
      async (root, { from, to }) => {
        if (inConfidential(to)) throw Error('Use move_to_confidential for the Confidential folder (it asks the user first).');
        const source = await scopedPath(root, from);
        if (!(await lstat(source)).isFile()) throw Error('Expected a regular file');
        let destination = await scopedPath(root, to, { missingLeaf: true });
        const existing = await lstat(destination).catch(() => null);
        if (existing?.isDirectory()) destination = await scopedPath(root, join(to.replace(/\/+$/, ''), basename(source)).split(sep).join('/'), { missingLeaf: true });
        // link() is exclusive, so an existing destination is never overwritten.
        await link(source, destination);
        try { await unlink(source); }
        catch {
          return { completed: false, message: 'Copied but could not remove the original. Inspect both paths before retrying.' };
        }
        return { moved: { from, to: relative(root, destination).split(sep).join('/') } };
      }),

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
  } };
}
