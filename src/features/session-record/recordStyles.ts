import { StyleSheet } from 'react-native';
import { semantic as c } from '@/styles/colors';
import { gap, grid, lineWeight, padding, radius } from '@/styles/measurement';
import { typography as t } from '@/styles/typography';

/** T-10 기록 입력 화면과 교재 등록 카드 전용. 다른 화면이 함께 쓰는 값은 styles.ts에 있습니다. */
export const r = StyleSheet.create({
  header: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: grid.margin,
  },
  headerTitle: { ...t.body[1].bold, color: c.text.default.strong },
  // 누르는 영역은 44px이고, 화살표(24px)는 화면 왼쪽에서 24px에 놓입니다.
  back: {
    position: 'absolute',
    left: 14,
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: { width: 24, height: 24 },
  cancelLesson: {
    position: 'absolute',
    right: grid.margin,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: padding[12],
  },
  cancelLessonText: { ...t.body[3].semiBold, color: c.action.default },
  content: {
    paddingHorizontal: grid.margin,
    paddingTop: padding[16],
    paddingBottom: padding[24],
  },
  student: { ...t.body[3].semiBold, color: c.text.default.normal, marginBottom: gap[4] },
  recordHint: { ...t.body[5].medium, color: c.text.default.weak, marginTop: gap[8] },
  lessonTitle: { ...t.heading[1].bold, color: c.text.default.normal },
  track: {
    flexDirection: 'row',
    gap: gap[2],
    marginTop: gap[20],
    marginBottom: gap[12],
    paddingHorizontal: padding[4],
  },
  segment: { flex: 1, height: 6, borderRadius: radius.small, backgroundColor: c.surface.disabled },
  filledSegment: { backgroundColor: c.icon.brand },
  progressText: {
    ...t.caption[1].medium,
    color: c.text.default.normal,
    paddingHorizontal: padding[4],
    marginBottom: gap[20],
  },
  section: { marginBottom: gap[20] },
  label: {
    ...t.body[5].semiBold,
    color: c.text.default.neutral,
    paddingHorizontal: padding[8],
    marginBottom: gap[8],
  },
  emptyBooksLabel: { marginBottom: gap[12] },
  required: { color: c.text.brand.assistive },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: gap[8] },
  shortChip: { width: 58 },
  editor: {
    marginHorizontal: padding[4],
    marginBottom: gap[12],
    borderRadius: radius.large,
    backgroundColor: c.surface.subtle,
  },
  editorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: padding[16],
    marginBottom: gap[2],
  },
  editorTitle: { ...t.body[3].semiBold, color: c.text.default.normal },
  editorActions: { flexDirection: 'row', alignItems: 'center' },
  editorAction: { height: 24, justifyContent: 'center', paddingHorizontal: padding[12] },
  register: { ...t.body[4].semiBold, color: c.action.default },
  cancel: { ...t.body[4].medium, color: c.text.default.weak },
  divider: { height: lineWeight.subtle, backgroundColor: c.border.default },
  editorBody: { padding: padding[16], marginTop: gap[2], gap: gap[4] },
  unitGroup: { paddingVertical: padding[12], gap: gap[8] },
  unitLabel: { paddingHorizontal: padding[4], marginBottom: 0 },
  unitChips: { flexDirection: 'row', flexWrap: 'wrap', gap: gap[4], paddingVertical: 1 },
  narrowChip: { width: 52 },
  footer: {
    paddingHorizontal: grid.margin,
    paddingTop: padding[20],
    paddingBottom: padding[24],
    gap: gap[12],
    backgroundColor: c.surface.input,
  },
});
