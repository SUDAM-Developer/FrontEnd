import { StyleSheet } from 'react-native';
import { semantic as c } from '@/styles/colors';
import { typography as t } from '@/styles/typography';
import { gap, grid, lineWeight, padding, radius } from '@/styles/measurement';

/** 학생 목록 (Figma: T-16 학생 목록) */
export const s = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: c.surface.input },
  phone: { flex: 1, width: '100%', maxWidth: 390 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: grid.margin,
    paddingVertical: padding[12],
  },
  icon: { width: 24, height: 24 },
  title: { ...t.body[1].bold, color: c.text.default.strong, textAlign: 'center' },
  scroll: { flex: 1 },
  content: { flexGrow: 1 },
  area: { paddingHorizontal: grid.margin, paddingVertical: padding[12] },
  areaByStatus: { gap: gap[20] },
  section: { gap: gap[12] },
  sectionByStatus: { gap: gap[8] },
  sectionTitle: { ...t.body[4].semiBold, color: c.text.default.neutral },
  // 시안에서 저장해 둔 과외의 제목만 카드보다 8 들어가 있습니다.
  draftTitle: { paddingHorizontal: padding[8] },
  divider: { height: 16, backgroundColor: c.surface.default },
  card: {
    padding: padding[16],
    backgroundColor: c.surface.subtle,
    borderRadius: radius.medium,
  },
  cardActions: { marginTop: gap[12], gap: gap[8] },
  draftCard: { gap: gap[16] },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: gap[8],
  },
  cardInfo: { flex: 1, gap: gap[8] },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', columnGap: gap[8] },
  name: { ...t.body[2].bold, color: c.text.default.neutral },
  description: { ...t.body[3].semiBold, color: c.text.default.neutral, flexShrink: 1 },
  lessons: { gap: gap[2] },
  lessonText: { ...t.body[5].medium, color: c.text.default.neutral },
  completed: { ...t.body[5].semiBold },
  // 구분선 두께만큼 줄여 시안의 카드 높이를 맞춥니다.
  message: {
    borderTopWidth: lineWeight.regular,
    borderColor: c.border.default,
    paddingTop: padding[8] - lineWeight.regular,
  },
  messageText: { ...t.caption[1].medium, lineHeight: 16, color: c.text.default.weak },
  tag: { padding: padding[4], borderRadius: radius.small },
  tagText: { ...t.caption[1].medium, lineHeight: 16 },
  skeletonCard: { height: 100, backgroundColor: c.surface.disabled, borderRadius: radius.medium },
  error: {
    padding: padding[24],
    backgroundColor: c.surface.subtle,
    borderRadius: radius.medium,
    gap: gap[16],
  },
  errorText: { ...t.body[4].regular, color: c.text.default.weak },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: gap[4] },
  emptyTitle: { ...t.body[1].bold, color: c.text.default.strong, textAlign: 'center' },
  emptyText: { ...t.body[4].medium, color: c.text.default.weak, textAlign: 'center' },
});

export const tagTones = {
  warning: { background: c.border.warning, text: c.text.feedback.warning },
  success: { background: c.surface.success, text: c.text.feedback.success },
  neutral: { background: c.surface.disabled, text: c.text.default.weak },
} as const;

/** 새 과외 시작 시트 (Figma: bottomSheet/새과외시작하기) */
export const sheet = StyleSheet.create({
  sheet: {
    width: '100%',
    maxWidth: 390,
    height: 332,
    maxHeight: '95%',
    backgroundColor: '#FBFBFF',
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
    overflow: 'hidden',
  },
  handleArea: { alignItems: 'center', paddingVertical: padding[12] },
  handle: { width: 56, height: 4, borderRadius: radius.full, backgroundColor: c.border.default },
  body: { flex: 1 },
  texts: {
    gap: gap[8],
    paddingHorizontal: padding[24],
    paddingTop: padding[12],
    paddingBottom: padding[12],
  },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '700', color: c.text.default.normal },
  description: { fontSize: 14, lineHeight: 18, fontWeight: '500', color: c.text.default.weak },
  notice: { ...t.body[5].medium, color: c.text.brand.assistive },
  actions: {
    gap: gap[8],
    paddingHorizontal: padding[24],
    paddingTop: padding[20],
    backgroundColor: '#FBFBFF',
  },
});
