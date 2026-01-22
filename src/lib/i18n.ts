export type Locale = 'en' | 'ko';

export const translations = {
    en: {
        appTitle: 'LocalLens',
        chooseFolder: 'Choose Folder',
        rescan: 'Rescan',
        scanning: 'Scanning...',
        openLibrary: 'Open your photo library',
        description: 'Select a local folder to start. Your photos stay on your device and are never uploaded.',
        permissionRequired: 'Permission required to access this folder.',
        grantPermission: 'Grant Permission',
        noPhotos: 'No photos found. Scan a directory to get started.',
        loading: 'Loading...',
        organize: 'Organize',
        screenshots: 'Screenshots',
        noScreenshots: 'No screenshots found.',
        moveScreenshots: 'Move Screenshots',
        moveSuccess: 'Successfully moved {{count}} screenshots.',
        moveError: 'Failed to move some photos.',
        organizeScreenshots: 'Organize Screenshots'
    },
    ko: {
        appTitle: '로컬렌즈',
        chooseFolder: '폴더 선택',
        rescan: '다시 스캔',
        scanning: '스캔 중...',
        openLibrary: '사진 라이브러리 열기',
        description: '시작하려면 로컬 폴더를 선택하세요. 사진은 기기에만 저장되며 절대 업로드되지 않습니다.',
        permissionRequired: '이 폴더에 접근하려면 권한이 필요합니다.',
        grantPermission: '권한 허용',
        noPhotos: '사진이 없습니다. 폴더를 스캔하여 시작하세요.',
        loading: '로딩 중...',
        organize: '정리하기',
        screenshots: '스크린샷',
        noScreenshots: '발견된 스크린샷이 없습니다.',
        moveScreenshots: '스크린샷 이동하기',
        moveSuccess: '스크린샷 {{count}}장을 성공적으로 이동했습니다.',
        moveError: '일부 사진을 이동하는 중 오류가 발생했습니다.',
        organizeScreenshots: '스크린샷 정리'
    }
} as const;

export type TranslationKey = keyof typeof translations.en;
