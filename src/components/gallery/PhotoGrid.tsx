import React, { useRef, useEffect, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, Photo } from '@/db/db';
import { Button } from '../ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguageStore } from '@/store/useLanguageStore';
import styles from './photogrid.module.css';

interface PhotoGridProps {
    onPhotoClick: (photo: Photo) => void;
}

export function PhotoGrid({ onPhotoClick }: PhotoGridProps) {
    const parentRef = useRef<HTMLDivElement>(null);
    const photos = useLiveQuery(() => db.photos.orderBy('timestamp').reverse().toArray()) || [];

    const COLUMNS = 4;
    const rows = Math.ceil(photos.length / COLUMNS);

    const rowVirtualizer = useVirtualizer({
        count: rows,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 300,
        overscan: 5,
    });

    const { t } = useLanguageStore();

    if (!photos.length) {
        return <div className={styles.empty}>{t('noPhotos')}</div>;
    }

    return (
        <div
            ref={parentRef}
            className={styles.container}
        >
            <div
                style={{
                    height: `${rowVirtualizer.getTotalSize()}px`,
                    width: '100%',
                    position: 'relative',
                }}
            >
                {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                    const startIndex = virtualRow.index * COLUMNS;
                    const rowPhotos = photos.slice(startIndex, startIndex + COLUMNS);

                    return (
                        <div
                            key={virtualRow.index}
                            style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                width: '100%',
                                height: `${virtualRow.size}px`,
                                transform: `translateY(${virtualRow.start}px)`,
                            }}
                            className={styles.gridItemContainer}
                        >
                            {rowPhotos.map((photo) => (
                                <PhotoItem key={photo.id} photo={photo} onClick={() => onPhotoClick(photo)} />
                            ))}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function PhotoItem({ photo, onClick }: { photo: Photo; onClick: () => void }) {
    const [src, setSrc] = useState<string>('');

    useEffect(() => {
        let url = '';
        const load = async () => {
            try {
                const file = await photo.fileHandle.getFile();
                url = URL.createObjectURL(file);
                setSrc(url);
            } catch (e) {
                console.error("Failed to load image", e)
            }
        };
        load();
        return () => {
            if (url) URL.revokeObjectURL(url);
        };
    }, [photo.fileHandle]);

    return (
        <motion.div
            layoutId={`card-${photo.id}`}
            className={styles.photoItem}
            onClick={onClick}
        >
            {src ? (
                <img
                    src={src}
                    alt={photo.name}
                    className={styles.photoImage}
                    loading="lazy"
                />
            ) : (
                <div className={styles.loading}>
                    Loading...
                </div>
            )}
        </motion.div>
    );
}
