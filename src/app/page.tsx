"use client";

import { useState } from 'react';
import { useFileSystem } from '@/hooks/useFileSystem';
import { PhotoGrid } from '@/components/gallery/PhotoGrid';
import { Button } from '@/components/ui/button';
import { FolderOpen, Settings, Loader2, Sparkles } from 'lucide-react';
import { useLanguageStore } from '@/store/useLanguageStore';
import { LanguageToggle } from '@/components/ui/language-toggle';
import { ScreenshotOrganizer } from '@/components/organizer/ScreenshotOrganizer';
import styles from './home.module.css';

export default function Home() {
  const [showOrganizer, setShowOrganizer] = useState(false);
  const {
    directoryHandle,
    selectDirectory,
    startScan,
    isScanning,
    permissionError
  } = useFileSystem();

  const { t } = useLanguageStore();

  return (
    <main className={styles.main}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerContainer}>
          <div className={styles.logo}>
            <span>Local</span>Lens
          </div>

          <div className={styles.actions}>
            <LanguageToggle />
            {directoryHandle && (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowOrganizer(true)}
                  disabled={isScanning}
                >
                  <Sparkles style={{ marginRight: '0.5rem', width: '1rem', height: '1rem' }} />
                  {t('organize')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => selectDirectory().then(h => h && startScan())}
                  disabled={isScanning}
                >
                  <FolderOpen style={{ marginRight: '0.5rem', width: '1rem', height: '1rem' }} />
                  {t('chooseFolder')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={startScan}
                  disabled={isScanning}
                >
                  {isScanning ? (
                    <>
                      <Loader2 className={styles.loadingIcon} />
                      {t('scanning')}
                    </>
                  ) : (
                    t('rescan')
                  )}
                </Button>
              </>
            )}
            <Button variant="ghost" size="icon">
              <Settings style={{ width: 20, height: 20 }} />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className={styles.content}>
        {!directoryHandle ? (
          <div className={styles.emptyState}>
            <div className={styles.iconWrapper}>
              <FolderOpen style={{ width: 48, height: 48, color: "var(--muted-foreground)" }} />
            </div>
            <h2 className={styles.title}>{t('openLibrary')}</h2>
            <p className={styles.description}>
              {t('description')}
            </p>
            <Button size="lg" onClick={() => selectDirectory().then(h => h && startScan())}>
              {t('chooseFolder')}
            </Button>
          </div>
        ) : (
          <div style={{ marginTop: '1rem' }}>
            {permissionError && (
              <div className={styles.permissionAlert}>
                <span>{t('permissionRequired')}</span>
                <Button variant="destructive" size="sm" onClick={() => startScan()}>{t('grantPermission')}</Button>
              </div>
            )}

            <PhotoGrid onPhotoClick={(photo) => console.log('Clicked', photo)} />
          </div>
        )}
      </div>

      {showOrganizer && (
        <ScreenshotOrganizer
          onClose={() => setShowOrganizer(false)}
          onRefresh={() => window.location.reload()} // Simple reload to refresh grid for now, or implement smarter refresh
        />
      )}
    </main>
  );
}
