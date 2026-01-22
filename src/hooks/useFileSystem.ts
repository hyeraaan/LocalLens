import { useState, useEffect, useCallback } from 'react';
import { db } from '@/db/db';

export function useFileSystem() {
    const [directoryHandle, setDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null);
    const [isScanning, setIsScanning] = useState(false);
    const [permissionError, setPermissionError] = useState<boolean>(false);

    // Restore handle from DB on mount
    useEffect(() => {
        const restoreHandle = async () => {
            const stored = await db.directories.toArray();
            if (stored.length > 0) {
                setDirectoryHandle(stored[0].handle);
            }
        };
        restoreHandle();
    }, []);

    const verifyPermission = async (handle: FileSystemDirectoryHandle) => {
        // Check if we already have permission
        if ((await handle.queryPermission({ mode: 'read' })) === 'granted') {
            return true;
        }
        // Request permission
        if ((await handle.requestPermission({ mode: 'read' })) === 'granted') {
            return true;
        }
        return false;
    };

    const selectDirectory = async () => {
        try {
            const handle = await window.showDirectoryPicker();
            setDirectoryHandle(handle);

            // Clear old handles and save new one
            await db.directories.clear();
            await db.directories.add({ id: 'root', handle });

            // Clear existing photos from DB to start fresh for new folder
            await db.photos.clear();

            return handle;
        } catch (err) {
            console.error('Error selecting directory:', err);
            return null;
        }
    };

    const startScan = useCallback(async () => {
        if (!directoryHandle) return;

        const hasPermission = await verifyPermission(directoryHandle);
        if (!hasPermission) {
            setPermissionError(true);
            return;
        }
        setPermissionError(false);
        setIsScanning(true);

        const worker = new Worker(new URL('../workers/fileScanner.worker.ts', import.meta.url));

        worker.onmessage = (e) => {
            const { type, error } = e.data;
            if (type === 'DONE') {
                setIsScanning(false);
                worker.terminate();
            } else if (type === 'ERROR') {
                console.error('Scan error:', error);
                setIsScanning(false);
                worker.terminate();
            }
        };

        worker.postMessage({ directoryHandle });

    }, [directoryHandle]);

    return {
        directoryHandle,
        selectDirectory,
        verifyPermission,
        startScan,
        isScanning,
        permissionError
    };
}
