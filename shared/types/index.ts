export interface IndexRequest {
  paths: string[];
  recursive: boolean;
}

export interface IndexingStatus {
  jobId: string;
  status: 'IDLE' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED';
  progress: number;
  processedFiles: number;
  totalFiles: number;
}

export interface ImageMetadata {
  id: string;
  path: string;
  thumbnailPath: string;
  createdAt: string;
  tags: string[];
}
