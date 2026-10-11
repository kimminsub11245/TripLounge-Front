import type { DiaryFeedSource, DiarySummary } from '../types';

const avatar = require('@/assets/images/home/avatar.png');
const diaries: DiarySummary[] = [
  {
    id: 'demo-jinju', title: '진주에 와서 좋았던 첫 날', location: '진주',
    author: { nickname: '민섭', avatar }, mateCount: 3,
    images: [require('@/assets/images/home/jinju-1.png'), require('@/assets/images/home/jinju-2.png'), require('@/assets/images/home/jinju-3.png')],
    startDate: '2020-01-01', endDate: '2020-01-03', likeCount: 111, createdAt: '2020-01-03T12:00:00Z',
  },
  {
    id: 'demo-busan', title: '부산에서 보낸 주말', location: '부산',
    author: { nickname: '민섭', avatar }, mateCount: 3,
    images: [require('@/assets/images/home/busan-1.png'), require('@/assets/images/home/busan-2.png'), require('@/assets/images/home/busan-3.png')],
    startDate: '2020-02-01', endDate: '2020-02-03', likeCount: 82, createdAt: '2020-02-03T12:00:00Z',
  },
];

// Replace this source with an HTTP adapter after the list API exists.
// Never claim these are the signed-in user's posts.
export const demoFeed: DiaryFeedSource = {
  async list({ search, sort }, signal) {
    if (signal.aborted) throw new Error('Request cancelled');
    const keyword = search.trim().toLocaleLowerCase();
    return diaries.filter((diary) => `${diary.title} ${diary.location} ${diary.author.nickname}`.toLocaleLowerCase().includes(keyword))
      .sort((a, b) => sort === 'popular' ? b.likeCount - a.likeCount : b.createdAt.localeCompare(a.createdAt));
  },
};
