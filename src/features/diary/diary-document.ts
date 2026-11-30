import type { Day } from '../lounge/store';

export type TextRun = {
  text: string;
  bold?: boolean;
  color?: string;
  highlight?: string;
  size?: number;
};
export type DiaryBlock =
  | { type: 'text'; runs: TextRun[] }
  | { type: 'photo'; photo: string | number };

export function dayBlocks(day: Day): DiaryBlock[] {
  const blocks: DiaryBlock[] = day.blocks
    ? day.blocks.filter((block) => block.type !== 'photo' || day.photos.includes(block.photo))
    : [
      {
        type: 'text',
        runs: [
          {
            text: day.body,
            bold: day.bold,
            size: day.size,
            color: day.color ? '#365D88' : undefined,
            highlight: day.highlight ? '#FFF6C9' : undefined,
          },
        ],
      },
    ];
  const present = new Set(blocks.flatMap((block) => block.type === 'photo' ? [block.photo] : []));
  return [...blocks, ...day.photos.filter((photo) => !present.has(photo)).map((photo) => ({ type: 'photo' as const, photo }))];
}

export function documentBody(blocks: DiaryBlock[]) {
  return blocks
    .filter((block) => block.type === 'text')
    .map((block) => block.runs.map((run) => run.text).join(''))
    .join('\n');
}

export type DiaryEditorProps = {
  day: Day;
  onChange: (blocks: DiaryBlock[], visiblePhotos?: Day['photos']) => void;
  onAddPhoto: () => void;
  onPhoto: (index: number) => void;
};
