import { db, Photo } from '@/db/db';

export const SCREENSHOT_KEYWORDS = ['Screenshot', 'Screen Shot', '캡처', '스크린샷'];

export function isScreenshot(filename: string): boolean {
    const normalized = filename.normalize('NFC');
    return SCREENSHOT_KEYWORDS.some(keyword =>
        normalized.toLowerCase().includes(keyword.toLowerCase())
    );
}

export async function getScreenshotsFromDB(): Promise<Photo[]> {
    const allPhotos = await db.photos.toArray();
    return allPhotos.filter((p: Photo) => isScreenshot(p.name));
}

// 분류: 스크린샷, 기타(비-이미지), 사진(이미지 & 스크린샷 아님)
export async function classifyFiles(): Promise<{
    screenshots: Photo[];
    others: Photo[];
    photos: Photo[];
}> {
    const allFiles = await db.photos.toArray();
    const classification = {
        screenshots: [] as Photo[],
        others: [] as Photo[],
        photos: [] as Photo[]
    };

    for (const file of allFiles) {
        if (isScreenshot(file.name)) {
            classification.screenshots.push(file);
        } else if (!file.type || !file.type.startsWith('image/')) {
            // 이미지 타입이 없거나 image/로 시작하지 않으면 기타 파일
            classification.others.push(file);
        } else {
            // 그 외(이미지이면서 스크린샷 키워드가 없는 경우)는 일반 사진
            classification.photos.push(file);
        }
    }
    return classification;
}

export async function getPhotosGroupedByYear(targetPhotos?: Photo[]): Promise<Record<string, Photo[]>> {
    // 인자로 받은 사진 목록을 사용하거나, 없으면 전체 DB에서 조회
    const photosToGroup = targetPhotos || await db.photos.toArray();
    const grouped: Record<string, Photo[]> = {};

    for (const photo of photosToGroup) {
        let year = 'Unknown';
        if (photo.timestamp) {
            try {
                year = new Date(photo.timestamp).getFullYear().toString();
            } catch (e) {
                // fallback
            }
        } else if (photo.lastModified) {
            year = new Date(photo.lastModified).getFullYear().toString();
        }

        if (!grouped[year]) {
            grouped[year] = [];
        }
        grouped[year].push(photo);
    }

    // Sort keys (years) descending
    const sortedGrouped: Record<string, Photo[]> = {};
    Object.keys(grouped).sort((a, b) => b.localeCompare(a)).forEach(key => {
        sortedGrouped[key] = grouped[key];
    });

    return sortedGrouped;
}

// Changed to COPY logic
export async function copyPhotosToFolder(
    photos: Photo[],
    targetFolderName: string,
    rootHandle: FileSystemDirectoryHandle
): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;

    try {
        // 1. Get or Create Target Directory
        let targetDirHandle = rootHandle;
        if (targetFolderName) {
            targetDirHandle = await rootHandle.getDirectoryHandle(targetFolderName, { create: true });
        }

        for (const photo of photos) {
            try {
                // 2. Copy File
                const fileHandle = photo.fileHandle as any;
                const file = await fileHandle.getFile();

                // Create new file in target directory
                // Handle duplicate names? Default behavior of getFileHandle with create:true is generic, 
                // but createWritable overwrites.
                // Let's assume overwrite is okay for now or user is aware.
                const newFileHandle = await targetDirHandle.getFileHandle(photo.name, { create: true });
                const writable = await (newFileHandle as any).createWritable();
                await writable.write(file);
                await writable.close();

                // 3. DO NOT Update DB or Delete Original
                // Since it's a copy operation, original stays touched.

                success++;
            } catch (err) {
                console.error(`Failed to copy ${photo.name}:`, err);
                failed++;
            }
        }
    } catch (err) {
        console.error('Error in copyPhotosToFolder:', err);
    }

    return { success, failed };
}
