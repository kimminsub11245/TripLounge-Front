import type { DiaryBlock } from '../diary/diary-document';

export type PhotoDetails = {
  previewUrl?: string;
  place: string;
  time: string;
  takenAt?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  id?: string;
  locationSource?: 'exif' | 'manual';
  locationStatus?: string;
};
export type Day = {
  blocks?: DiaryBlock[];
  title: string;
  body: string;
  date?: string;
  photos: (number | string)[];
  photoDetails?: Record<string, PhotoDetails>;
  bold: boolean;
  color: boolean;
  highlight: boolean;
  size: number;
};
export type Post = {
  id: string;
  draftKey?: string;
  createdAt?: string;
  startDate?: string;
  endDate?: string;
  memberIds?: string[];
  owner: string;
  author: string;
  authorAvatarUrl?: string | null;
  title: string;
  city: string;
  start: number;
  end: number;
  days: Day[];
  mates: string[];
  visibility: string;
  likes: number;
  liked: boolean;
  commentCount?: number;
  comments: { name: string; text: string }[];
};
export type Mate = {
  id?: string;
  name: string;
  avatarUrl?: string | null;
};
export type Request = {
  avatarUrl?: string | null;
  name: string;
  code: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled';
};
export type Notice = {
  avatarUrl?: string | null;
  id: string;
  type: 'comment' | 'request' | 'accepted' | 'like';
  createdAt?: string;
  name: string;
  text: string;
  postId?: string;
  read: boolean;
};

export type LoungeState = {
  avatarUrl: string | null;
  name: string;
  bio: string;
  posts: Post[];
  friends: Mate[];
  received: Request[];
  sent: Request[];
  notices: Notice[];
  draft: Post;
  deleted: Post | null;
  recent: string[];
  notificationSettings: boolean[];
};

export type DraftAction =
  | {
      type: 'photos-add';
      day: number;
      photos: (number | string)[];
      details: Record<string, PhotoDetails>;
      draftKey: string;
    }
  | {
      type: 'draft-editor';
      day: number;
      blocks: DiaryBlock[];
      visiblePhotos?: Day['photos'];
      draftKey: string;
    }
  | { type: 'photo-remove'; day: number; photo: number | string }
  | {
      type: 'photo-location';
      day: number;
      photo: string;
      info: PhotoDetails;
      draftKey?: string;
    }
  | { type: 'draft-day'; day: number; fields: Partial<Day> }
  | {
      type: 'photo-details';
      day: number;
      photo: number | string;
      info: PhotoDetails;
    }
  | { type: 'draft'; draft: Post };

export type PostAction =
  | { type: 'loaded'; post: Post }
  | { type: 'removed'; id: string }
  | { type: 'server-posts'; posts: Post[] }
  | { type: 'saved'; post: Post }
  | { type: 'like'; id: string }
  | { type: 'delete'; id: string }
  | { type: 'restore' }
  | {
      type: 'comment';
      id: string;
      name: string;
      text: string;
      noticeId: string;
    };

export type MateAction =
  | { type: 'friends'; friends: Mate[] }
  | { type: 'send'; name: string; code: string }
  | {
      type: 'request';
      code: string;
      direction: 'received' | 'sent';
      status: Request['status'];
    }
  | { type: 'remove-friend'; name: string };

export type NoticeAction =
  | { type: 'notices'; notices: Notice[]; append?: boolean }
  | { type: 'read'; id?: string }
  | { type: 'toggle-notification'; index: number };

export type AccountAction =
  | { type: 'reset-account' }
  | {
      type: 'profile';
      name: string;
      bio: string;
      avatarUrl?: string | null;
    }
  | { type: 'recent'; values: string[] };

export type Action =
  | DraftAction
  | PostAction
  | MateAction
  | NoticeAction
  | AccountAction;
