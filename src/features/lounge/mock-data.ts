import { makeDraft } from './draft';
import type { Day, LoungeState } from './types';

// 테스트 전용 예시 데이터. 앱의 초기 상태와 분리한다.
const day = (title: string, body: string, photo: number): Day => ({
  title,
  body,
  photos: [photo],
  bold: false,
  color: false,
  highlight: false,
  size: 15,
});
const jinju = [
  day(
    '진주에 와서 좋았던 첫 날',
    '진주성 성곽을 따라 걸으며 남강 풍경을 바라보니 마음이 편안해졌다.\n\n맛있는 진주냉면도 먹고 강변에서 사진도 남겼다. 저녁에는 반짝이는 야경까지 즐길 수 있어 하루가 알찬 진주 여행이었다.',
    0,
  ),
  day(
    '남강을 따라 천천히',
    '자전거를 타고 남강을 달린 뒤 카페에서 쉬었다. 시원한 커피와 강 풍경 덕분에 여유로운 하루였다.',
    1,
  ),
  day(
    '다음 여행을 약속하며',
    '아쉬운 마음으로 진주와 인사했다. 다음 여행도 함께하기로!',
    2,
  ),
];

export const mockState: LoungeState = {
  avatarUrl: null,
  name: '민섭',
  bio: '나만의 속도로 여행하는 사람',
  posts: [
    {
      id: 'jinju',
      owner: 'me',
      author: '민섭',
      title: '진주에 와서 좋았던 첫 날',
      city: '진주',
      start: 6,
      end: 8,
      days: jinju,
      mates: ['세민', '윤석', '찬민'],
      visibility: '전체공개',
      likes: 111,
      liked: false,
      comments: [{ name: '세민', text: '사진만 봐도 다시 가고 싶다!' }],
    },
    {
      id: 'busan',
      owner: 'me',
      author: '민섭',
      title: '부산 여행갔어요',
      city: '부산',
      start: 12,
      end: 14,
      days: [
        day(
          '부산 여행갔어요',
          '색색의 집들이 모인 골목을 걷고, 바다 앞에서 오랜 이야기를 나눴다.',
          3,
        ),
        day(
          '노을을 기다리는 시간',
          '오늘은 조금 느리게 걸었다. 바다를 바라보는 것만으로 충분했던 하루.',
          4,
        ),
        day('또 만나, 부산', '좋은 기억을 가득 담아 돌아간다.', 5),
      ],
      mates: ['윤석'],
      visibility: '친구공개',
      likes: 82,
      liked: false,
      comments: [],
    },
    {
      id: 'friend',
      owner: 'semin',
      author: '세민',
      title: '부산 골목에서 만난 작은 풍경',
      city: '부산',
      start: 20,
      end: 21,
      days: [
        day(
          '부산 골목에서 만난 작은 풍경',
          '모퉁이마다 다른 색과 다른 풍경을 만났다. 함께 걷는 여행이 참 좋다.',
          4,
        ),
        day('바다 옆 산책', '다음에 다시 오기로 약속했다.', 5),
      ],
      mates: ['민섭'],
      visibility: '전체공개',
      likes: 64,
      liked: false,
      comments: [],
    },
  ],
  friends: ['세민', '윤석', '찬민', '은채'].map((name) => ({
    name,
  })),
  received: [
    { name: '은서', code: 'EUNS26', status: 'pending' },
  ],
  sent: [],
  notices: [
    {
      id: 'notice-comment',
      type: 'comment',
      name: '세민',
      text: '사진만 봐도 다시 가고 싶다!',
      postId: 'jinju',
      read: false,
    },
    {
      id: 'notice-request',
      type: 'request',
      name: '은서',
      text: '메이트 요청을 보냈어요.',
      read: false,
    },
  ],
  draft: makeDraft(),
  deleted: null,
  recent: ['진주 경상대 후문', '진주 시외버스 터미널'],
  notificationSettings: [true, true, true, false],
};
