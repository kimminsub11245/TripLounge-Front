export function postCreatedLabel(createdAt?: string) {
  if (!createdAt) return '작성일 정보 없음';
  const date = new Date(createdAt);
  if (!Number.isFinite(date.getTime())) return '작성일 정보 없음';
  return `작성 ${date.toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })}`;
}
