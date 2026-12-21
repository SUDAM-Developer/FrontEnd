import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { sheetStyles } from '@/features/home/notificationSheetStyles';
import { semantic } from '@/styles/colors';
import { padding } from '@/styles/measurement';
import { lineHeight, typography } from '@/styles/typography';
import { TERMS_EFFECTIVE_DATE } from './documents';

type Props = {
  title: string;
  /** 약관 원문. 비어 있으면 안내 문구를 보여 줍니다. */
  body?: string;
  /** 가입 화면에서는 '동의하고 닫기', 설정에서는 '닫기'를 씁니다. */
  confirmLabel?: string;
  onClose: () => void;
};

const placeholder = '약관 원문을 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.';

/** 조 · 항목 번호로 시작하는 줄은 소제목으로 굵게 보여 줍니다. */
const headingPattern = /^(제\d+조|\d+\))/;

/** 줄머리 `• `와 들여쓰기(공백 2칸마다 한 단계)를 살려 한 줄씩 그립니다. */
function DocumentLine({ line }: { line: string }) {
  if (!line.trim()) return <View style={s.gap} />;
  const depth = Math.floor((line.length - line.trimStart().length) / 2);
  const text = line.trim();
  const bullet = text.startsWith('• ');
  return (
    <View style={[s.line, { paddingLeft: depth * 16 }]}>
      {bullet && <Text style={s.bullet}>•</Text>}
      <Text style={[s.description, headingPattern.test(text) && s.heading, s.lineText]}>
        {bullet ? text.slice(2) : text}
      </Text>
    </View>
  );
}

/** T-02 · T-18 약관 · 방침 전문 보기 시트입니다. */
export function TermsDocumentSheet({
  title,
  body,
  confirmLabel = '동의하고 닫기',
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const sheet = useBottomSheet();
  const close = () => sheet.close(onClose);

  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel={title}
      dismissLabel="약관 전문 닫기"
      onDismiss={close}
      style={sheetStyles.sheet}
    >
      <View style={sheetStyles.handle} />
      <View style={s.body}>
        <View style={s.text}>
          <Text role="heading" style={s.title}>
            {title}
          </Text>
          <Text style={s.date}>시행일 {TERMS_EFFECTIVE_DATE}</Text>
          <ScrollView bounces={false} style={s.scroll}>
            {body ? (
              body.split('\n').map((line, index) => <DocumentLine key={index} line={line} />)
            ) : (
              <Text style={s.description}>{placeholder}</Text>
            )}
          </ScrollView>
        </View>
      </View>
      <View style={[sheetStyles.footer, { paddingBottom: Math.max(insets.bottom, 36) }]}>
        <ActionButton label={confirmLabel} onPress={close} />
      </View>
    </BottomSheet>
  );
}

const s = StyleSheet.create({
  body: { flexShrink: 1, paddingHorizontal: padding[24] },
  text: { flexShrink: 1, gap: 8 },
  scroll: { flexShrink: 1 },
  title: { ...typography.heading[1].bold, color: semantic.text.default.normal },
  date: { ...typography.caption[1].medium, color: semantic.text.default.weak },
  line: { flexDirection: 'row', gap: 6 },
  lineText: { flexShrink: 1 },
  gap: { height: lineHeight[13] },
  bullet: {
    ...typography.body[4].medium,
    lineHeight: lineHeight[13],
    color: semantic.text.default.weak,
  },
  description: {
    ...typography.body[4].medium,
    lineHeight: lineHeight[13],
    color: semantic.text.default.weak,
  },
  heading: { ...typography.body[4].semiBold, color: semantic.text.default.neutral },
});
