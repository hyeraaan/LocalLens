import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useLanguageStore } from '@/store/useLanguageStore';
import { classifyFiles, copyPhotosToFolder, getPhotosGroupedByYear } from '@/services/organization.service';
import { useFileSystem } from '@/hooks/useFileSystem';
import { db, Photo } from '@/db/db';
import styles from './organizer.module.css';
import { Loader2, FolderInput, ImageIcon, FileText, Camera, FolderSearch, RotateCcw, Copy } from 'lucide-react';

interface ScreenshotOrganizerProps {
    onClose: () => void;
    onRefresh: () => void;
}

interface OrganizationState {
    screenshots: Photo[];
    others: Photo[];
    photos: Photo[];
}

export function ScreenshotOrganizer({ onClose, onRefresh }: ScreenshotOrganizerProps) {
    const { t } = useLanguageStore();
    const { directoryHandle } = useFileSystem();

    // Data State
    const [files, setFiles] = useState<OrganizationState>({
        screenshots: [],
        others: [],
        photos: []
    });

    // UI State
    const [loading, setLoading] = useState(true);
    const [copying, setCopying] = useState(false);
    const [result, setResult] = useState<{ success: number; failed: number } | null>(null);
    const [totalFiles, setTotalFiles] = useState(0);

    // Configuration State
    const [targetFolders, setTargetFolders] = useState({
        screenshots: 'Screenshots',
        others: 'Others',
        photos: 'Photos'
    });
    // Direct handles for custom folders (if selected)
    const [customHandles, setCustomHandles] = useState<{
        screenshots: FileSystemDirectoryHandle | null;
        others: FileSystemDirectoryHandle | null;
        photos: FileSystemDirectoryHandle | null;
    }>({
        screenshots: null,
        others: null,
        photos: null
    });

    const [photosByYear, setPhotosByYear] = useState(false);

    useEffect(() => {
        loadFiles();
    }, []);

    const loadFiles = async () => {
        setLoading(true);
        try {
            const allFiles = await db.photos.toArray();
            setTotalFiles(allFiles.length);

            const classified = await classifyFiles();
            setFiles(classified);
        } catch (error) {
            console.error('Failed to load files:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleReset = async () => {
        if (confirm('모든 스캔 데이터를 초기화하시겠습니까?')) {
            await db.photos.clear();
            loadFiles();
            onRefresh();
        }
    };

    const handleSelectFolder = async (category: 'screenshots' | 'others' | 'photos') => {
        try {
            const handle = await window.showDirectoryPicker();
            setCustomHandles(prev => ({ ...prev, [category]: handle }));
            // Set input to folder name for display
            setTargetFolders(prev => ({ ...prev, [category]: handle.name }));
        } catch (err) {
            console.log('Folder selection cancelled');
        }
    };

    const handleCopyAll = async () => {
        if (!directoryHandle) return;
        setCopying(true);

        let totalSuccess = 0;
        let totalFailed = 0;

        try {
            const getTargetRoot = (category: 'screenshots' | 'others' | 'photos') => {
                return customHandles[category] || directoryHandle;
            };

            const getTargetName = (category: 'screenshots' | 'others' | 'photos') => {
                return customHandles[category] ? '' : targetFolders[category];
            };

            // 1. Copy Screenshots
            if (files.screenshots.length > 0) {
                const res = await copyPhotosToFolder(
                    files.screenshots,
                    getTargetName('screenshots'),
                    getTargetRoot('screenshots')
                );
                totalSuccess += res.success;
                totalFailed += res.failed;
            }

            // 2. Copy Others
            if (files.others.length > 0) {
                const res = await copyPhotosToFolder(
                    files.others,
                    getTargetName('others'),
                    getTargetRoot('others')
                );
                totalSuccess += res.success;
                totalFailed += res.failed;
            }

            // 3. Copy Photos
            if (files.photos.length > 0) {
                const root = getTargetRoot('photos');
                const targetName = getTargetName('photos');

                if (photosByYear) {
                    let targetRootHandle = root;
                    if (targetName) {
                        targetRootHandle = await root.getDirectoryHandle(targetName, { create: true });
                    }

                    const grouped = await getPhotosGroupedByYear(files.photos);

                    for (const [year, groupedPhotos] of Object.entries(grouped)) {
                        const res = await copyPhotosToFolder(groupedPhotos, year, targetRootHandle);
                        totalSuccess += res.success;
                        totalFailed += res.failed;
                    }
                } else {
                    const res = await copyPhotosToFolder(files.photos, targetName, root);
                    totalSuccess += res.success;
                    totalFailed += res.failed;
                }
            }

            setResult({ success: totalSuccess, failed: totalFailed });
            if (totalSuccess > 0) {
                onRefresh();
            }
        } catch (error) {
            console.error('Error during copy:', error);
        } finally {
            setCopying(false);
        }
    };

    return (
        <div className={styles.overlay}>
            <div className={styles.modal} style={{ maxWidth: '800px', width: '90%' }}>
                <div className={styles.header}>
                    <h3>{t('organizeScreenshots')} (Organizer V2)</h3>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <Button variant="outline" size="sm" onClick={handleReset} disabled={copying} title="Reset Scan Data">
                            <RotateCcw size={16} />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={onClose} disabled={copying}>X</Button>
                    </div>
                </div>

                <div className={styles.body} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    {loading ? (
                        <div className={styles.center} style={{ height: '300px' }}><Loader2 className={styles.spin} /></div>
                    ) : result ? (
                        <div className={styles.center} style={{ height: '300px' }}>
                            <p style={{ fontSize: '1.2rem', marginBottom: '1rem' }}>🎉 Copied {result.success} files!</p>
                            <Button onClick={onClose}>Close</Button>
                        </div>
                    ) : totalFiles === 0 ? (
                        <div className={styles.center} style={{ height: '300px' }}>
                            <p>No files found in this directory.</p>
                            <Button onClick={onClose} variant="secondary" style={{ marginTop: '1rem' }}>Close</Button>
                        </div>
                    ) : (
                        <>
                            {/* Dashboard Grid */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem' }}>
                                {/* Card 1: Screenshots */}
                                <div className={styles.card} style={{ border: '1px solid #eee', borderRadius: '8px', padding: '1rem', background: '#fafafa' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                        <Camera size={20} color="#3b82f6" />
                                        <h4 style={{ margin: 0 }}>Screenshots</h4>
                                    </div>
                                    <p style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0.5rem 0' }}>{files.screenshots.length}</p>
                                    <div style={{ marginTop: 'auto' }}>
                                        <label style={{ fontSize: '0.8rem', color: '#666' }}>Save Folder</label>
                                        <div style={{ display: 'flex', gap: '0.25rem', marginTop: '0.2rem' }}>
                                            <input
                                                type="text"
                                                value={targetFolders.screenshots}
                                                onChange={(e) => {
                                                    setTargetFolders(p => ({ ...p, screenshots: e.target.value }));
                                                    setCustomHandles(p => ({ ...p, screenshots: null }));
                                                }}
                                                className={styles.input}
                                                style={{ width: '100%', padding: '0.3rem', fontSize: '0.8rem' }}
                                                placeholder="Screenshots"
                                            />
                                            <Button size="icon" variant="outline" style={{ width: '32px', height: '32px' }} onClick={() => handleSelectFolder('screenshots')}>
                                                <FolderSearch size={14} />
                                            </Button>
                                        </div>
                                    </div>
                                </div>

                                {/* Card 2: Others */}
                                <div className={styles.card} style={{ border: '1px solid #eee', borderRadius: '8px', padding: '1rem', background: '#fafafa' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                        <FileText size={20} color="#6b7280" />
                                        <h4 style={{ margin: 0 }}>Others</h4>
                                    </div>
                                    <p style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0.5rem 0' }}>{files.others.length}</p>
                                    <div style={{ marginTop: 'auto' }}>
                                        <label style={{ fontSize: '0.8rem', color: '#666' }}>Save Folder</label>
                                        <div style={{ display: 'flex', gap: '0.25rem', marginTop: '0.2rem' }}>
                                            <input
                                                type="text"
                                                value={targetFolders.others}
                                                onChange={(e) => {
                                                    setTargetFolders(p => ({ ...p, others: e.target.value }));
                                                    setCustomHandles(p => ({ ...p, others: null }));
                                                }}
                                                className={styles.input}
                                                style={{ width: '100%', padding: '0.3rem', fontSize: '0.8rem' }}
                                                placeholder="Others"
                                            />
                                            <Button size="icon" variant="outline" style={{ width: '32px', height: '32px' }} onClick={() => handleSelectFolder('others')}>
                                                <FolderSearch size={14} />
                                            </Button>
                                        </div>
                                    </div>
                                </div>

                                {/* Card 3: Photos */}
                                <div className={styles.card} style={{ border: '1px solid #eee', borderRadius: '8px', padding: '1rem', background: '#fafafa' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                                        <ImageIcon size={20} color="#10b981" />
                                        <h4 style={{ margin: 0 }}>Photos</h4>
                                    </div>
                                    <p style={{ fontSize: '2rem', fontWeight: 'bold', margin: '0.5rem 0' }}>{files.photos.length}</p>
                                    <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                        <div>
                                            <label style={{ fontSize: '0.8rem', color: '#666' }}>Root Folder</label>
                                            <div style={{ display: 'flex', gap: '0.25rem', marginTop: '0.2rem' }}>
                                                <input
                                                    type="text"
                                                    value={targetFolders.photos}
                                                    onChange={(e) => {
                                                        setTargetFolders(p => ({ ...p, photos: e.target.value }));
                                                        setCustomHandles(p => ({ ...p, photos: null }));
                                                    }}
                                                    className={styles.input}
                                                    style={{ width: '100%', padding: '0.3rem', fontSize: '0.8rem' }}
                                                    placeholder="Photos"
                                                />
                                                <Button size="icon" variant="outline" style={{ width: '32px', height: '32px' }} onClick={() => handleSelectFolder('photos')}>
                                                    <FolderSearch size={14} />
                                                </Button>
                                            </div>
                                        </div>
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.8rem', cursor: 'pointer' }}>
                                            <input
                                                type="checkbox"
                                                checked={photosByYear}
                                                onChange={(e) => setPhotosByYear(e.target.checked)}
                                            />
                                            Organize by Year
                                        </label>
                                    </div>
                                </div>
                            </div>

                            <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #eee' }}>
                                <p style={{ margin: 0, color: '#666', fontSize: '0.9rem' }}>
                                    Total Files Found: <strong>{totalFiles}</strong>
                                </p>
                            </div>
                        </>
                    )}
                </div>

                {!result && totalFiles > 0 && (
                    <div className={styles.footer} style={{ justifyContent: 'flex-end', gap: '0.5rem', padding: '1rem', borderTop: '1px solid #eee' }}>
                        <Button variant="outline" onClick={onClose} disabled={copying}>Cancel</Button>
                        <Button onClick={handleCopyAll} disabled={copying} style={{ gap: '0.5rem' }}>
                            {copying ? <Loader2 className={styles.spin} /> : <Copy size={18} />}
                            Copy All Files
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
}
