import { StyleSheet } from 'react-native';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
export const publicStyles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: semantic.surface.input },
  content: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    padding: padding[24],
    gap: gap[20],
    paddingBottom: gap[40],
  },
  title: { ...typography.heading[1].bold, color: semantic.text.default.strong },
  heading: { ...typography.body[2].semiBold, color: semantic.text.default.strong },
  card: {
    padding: padding[16],
    gap: gap[12],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.subtle,
  },
  text: { ...typography.body[4].medium, color: semantic.text.default.neutral },
  note: { ...typography.body[4].medium, color: semantic.text.brand.assistive },
});
