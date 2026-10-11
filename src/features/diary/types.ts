import type { ImageSource } from 'expo-image';

// UI model. This is not the backend DTO: map server fields here when GET /posts is agreed.
export interface DiarySummary {
  id: string;
  title: string;
  location: string;
  author: { nickname: string; avatar?: ImageSource };
  images: ImageSource[];
  startDate?: string;
  endDate?: string;
  likeCount: number;
  mateCount?: number;
  createdAt: string;
}

export interface DiaryFeedQuery {
  search: string;
  sort: 'popular' | 'recent';
}

export interface DiaryFeedSource {
  list(query: DiaryFeedQuery, signal: AbortSignal): Promise<DiarySummary[]>;
}
