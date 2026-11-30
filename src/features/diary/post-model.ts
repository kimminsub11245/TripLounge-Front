import type { DiaryBlock } from './diary-document';
import type { Day, Post, PhotoDetails } from '../lounge/store';

export const visibility = {
  전체공개: 'PUBLIC',
  친구공개: 'FRIENDS',
  '같이 여행간 메이트만 공개': 'MEMBERS_ONLY',
  비공개: 'PRIVATE',
} as const;
export type StoredPost = {
  created_at?: string | null;
  createdAt?: string | null;
  author?: { nickname: string; avatar_url?: string | null } | null;
  id: number;
  user_id: string;
  commentCount?: number;
  likeCount?: number;
  like_count?: number;
  likedByMe?: boolean;
  liked?: boolean;
  start_date: string;
  end_date: string;
  visibility: string;
  post_members: { user_id: string }[];
  post_days: {
    id: number;
    day_number: number;
    date: string;
    title: string;
    content: string;
    post_photos: {
      image_url: string;
      taken_at?: string;
      place_name?: string;
      address?: string;
      latitude?: number;
      longitude?: number;
      order_index: number;
    }[];
  }[];
};
export function readPost(post: StoredPost, userId: string): Post {
  const days: Day[] = post.post_days
    .slice()
    .sort((a, b) => a.day_number - b.day_number)
    .map((day) => {
      const photoDetails: Record<string, PhotoDetails> = {};
      const photos = day.post_photos
        .slice()
        .sort((a, b) => a.order_index - b.order_index)
        .map((photo) => {
          photoDetails[photo.image_url] = {
            place: photo.place_name || '',
            address: photo.address || undefined,
            time: photo.taken_at
              ? new Date(photo.taken_at).toLocaleTimeString('ko-KR', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: false,
                })
              : '',
            takenAt: photo.taken_at || undefined,
            latitude: photo.latitude ?? undefined,
            longitude: photo.longitude ?? undefined,
          };
          return photo.image_url;
        });
      let body = day.content;
      let blocks: DiaryBlock[] | undefined;
      let format = {
        bold: false,
        color: false,
        highlight: false,
        size: 15,
        city: '',
      };
      try {
        const content = JSON.parse(day.content);
        if (
          content.format === 'triplounge' &&
          typeof content.body === 'string'
        ) {
          body = content.body;
          if (content.version === 2 && Array.isArray(content.blocks))
            blocks = content.blocks;
          format = { ...format, ...content };
        }
      } catch {}
      return {
        ...format,
        blocks,
        title: day.title,
        body,
        date: day.date,
        photos,
        photoDetails,
      };
    });
  return {
    id: String(post.id),
    createdAt: post.created_at ?? post.createdAt ?? undefined,
    owner: post.user_id === userId ? 'me' : post.user_id,
    author:
      post.author?.nickname ||
      (post.user_id === userId ? '나' : '여행자'),
    authorAvatarUrl: post.author?.avatar_url,
    title: days[0]?.title || '여행일기',
    city: (days[0] as Day & { city?: string })?.city || '여행',
    start: Number(post.start_date.slice(-2)),
    end: Number(post.end_date.slice(-2)),
    startDate: post.start_date,
    endDate: post.end_date,
    memberIds: post.post_members.map((m) => m.user_id),
    mates: post.post_members.map((m) => m.user_id),
    visibility:
      Object.entries(visibility).find(
        ([, value]) => value === post.visibility,
      )?.[0] || '비공개',
    days,
    likes: post.likeCount ?? post.like_count ?? 0,
    liked: post.likedByMe ?? post.liked ?? false,
    commentCount: post.commentCount,
    comments: [],
  };
}
