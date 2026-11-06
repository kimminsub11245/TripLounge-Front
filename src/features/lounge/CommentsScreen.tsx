import { useCallback, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSession } from '../auth/session';
import { useLounge } from './store';
import {
  getComments,
  getReplies,
  createComment,
  updateComment,
  deleteComment,
  type Comment,
  type CommentPage,
} from './comment-api';
import { Avatar, Button, C, Heading, Page, S, Sheet } from './ui';

export function CommentsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useSession()?.user.id;
  const { state, loadPost } = useLounge();
  const post = state.posts.find((p) => p.id === id);
  const [comments, setComments] = useState<Comment[]>([]);
  const [total, setTotal] = useState(0);
  const [replies, setReplies] = useState<Record<number, CommentPage>>({});
  const [text, setText] = useState('');
  const [target, setTarget] = useState<{
    mode: 'edit' | 'reply';
    comment: Comment;
  } | null>(null);
  const [removing, setRemoving] = useState<Comment | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const generation = useRef(0);
  const load = useCallback(
    async (offset = 0) => {
      const reply = await getComments(id, offset);
      return reply;
    },
    [id],
  );
  const refresh = useCallback(async () => {
    const ticket = generation.current;
    setBusy(true);
    setError('');
    try {
      const reply = await load();
      if (ticket !== generation.current) return;
      setComments(reply.items);
      setTotal(reply.total);
      setReplies({});
    } catch (e) {
      if (ticket === generation.current)
        setError(
          e instanceof Error ? e.message : '댓글을 불러오지 못했어요.',
        );
    } finally {
      if (ticket === generation.current) setBusy(false);
    }
  }, [load]);
  useFocusEffect(
    useCallback(() => {
      generation.current++;
      setComments([]);
      setReplies({});
      setTotal(0);
      setTarget(null);
      setText('');
      setRemoving(null);
      if (userId && id) {
        const ticket = generation.current;
        void refresh();
        void loadPost(id).catch((e) => {
          if (ticket === generation.current) setError(e.message);
        });
      }
      return () => {
        generation.current++;
      };
    }, [userId, id, refresh, loadPost]),
  );
  const more = async (parent?: number) => {
    if (locked.current || busy) return;
    locked.current = true;
    setBusy(true);
    setError('');
    const ticket = generation.current;
    try {
      const offset =
        parent === undefined
          ? comments.length
          : replies[parent]?.items.length || 0;
      const page =
        parent === undefined
          ? await load(offset)
          : await getReplies(parent, offset);
      if (ticket !== generation.current) return;
      if (parent === undefined) {
        setComments((old) => [
          ...old,
          ...page.items.filter((c) => !old.some((p) => p.id === c.id)),
        ]);
        setTotal(page.total);
      } else
        setReplies((old) => ({
          ...old,
          [parent]: {
            ...page,
            items: [
              ...(old[parent]?.items || []),
              ...page.items.filter(
                (c) => !old[parent]?.items.some((p) => p.id === c.id),
              ),
            ],
          },
        }));
    } catch (e) {
      if (ticket === generation.current)
        setError(
          e instanceof Error ? e.message : '댓글을 불러오지 못했어요.',
        );
    } finally {
      locked.current = false;
      if (ticket === generation.current) setBusy(false);
    }
  };
  const save = async (deleting?: Comment) => {
    if (locked.current || busy || (!deleting && !text.trim())) return;
    locked.current = true;
    setBusy(true);
    setError('');
    const ticket = generation.current;
    try {
      if (deleting) await deleteComment(deleting.id);
      else if (target?.mode === 'edit')
        await updateComment(target.comment.id, text);
      else
        await createComment(
          id,
          text,
          target?.mode === 'reply' ? target.comment.id : undefined,
        );
      if (ticket !== generation.current) return;
      setText('');
      setTarget(null);
      setRemoving(null);
      // Saving succeeded; a refresh failure must not invite resubmitting the same comment.
      await refresh();
      if (ticket === generation.current) await loadPost(id);
    } catch (e) {
      if (ticket === generation.current)
        setError(
          e instanceof Error ? e.message : '댓글을 저장하지 못했어요.',
        );
    } finally {
      locked.current = false;
      if (ticket === generation.current) setBusy(false);
    }
  };
  const renderComment = (comment: Comment, reply = false) => (
    <View
      key={comment.id}
      style={[S.listRow, styles.commentRow, reply && { marginLeft: 24 }]}
    >
      <Avatar
        name={comment.author?.nickname || '여행자'}
        uri={comment.author?.avatarUrl}
      />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={S.body}>
          {comment.deletedAt
            ? '삭제된 댓글'
            : comment.author?.nickname || '여행자'}
        </Text>
        <Text style={S.small}>
          {new Date(comment.createdAt).toLocaleString('ko-KR')}
        </Text>
        <Text style={[S.body, { marginTop: 8 }]}>
          {comment.deletedAt ? '삭제된 댓글입니다.' : comment.content}
        </Text>
        <View style={styles.actions}>
          {!reply && !comment.deletedAt && (
            <CommentButton
              label="답글"
              disabled={busy}
              onPress={() => {
                setTarget({ mode: 'reply', comment });
                setText('');
              }}
            />
          )}
          {comment.isMine && !comment.deletedAt && (
            <>
              <CommentButton
                label="수정"
                disabled={busy}
                onPress={() => {
                  setTarget({ mode: 'edit', comment });
                  setText(comment.content);
                }}
              />
              <CommentButton
                label="삭제"
                disabled={busy}
                onPress={() => setRemoving(comment)}
              />
            </>
          )}
        </View>
        {!reply &&
          (comment.replyCount || 0) > 0 &&
          !replies[comment.id] && (
            <CommentButton
              label={`답글 ${comment.replyCount}개 보기`}
              disabled={busy}
              onPress={() => void more(comment.id)}
            />
          )}
      </View>
    </View>
  );
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Page
        title="댓글"
        bottom={
          <View style={styles.composer}>
            {target && (
              <View style={styles.editStatus}>
                <Text style={[S.small, { flex: 1 }]}>
                  {target.mode === 'edit'
                    ? '댓글 수정 중'
                    : `${target.comment.author?.nickname || '여행자'}님에게 답글`}
                </Text>
                <CommentButton
                  label="취소"
                  disabled={busy}
                  onPress={() => {
                    setTarget(null);
                    setText('');
                  }}
                />
              </View>
            )}
            <View style={S.row}>
              <TextInput
                value={text}
                onChangeText={setText}
                accessibilityLabel="댓글"
                placeholder="따뜻한 한마디를 남겨주세요"
                style={[S.input, styles.input]}
                maxLength={2000}
                editable={!busy}
              />
              <CommentButton
                primary
                label={target?.mode === 'edit' ? '수정' : '등록'}
                disabled={busy || !userId || !text.trim()}
                onPress={() => void save()}
              />
            </View>
          </View>
        }
      >
        <Text style={S.tag}>{post?.title || '여행일기'}</Text>
        <Heading
          title="함께 나눈 이야기"
          sub={`댓글 ${post?.commentCount ?? total}개`}
        />
        {error ? (
          <>
            <Text style={{ color: C.red }}>{error}</Text>
            <Button
              secondary
              label="다시 불러오기"
              disabled={busy}
              onPress={() => void refresh()}
            />
          </>
        ) : null}
        {!comments.length && !error && (
          <Text style={S.empty}>
            {busy
              ? '댓글을 불러오는 중이에요.'
              : '첫 이야기를 남겨주세요.'}
          </Text>
        )}
        <View style={S.group}>
          {comments.map((comment) => (
            <View key={comment.id}>
              {renderComment(comment)}
              {replies[comment.id]?.items.map((reply) =>
                renderComment(reply, true),
              )}
              {replies[comment.id] &&
                replies[comment.id].items.length <
                  replies[comment.id].total && (
                  <Button
                    secondary
                    label="답글 더 보기"
                    disabled={busy}
                    onPress={() => void more(comment.id)}
                  />
                )}
            </View>
          ))}
        </View>
        {comments.length < total && (
          <Button
            secondary
            label="댓글 더 보기"
            disabled={busy}
            onPress={() => void more()}
          />
        )}
      </Page>
      {removing && (
        <Sheet
          title="댓글 삭제"
          onClose={() => {
            if (!busy) setRemoving(null);
          }}
        >
          <Text style={S.sub}>이 댓글을 삭제할까요?</Text>
          {error ? <Text style={{ color: C.red }}>{error}</Text> : null}
          <Button
            secondary
            label="취소"
            disabled={busy}
            onPress={() => setRemoving(null)}
          />
          <Button
            danger
            label="삭제"
            disabled={busy}
            onPress={() => void save(removing)}
          />
        </Sheet>
      )}
    </KeyboardAvoidingView>
  );
}

function CommentButton({
  label,
  onPress,
  disabled = false,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        primary && styles.submit,
        { opacity: disabled ? 0.4 : pressed ? 0.65 : 1 },
      ]}
    >
      <Text style={[styles.actionText, primary && { color: 'white' }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  commentRow: { alignItems: 'flex-start', paddingVertical: 14 },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
  action: {
    minHeight: Platform.OS === 'web' ? 36 : 44,
    minWidth: 44,
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  actionText: {
    color: C.navy,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
  submit: {
    minHeight: 44,
    minWidth: 56,
    borderRadius: 10,
    backgroundColor: C.navy,
    paddingHorizontal: 14,
  },
  composer: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: 6 },
  editStatus: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    height: 44,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
});
