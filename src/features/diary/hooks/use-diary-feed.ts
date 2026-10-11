import { useCallback, useEffect, useRef, useState } from 'react';
import { demoFeed } from '../data/demo-feed';
import type { DiaryFeedQuery, DiaryFeedSource, DiarySummary } from '../types';

export function useDiaryFeed(query: DiaryFeedQuery, source: DiaryFeedSource = demoFeed) {
  const [items, setItems] = useState<DiarySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);

  const load = useCallback(async (refresh = false) => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setError(null);
    setLoading(!refresh);
    setRefreshing(refresh);
    try {
      const result = await source.list({ search: query.search, sort: query.sort }, controller.signal);
      if (!controller.signal.aborted) setItems(result);
    } catch {
      if (!controller.signal.aborted) setError('여행일기를 불러오지 못했어요. 다시 시도해 주세요.');
    } finally {
      if (!controller.signal.aborted) { setLoading(false); setRefreshing(false); }
    }
  }, [source, query.search, query.sort]);

  useEffect(() => {
    // Debounce typing before asking the data source for another list.
    const timer = setTimeout(() => { void load(); }, 150);
    return () => { clearTimeout(timer); request.current?.abort(); };
  }, [load]);

  return { items, loading, refreshing, error, refresh: () => { void load(true); }, retry: () => { void load(); } };
}
