import { apiRequest } from '../auth/session';
export type Comment = {
  id: number;
  parentCommentId: number | null;
  content: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  author: { nickname: string; avatarUrl: string | null } | null;
  isMine: boolean;
  replyCount?: number;
};
export type CommentPage = { items: Comment[]; total: number };
export const getComments = (postId: string, offset = 0) =>
  apiRequest<CommentPage>(
    `/posts/${postId}/comments?limit=20&offset=${offset}`,
  );
export const getReplies = (commentId: number, offset = 0) =>
  apiRequest<CommentPage>(
    `/comments/${commentId}/replies?limit=20&offset=${offset}`,
  );
export const createComment = (
  postId: string,
  content: string,
  parentCommentId?: number,
) =>
  apiRequest<Comment>(`/posts/${postId}/comments`, 'POST', {
    content: content.trim(),
    ...(parentCommentId === undefined ? {} : { parentCommentId }),
  });
export const updateComment = (id: number, content: string) =>
  apiRequest<Comment>(`/comments/${id}`, 'PATCH', {
    content: content.trim(),
  });
export const deleteComment = (id: number) =>
  apiRequest(`/comments/${id}`, 'DELETE');
