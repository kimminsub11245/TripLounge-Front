import type { NoticeAction, LoungeState } from './types';

export function noticeReducer(state: LoungeState, action: NoticeAction): LoungeState {
  switch (action.type) {
    case 'notices':
      return {
        ...state,
        notices: action.append
          ? [
              ...state.notices,
              ...action.notices.filter(
                (n) => !state.notices.some((p) => p.id === n.id),
              ),
            ]
          : action.notices,
      };
    case 'read':
      return {
        ...state,
        notices: state.notices.map((n) =>
          !action.id || n.id === action.id ? { ...n, read: true } : n,
        ),
      };
    case 'toggle-notification':
      return {
        ...state,
        notificationSettings: state.notificationSettings.map((v, i) =>
          i === action.index ? !v : v,
        ),
      };
  }
}
