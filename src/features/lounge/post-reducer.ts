import { makeDraft } from './draft';
import type { PostAction, LoungeState } from './types';

export function postReducer(state: LoungeState, action: PostAction): LoungeState {
  switch (action.type) {
    case 'loaded':
      return {
        ...state,
        posts: [action.post, ...state.posts.filter((p) => p.id !== action.post.id)],
      };
    case 'removed':
      return {
        ...state,
        posts: state.posts.filter((p) => p.id !== action.id),
        deleted: null,
      };
    case 'server-posts':
      return {
        ...state,
        posts: [
          ...state.posts,
          ...action.posts.filter(
            (post) => !state.posts.some((cached) => cached.id === post.id),
          ),
        ],
      };
    case 'saved':
      return {
        ...state,
        posts: [action.post, ...state.posts.filter((p) => p.id !== action.post.id)],
        draft: makeDraft(),
      };
    case 'like':
      return {
        ...state,
        posts: state.posts.map((p) =>
          p.id === action.id
            ? {
                ...p,
                liked: !p.liked,
                likes: p.likes + (p.liked ? -1 : 1),
              }
            : p,
        ),
      };
    case 'delete': {
      const p = state.posts.find((p) => p.id === action.id && p.owner === 'me');
      return p
        ? {
            ...state,
            deleted: p,
            posts: state.posts.filter((x) => x.id !== p.id),
          }
        : state;
    }
    case 'restore':
      return state.deleted
        ? { ...state, posts: [state.deleted, ...state.posts], deleted: null }
        : state;
    case 'comment': {
      const post = state.posts.find((p) => p.id === action.id);
      if (!post || !action.text.trim()) return state;
      const incoming = post.owner === 'me' && action.name !== state.name;
      return {
        ...state,
        posts: state.posts.map((p) =>
          p.id === action.id
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  { name: action.name, text: action.text.trim() },
                ],
              }
            : p,
        ),
        notices:
          incoming && state.notificationSettings[0]
            ? [
                {
                  id: action.noticeId,
                  type: 'comment',
                  name: action.name,
                  text: action.text.trim(),
                  postId: action.id,
                  read: false,
                },
                ...state.notices,
              ]
            : state.notices,
      };
    }
  }
}
