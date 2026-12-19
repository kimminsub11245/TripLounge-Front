import { documentBody } from '../diary/diary-document';
import type { Day, DraftAction, LoungeState } from './types';

type DayAction = Exclude<DraftAction, { type: 'draft' }>;

function editDay(day: Day, action: DayAction): Day {
  switch (action.type) {
    case 'photos-add': {
      const added = [...new Set(action.photos)]
        .filter((photo) => !day.photos.includes(photo))
        .slice(0, Math.max(0, 20 - day.photos.length));
      const photoDetails = { ...day.photoDetails };
      for (const photo of added) photoDetails[photo] = action.details[photo];
      return { ...day, photos: [...day.photos, ...added], photoDetails };
    }
    case 'draft-editor': {
      // 편집기가 이미 받은 사진만 삭제할 수 있다. 늦게 도착한 본문으로 삭제된 사진을 복원하지 않는다.
      const inDocument = new Set(
        action.blocks.flatMap((block) => block.type === 'photo' ? [block.photo] : []),
      );
      const photos = day.photos.filter(
        (photo) => !action.visiblePhotos?.includes(photo) || inDocument.has(photo),
      );
      const photoDetails = { ...day.photoDetails };
      for (const photo of day.photos) {
        if (!photos.includes(photo)) delete photoDetails[photo];
      }
      const blocks = action.blocks.filter(
        (block) => block.type !== 'photo' || photos.includes(block.photo),
      );
      return { ...day, blocks, body: documentBody(blocks), photos, photoDetails };
    }
    case 'photo-remove': {
      const photoDetails = { ...day.photoDetails };
      delete photoDetails[action.photo];
      return {
        ...day,
        photos: day.photos.filter((photo) => photo !== action.photo),
        photoDetails,
        blocks: day.blocks?.filter(
          (block) => block.type !== 'photo' || block.photo !== action.photo,
        ),
      };
    }
    case 'photo-location':
      // 자동 조회가 늦게 끝나더라도 사용자가 지정하거나 지운 위치를 덮지 않는다.
      if (!day.photos.includes(action.photo) || day.photoDetails?.[action.photo]?.locationSource) {
        return day;
      }
      return {
        ...day,
        photoDetails: { ...day.photoDetails, [action.photo]: action.info },
      };
    case 'draft-day':
      return {
        ...day,
        ...action.fields,
        photoDetails: action.fields.photoDetails
          ? { ...day.photoDetails, ...action.fields.photoDetails }
          : day.photoDetails,
      };
    case 'photo-details':
      if (!day.photos.includes(action.photo)) return day;
      return {
        ...day,
        photoDetails: {
          ...day.photoDetails,
          [action.photo]: { ...day.photoDetails?.[action.photo], ...action.info },
        },
      };
  }
}

export function draftReducer(state: LoungeState, action: DraftAction): LoungeState {
  if (action.type === 'draft') return { ...state, draft: action.draft };
  const { draft } = state;
  const key = draft.draftKey || draft.id;
  if (action.type === 'photos-add' || action.type === 'draft-editor') {
    if (action.draftKey !== key) return state;
  }
  if (action.type === 'photo-location' && action.draftKey && action.draftKey !== key) {
    return state;
  }
  const days = draft.days.map((day, index) =>
    index === action.day ? editDay(day, action) : day,
  );
  return { ...state, draft: { ...draft, days } };
}
