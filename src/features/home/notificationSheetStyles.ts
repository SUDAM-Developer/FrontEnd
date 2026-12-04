import { StyleSheet } from 'react-native';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';

/** 알림 켜기·끄기 시트가 함께 쓰는 스타일 */
export const sheetStyles = StyleSheet.create({
  sheet: {
    width: '100%',
    maxWidth: 390,
    maxHeight: '90%',
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
    backgroundColor: semantic.surface.subtle,
    overflow: 'hidden',
  },
  handle: {
    width: 56,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: semantic.border.default,
    alignSelf: 'center',
    marginTop: padding[12],
    marginBottom: padding[24],
  },
  content: { paddingHorizontal: padding[24], gap: gap[16] },
  text: { gap: 9 },
  title: { ...typography.heading[1].bold, color: semantic.text.default.strong },
  description: { ...typography.body[4].medium, color: semantic.text.default.weak },
  footer: {
    marginTop: gap[12],
    paddingHorizontal: padding[24],
    paddingTop: padding[20],
    gap: gap[8],
    backgroundColor: semantic.surface.input,
  },
  notice: {
    ...typography.caption[1].medium,
    lineHeight: 16,
    color: semantic.text.brand.normal,
    textAlign: 'center',
  },
});
