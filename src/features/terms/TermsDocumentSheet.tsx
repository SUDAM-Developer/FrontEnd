import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { sheetStyles } from '@/features/home/notificationSheetStyles';
import { semantic } from '@/styles/colors';
import { padding } from '@/styles/measurement';
import { typography } from '@/styles/typography';

type Props = {
  title: string;
  /** 약관 원문. 아직 등록되지 않았으면 안내 문구를 보여 줍니다. */
  body?: string;
  onClose: () => void;
};

const placeholder =
  '약관 원문이 아직 등록되지 않았어요. 현재 화면은 구현 확인용이며, 실제 가입 전에는 확정된 약관 원문을 연결해야 해요.';

/** T-02 약관 [보기]를 누르면 올라오는 전문 보기 시트입니다. */
export function TermsDocumentSheet({ title, body, onClose }: Props) {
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
          <ScrollView bounces={false} style={s.scroll}>
            <Text style={s.description}>{body || placeholder}</Text>
          </ScrollView>
        </View>
      </View>
      <View style={[sheetStyles.footer, { paddingBottom: Math.max(insets.bottom, 36) }]}>
        <ActionButton label="동의하고 닫기" onPress={close} />
      </View>
    </BottomSheet>
  );
}

const s = StyleSheet.create({
  body: { flexShrink: 1, paddingHorizontal: padding[24] },
  text: { flexShrink: 1, gap: 8 },
  scroll: { flexShrink: 1 },
  title: { ...typography.heading[1].bold, color: semantic.text.default.normal },
  description: { ...typography.body[4].medium, color: semantic.text.default.weak },
});
