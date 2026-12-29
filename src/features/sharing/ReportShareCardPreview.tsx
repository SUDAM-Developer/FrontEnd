import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { ThumbnailCard } from '@/components/ThumbnailCard';
import { primitive, semantic } from '@/styles/colors';
import { typography } from '@/styles/typography';
import appIcon from '../../../assets/images/thumbnail-cards/kakao-profile.png';
import { reportCardDetails, type ReportShareSummary } from './message';

/** Figma의 3008:64363 카카오 정산 리포트 카드 미리보기입니다. 실제 전송은 카카오 SDK가 렌더링합니다. */
export function ReportShareCardPreview({
  summary,
  buttonLabel,
}: {
  summary: ReportShareSummary;
  buttonLabel: string | null;
}) {
  const { header, body, items } = reportCardDetails(summary);
  return (
    <View style={s.chat}>
      <View style={s.card}>
        <View style={s.header}>
          <Text style={s.headerText}>{header}</Text>
        </View>
        <ThumbnailCard type="report" />
        <View style={s.content}>
          <Text style={s.body}>{body}</Text>
          <View style={s.table}>
            {items.map(({ item, itemOp }) => (
              <View style={s.row} key={item}>
                <Text style={s.label}>{item}</Text>
                <Text style={s.value}>{itemOp}</Text>
              </View>
            ))}
          </View>
          {Boolean(buttonLabel) && (
            <View style={s.button}>
              <Text style={s.buttonText}>{buttonLabel}</Text>
            </View>
          )}
        </View>
        <View style={s.footer}>
          <Image source={appIcon} style={s.icon} contentFit="contain" />
          <Text style={s.label}>수담</Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  chat: { backgroundColor: '#BFD5E9', padding: 12, borderRadius: 8, alignItems: 'center' },
  card: {
    width: '100%',
    maxWidth: 314,
    backgroundColor: primitive.white[0],
    borderRadius: 12,
    overflow: 'hidden',
  },
  header: {
    backgroundColor: '#FFE400',
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 53,
    justifyContent: 'center',
  },
  headerText: { ...typography.body[1].semiBold, color: semantic.text.default.normal },
  content: { gap: 11, paddingHorizontal: 16, paddingVertical: 11 },
  body: { ...typography.body[2].medium, color: semantic.text.default.normal },
  table: { backgroundColor: semantic.surface.default, borderRadius: 6, padding: 10, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  label: { ...typography.body[2].medium, color: semantic.text.default.weak, flexShrink: 1 },
  value: { ...typography.body[2].medium, color: semantic.text.default.strong, textAlign: 'right' },
  button: {
    backgroundColor: semantic.surface.default,
    borderRadius: 6,
    alignItems: 'center',
    paddingVertical: 14,
  },
  buttonText: { ...typography.body[2].semiBold, color: semantic.text.default.neutral },
  footer: {
    borderTopWidth: 1,
    borderTopColor: semantic.border.subtle,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 6,
  },
  icon: { width: 24, height: 24, borderRadius: 6 },
});
