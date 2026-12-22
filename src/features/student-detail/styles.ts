import { StyleSheet } from 'react-native';
import { semantic } from '@/styles/colors';
import { gap, grid, lineWeight, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';

export const detailStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: semantic.surface.input, alignItems: 'center' },
  phone: { flex: 1, width: '100%', maxWidth: 390 },
  header: {
    height: 48,
    paddingHorizontal: grid.margin,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: { width: 24, height: 44, justifyContent: 'center' },
  backIcon: { width: 24, height: 24 },
  title: { ...typography.body[1].bold, color: semantic.text.default.strong },
  content: { paddingVertical: padding[12], gap: gap[12] },
  summary: {
    marginHorizontal: grid.margin,
    alignSelf: 'flex-start',
    borderRadius: radius.full,
    backgroundColor: semantic.surface.brand,
    paddingHorizontal: 10,
    paddingVertical: padding[8],
  },
  summaryText: { ...typography.caption[1].semiBold, color: semantic.text.brand.assistive },
  divider: { height: 12, backgroundColor: semantic.surface.default },
  // 구분선 아래 첫 묶음과의 간격은 24, 묶음 사이는 20입니다.
  section: { marginHorizontal: grid.margin, marginTop: gap[8], gap: gap[8] },
  heading: {
    ...typography.body[4].semiBold,
    color: semantic.text.default.neutral,
    paddingHorizontal: padding[8],
  },
  card: {
    paddingHorizontal: padding[16],
    paddingVertical: padding[20],
    gap: gap[20],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.subtle,
  },
  line: { height: lineWeight.subtle, backgroundColor: semantic.border.default },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: gap[12],
  },
  label: {
    ...typography.body[4].semiBold,
    color: semantic.text.default.neutral,
    flexShrink: 1,
  },
  value: {
    ...typography.body[4].medium,
    color: semantic.text.default.weak,
    textAlign: 'right',
    flex: 1,
  },
  pending: { color: semantic.text.feedback.warning },
  link: { ...typography.body[4].semiBold, color: semantic.text.brand.assistive },
  linkEnd: { flexDirection: 'row', alignItems: 'center', gap: gap[4] },
  linkValue: { ...typography.body[4].medium, color: semantic.text.default.weak },
  chevron: { width: 16, height: 16 },
  disabled: { opacity: 0.4 },
  empty: { ...typography.body[4].medium, color: semantic.text.default.weak },
  note: {
    ...typography.body[5].medium,
    color: semantic.text.default.neutral,
    paddingHorizontal: grid.margin,
  },
  warning: { gap: gap[12], paddingHorizontal: grid.margin },
  settingGroup: { gap: gap[4] },
  chipGroup: { gap: gap[12] },
  chips: { flexDirection: 'row', gap: gap[8] },
  chipSlot: { flex: 1 },
  // 스위치의 누르는 높이(44)가 줄 간격을 벌리지 않게 합니다.
  toggle: { marginVertical: -8 },
  helper: { ...typography.caption[1].medium, color: semantic.text.default.weak },
  footer: {
    paddingHorizontal: grid.margin,
    paddingVertical: padding[20],
    backgroundColor: semantic.surface.input,
  },
  // 높이가 없는 기준선입니다. 하단 버튼 영역 바로 위에 놓입니다.
  toastAnchor: { height: 0, zIndex: 1 },
  toasts: {
    position: 'absolute',
    left: padding[12],
    right: padding[12],
    bottom: padding[24],
    gap: gap[8],
    pointerEvents: 'none',
  },
  // 버튼 영역의 위 여백(20) 안으로 내려, 버튼과 12 떨어지게 합니다.
  toastsAboveButton: { bottom: gap[12] - padding[20] },
  toastItem: { position: 'relative', left: 0, right: 0, bottom: 0 },
  badge: { padding: padding[4], borderRadius: radius.small, flexShrink: 1 },
  badgeText: typography.body[5].medium,
  badgeLinked: { backgroundColor: semantic.surface.success },
  badgeWaiting: { backgroundColor: semantic.surface.warning },
  badgeIdle: { backgroundColor: semantic.surface.disabled },
  linkedText: { color: semantic.text.feedback.success },
  waitingText: { color: semantic.text.feedback.warning },
  idleText: { color: semantic.text.default.weak },
});
