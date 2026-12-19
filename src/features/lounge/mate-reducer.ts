import type { MateAction, LoungeState } from './types';

export function mateReducer(state: LoungeState, action: MateAction): LoungeState {
  switch (action.type) {
    case 'friends':
      return { ...state, friends: action.friends };
    case 'send':
      return state.friends.some((friend) => friend.name === action.name) ||
        state.sent.some((r) => r.code === action.code && r.status === 'pending')
        ? state
        : {
            ...state,
            sent: [
              { name: action.name, code: action.code, status: 'pending' },
              ...state.sent.filter((r) => r.code !== action.code),
            ],
          };
    case 'request': {
      const request = state[action.direction].find(
        (r) => r.code === action.code && r.status === 'pending',
      );
      if (!request) return state;
      const accepted = action.status === 'accepted';
      return {
        ...state,
        [action.direction]: state[action.direction].map((r) =>
          r.code === action.code ? { ...r, status: action.status } : r,
        ),
        friends:
          accepted &&
          !state.friends.some((friend) => friend.name === request.name)
            ? [
                ...state.friends,
                { name: request.name, avatarUrl: request.avatarUrl },
              ]
            : state.friends,
        notices:
          accepted && action.direction === 'sent'
            ? [
                {
                  id: 'accepted-' + action.code,
                  type: 'accepted',
                  name: request.name,
                  avatarUrl: request.avatarUrl,
                  text: '이제 메이트가 되었어요.',
                  read: false,
                },
                ...state.notices,
              ]
            : state.notices.map((n) =>
                n.type === 'request' && n.name === request.name
                  ? { ...n, read: true }
                  : n,
              ),
      };
    }
    case 'remove-friend':
      return {
        ...state,
        friends: state.friends.filter((friend) => friend.name !== action.name),
      };
  }
}
