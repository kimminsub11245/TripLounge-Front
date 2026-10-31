import { useState } from 'react';
import { Text, TextInput } from 'react-native';
import { Button, Page, S, C } from './ui';
import type { Post } from './store';
export function TripDates({
  draft,
  onNext,
}: {
  draft: Post;
  onNext: (post: Post) => void;
}) {
  const [start, setStart] = useState(
    draft.startDate || new Date().toISOString().slice(0, 10),
  );
  const [end, setEnd] = useState(draft.endDate || start);
  const [city, setCity] = useState(draft.city);
  const [error, setError] = useState('');
  function next() {
    const valid = (value: string) =>
      /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      Number.isFinite(Date.parse(value)) &&
      new Date(value).toISOString().slice(0, 10) === value;
    if (!valid(start) || !valid(end)) {
      setError('날짜를 YYYY-MM-DD 형식으로 입력해 주세요.');
      return;
    }
    const count = (Date.parse(end) - Date.parse(start)) / 86400000 + 1;
    if (count < 1 || count > 30) {
      setError('여행 기간은 1~30일로 선택해 주세요.');
      return;
    }
    const days = Array.from({ length: count }, (_, i) => ({
      ...(draft.days[i] || {
        title: '',
        body: '',
        photos: [],
        bold: false,
        color: false,
        highlight: false,
        size: 15,
      }),
      date: new Date(Date.parse(start) + i * 86400000)
        .toISOString()
        .slice(0, 10),
    }));
    onNext({
      ...draft,
      city,
      startDate: start,
      endDate: end,
      start: Number(start.slice(-2)),
      end: Number(end.slice(-2)),
      days,
    });
  }
  return (
    <Page
      title="여행 날짜"
      bottom={<Button label="일기 작성하기" onPress={next} />}
    >
      <Text style={S.label}>여행지</Text>
      <TextInput
        style={S.input}
        value={city}
        onChangeText={setCity}
        accessibilityLabel="여행지"
      />
      <Text style={S.label}>시작일</Text>
      <TextInput
        style={S.input}
        value={start}
        onChangeText={setStart}
        placeholder="2026-10-19"
        accessibilityLabel="여행 시작일"
      />
      <Text style={S.label}>마지막 날</Text>
      <TextInput
        style={S.input}
        value={end}
        onChangeText={setEnd}
        placeholder="2026-10-21"
        accessibilityLabel="여행 종료일"
      />
      <Text style={{ color: C.red }}>{error}</Text>
    </Page>
  );
}
