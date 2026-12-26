import { padding, gap, radius, lineWeight, unit } from '@/styles/measurement';
import { StyleSheet } from 'react-native';
import { primitive, semantic } from '@/styles/colors';
import { typography } from '@/styles/typography';

export const s = StyleSheet.create({
  safe: { flex: 1, width: '100%', backgroundColor: primitive.white[0] },
  header: {
    paddingHorizontal: padding[24],
    paddingVertical: padding[12],
    flexDirection: 'row',
    alignItems: 'center',
  },
  backIcon: { width: 24, height: 24 },
  headerTitle: {
    ...typography.body[1].bold,
    flex: 1,
    textAlign: 'center',
    color: semantic.text.default.strong,
  },
  spacer: { width: 24 },
  content: { paddingHorizontal: padding[24], paddingVertical: padding[12], gap: gap[28] },
  hero: { alignItems: 'center' },
  heroCopy: { alignSelf: 'stretch', gap: gap[8] },
  title: {
    ...typography.heading[1].bold,
    textAlign: 'center',
    color: semantic.text.default.neutral,
  },
  approvedTitle: { color: semantic.text.brand.assistive },
  subtitle: {
    ...typography.body[4].medium,
    textAlign: 'center',
    color: semantic.text.default.weak,
  },
  details: { gap: gap[12] },
  card: {
    gap: gap[12],
    backgroundColor: semantic.surface.subtle,
    borderRadius: radius.medium,
    paddingHorizontal: padding[12],
    paddingVertical: padding[20],
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: gap[12],
  },
  amountLabel: { ...typography.body[2].bold, color: semantic.text.default.neutral },
  amount: { ...typography.body[1].bold, color: semantic.text.brand.assistive },
  line: { height: lineWeight.subtle, backgroundColor: semantic.border.default },
  amountLine: { marginTop: unit[4] },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: gap[12],
  },
  label: { ...typography.body[4].semiBold, color: semantic.text.default.normal },
  value: {
    ...typography.body[4].medium,
    flex: 1,
    textAlign: 'right',
    color: semantic.text.default.neutral,
  },
  status: { ...typography.body[4].semiBold, color: semantic.text.default.weak },
  approved: { color: semantic.text.feedback.success },
  rejected: { color: semantic.text.feedback.warning },
  notice: {
    paddingHorizontal: padding[12],
    paddingVertical: padding[8],
    backgroundColor: semantic.surface.focused,
    borderRadius: radius.small,
  },
  noticeText: { ...typography.caption[1].medium, color: semantic.text.brand.assistive },
  footer: {
    paddingHorizontal: padding[24],
    paddingTop: padding[20],
    gap: gap[12],
    backgroundColor: primitive.white[0],
  },
});
