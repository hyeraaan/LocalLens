/* eslint-disable no-restricted-globals */
import { db } from '../db/db';
import { v4 as uuidv4 } from 'uuid';

self.onmessage = async (e: MessageEvent) => {
    const { directoryHandle } = e.data;
    if (!directoryHandle) return;

    try {
        await scanDirectory(directoryHandle, '');
        self.postMessage({ type: 'DONE' });
    } catch (err) {
        console.error('Worker error:', err);
        self.postMessage({ type: 'ERROR', error: err });
    }
};

async function scanDirectory(dirHandle: FileSystemDirectoryHandle, path: string) {
    for await (const entry of dirHandle.values()) {
        const relativePath = path ? `${path}/${entry.name}` : entry.name;

        if (entry.kind === 'file') {
            const file = await (entry as any).getFile();
            // Index ALL files
            await db.photos.put({
                id: uuidv4(),
                name: entry.name,
                fileHandle: entry as any,
                directoryHandle: dirHandle,
                path: relativePath,
                size: file.size,
                type: file.type || 'unknown', // Handle missing type
                lastModified: file.lastModified,
                isFavorite: false,
                appealScore: 0,
                timestamp: new Date(file.lastModified).toISOString(),
            });

            self.postMessage({ type: 'PROGRESS', path: relativePath });
        } else if (entry.kind === 'directory') {
            await scanDirectory(entry as any, relativePath);
        }
    }
}
