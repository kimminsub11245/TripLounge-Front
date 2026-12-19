import type { Day, Post } from './types';

export function makeDay(): Day {
  return {
    title: '',
    body: '',
    photos: [],
    bold: false,
    color: false,
    highlight: false,
    size: 15,
  };
}

// 같은 사진을 다시 선택해도 이전 초안의 비동기 응답과 구분할 수 있게 한다.
export const makeDraft = (): Post => ({
  id: '',
  draftKey: `${Date.now()}-${Math.random()}`,
  owner: 'me',
  author: '여행자',
  title: '',
  city: '진주',
  start: 6,
  end: 8,
  days: Array.from({ length: 3 }, makeDay),
  mates: [],
  visibility: '전체공개',
  likes: 0,
  liked: false,
  comments: [],
});
