import { apiRequest } from '../auth/session';
import type { Notice } from './store';
type NotificationRow = {
  id: string;
  type: string;
  post_id: number | null;
  read_at: string | null;
  created_at: string;
};
export async function getNotifications(page = 1) {
  const reply = await apiRequest<{ items: NotificationRow[]; total: number }>(
    `/notifications?page=${page}&limit=20`,
  );
  const notices: Notice[] = reply.items.map((item) => ({
    id: item.id,
    type:
      item.type === 'POST_LIKE'
        ? 'like'
        : item.type === 'POST_COMMENT'
          ? 'comment'
          : item.type === 'FRIEND_REQUEST'
            ? 'request'
            : 'accepted',
    name: '여행자',
    text:
      item.type === 'POST_LIKE'
        ? '내 여행일기에 좋아요가 도착했어요.'
        : item.type === 'POST_COMMENT'
          ? '내 여행일기에 댓글이 도착했어요.'
          : item.type === 'FRIEND_REQUEST'
            ? '메이트 요청이 도착했어요.'
            : item.type === 'FRIEND_ACCEPTED'
              ? '메이트 요청이 수락됐어요.'
              : '새로운 소식이 도착했어요.',
    postId: item.post_id === null ? undefined : String(item.post_id),
    read: item.read_at !== null,
    createdAt: item.created_at,
  }));
  return { notices, total: reply.total };
}
export const markNotificationsRead = (id?: string) =>
  apiRequest(id ? `/notifications/${id}` : '/notifications', 'PATCH', {
    isRead: true,
  });
export const getNotificationTarget = (id: string) =>
  apiRequest<{
    type: 'POST' | 'FRIEND_REQUEST';
    postId?: number;
    friendRequestId?: string;
  }>(`/notifications/${id}/target`);
