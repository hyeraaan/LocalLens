import Dexie, { type Table } from 'dexie';

export interface Photo {
    id: string; // UUID
    name: string;
    fileHandle: FileSystemFileHandle;
    directoryHandle: FileSystemDirectoryHandle; // To reconstruct path if needed
    path: string; // Relative path string for display
    size: number;
    type: string;
    lastModified: number;
    width?: number;
    height?: number;
    embedding?: number[]; // TensorFlow MobileNet embedding
    isFavorite: boolean;
    appealScore: number; // calculated score
    timestamp: string; // ISO date string for sorting
}

export class LocalLensDB extends Dexie {
    photos!: Table<Photo>;
    directories!: Table<{ handle: FileSystemDirectoryHandle; id: string }>;

    constructor() {
        super('LocalLensDB');
        this.version(1).stores({
            photos: 'id, path, timestamp, isFavorite, appealScore', // Indexed fields
            directories: 'id'
        });
    }
}

export const db = new LocalLensDB();
