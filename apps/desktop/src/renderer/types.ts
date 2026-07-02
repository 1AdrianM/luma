export interface HistoryEntry {
    id: number;
    query: string;
    score: number;
    time: string;
}

export type ViewMode = 'dashboard' | 'library' | 'search' | 'duplicates';

export interface ContextMenuState {
    file: any;
    x: number;
    y: number;
}

export interface Stats {
    totalImages: number;
    totalFolders: number;
    lastScan: string;
}

export interface Metadata {
    id: string;
    path: string;
    filename: string;
    extension: string;
    size: number;
    createdAt?: string;
    modifiedAt?: string;
    thumbnailPath?: string;
    confidence?: number;
}

declare global {
    interface Window {
        electronAPI: {
            selectFolder: () => Promise<string | null>;
            openFile: (path: string) => Promise<void>;
            showInFolder: (path: string) => Promise<void>;
            getAppVersion: () => string;
        }
    }
}