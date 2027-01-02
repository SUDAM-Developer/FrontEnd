import type { ExtraBook, ScheduleDraft, TextbookDraft } from './createModel';
export const textbookUnits = ['Unit', '단원', 'Chapter', 'Page', '회', '기타'] as const;
export type BookInput = { name: string; unit: string | null; customUnit: string; progress: string };
const codes: Record<string, string> = {
  Unit: 'UNIT',
  단원: 'SECTION',
  Chapter: 'CHAPTER',
  Page: 'PAGE',
  회: 'ROUND',
  기타: 'CUSTOM',
};
const labels: Record<string, string> = Object.fromEntries(
  Object.entries(codes).map(([label, code]) => [code, label]),
);
export const emptyBookInput = (): BookInput => ({
  name: '',
  unit: null,
  customUnit: '',
  progress: '',
});
export function extraBookInput(book: ExtraBook): BookInput {
  return {
    name: book.name,
    unit: labels[book.progressUnit] ?? '기타',
    customUnit: book.customUnitLabel ?? '',
    progress: book.startPosition === undefined ? '' : String(book.startPosition),
  };
}
export function textbookInputs(
  draft: TextbookDraft | null | undefined,
  extras: ExtraBook[] = [],
): BookInput[] {
  return [
    {
      name: draft?.title ?? '',
      unit: draft?.unit ?? null,
      customUnit: draft?.otherUnit ?? '',
      progress: draft?.currentProgress ?? '',
    },
    ...(draft?.extraBooks ?? extras).map(extraBookInput),
  ];
}
export function validBookInput(book: BookInput, first = false) {
  return (
    !!book.name.trim() &&
    book.name.trim().length <= 20 &&
    !!book.unit &&
    textbookUnits.includes(book.unit as (typeof textbookUnits)[number]) &&
    (book.unit !== '기타' || (!!book.customUnit.trim() && book.customUnit.trim().length <= 5)) &&
    ((!first && book.progress === '') ||
      (/^\d+$/.test(book.progress) && Number(book.progress) <= 2147483647))
  );
}
export function textbookDraft(books: BookInput[], schedules: ScheduleDraft[]): TextbookDraft {
  const first = books[0] ?? emptyBookInput();
  return {
    title: first.name,
    unit: first.unit,
    otherUnit: first.customUnit,
    currentProgress: first.progress,
    schedules,
    extraBooks: books.slice(1).map((book) => ({
      name: book.name,
      progressUnit: codes[book.unit ?? ''] ?? 'CUSTOM',
      ...(book.unit === '기타' ? { customUnitLabel: book.customUnit } : {}),
      ...(book.progress === '' ? {} : { startPosition: Number(book.progress) }),
    })),
  };
}
