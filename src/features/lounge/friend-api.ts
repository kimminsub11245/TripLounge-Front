import { apiRequest } from '../auth/session';
import type { Mate } from './store';
export type FriendRequest = {
  id: string;
  sender_id: string;
  receiver_id: string;
  counterpart: {
    id: string;
    nickname: string;
    avatar_url: string | null;
  };
  created_at: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';
};
export const getFriendCode = () =>
  apiRequest<{ friendCode: string }>('/friends/code');
export async function getFriends() {
  const friends: Mate[] = [];
  for (let page = 1; ; page++) {
    const reply = await apiRequest<{
      items: {
        id: string;
        nickname: string;
        avatar_url: string | null;
      }[];
      total: number;
    }>(`/friends?page=${page}&limit=50`);
    friends.push(
      ...reply.items.map((friend) => ({
        id: friend.id,
        name: friend.nickname,
        avatarUrl: friend.avatar_url,
      })),
    );
    if (!reply.items.length || friends.length >= reply.total)
      return friends;
  }
}
export const getFriendRequests = (
  direction: 'RECEIVED' | 'SENT',
  page = 1,
) =>
  apiRequest<{ items: FriendRequest[]; total: number }>(
    `/friend-requests?direction=${direction}&status=PENDING&page=${page}&limit=20`,
  );
export const sendFriendRequest = (friendCode: string) =>
  apiRequest('/friend-requests', 'POST', {
    friendCode: friendCode.trim().toUpperCase(),
  });
export const respondFriendRequest = (
  id: string,
  status: 'ACCEPTED' | 'REJECTED' | 'CANCELLED',
) => apiRequest(`/friend-requests/${id}`, 'PATCH', { status });
export const removeFriend = (id: string) =>
  apiRequest(`/friends/${id}`, 'DELETE');
