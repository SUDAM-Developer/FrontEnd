import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { AppGraphic } from '@/components/AppGraphic';
import { semantic as c } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography as t } from '@/styles/typography';
import { formatRecordDate } from './model';

type Props = {
  studentName: string;
  scheduledDate: string;
  recordDate: string;
  onConnect: () => void;
  onExtra: () => void;
  onPickDate: () => void;
  onBack: () => void;
};

/** T-10 연결 선택 문구에 공통 confirmDialog의 여백·요약·버튼 규격을 적용합니다. */
export function RecordConnectionPrompt({
  studentName,
  scheduledDate,
  recordDate,
  onConnect,
  onExtra,
  onPickDate,
  onBack,
}: Props) {
  const title = `${formatRecordDate(scheduledDate).split(' ').slice(0, 2).join(' ')} 수업으로 기록할까요?`;
  return (
    <SafeAreaView style={s.overlay}>
      <ScrollView
        style={s.viewport}
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <View role="dialog" accessibilityLabel={title} accessibilityViewIsModal style={s.dialog}>
          <View>
            <AppGraphic name="caution" size={100} style={s.graphic} />
            <View style={s.heading}>
              <Text role="heading" style={s.title}>
                {title}
              </Text>
              <Text style={s.description}>추가 회차로 기록하면 예정 수업은 그대로 남아요.</Text>
            </View>
            <View style={s.summary}>
              {(
                [
                  ['학생', studentName],
                  ['예정 수업', formatRecordDate(scheduledDate)],
                  ['기록 날짜', formatRecordDate(recordDate)],
                ] as const
              ).map(([label, value]) => (
                <View key={label} style={s.row}>
                  <Text style={s.label}>{label}</Text>
                  <Text style={s.value}>{value}</Text>
                </View>
              ))}
            </View>
          </View>
          <View style={s.buttons}>
            <ActionButton label="그 수업으로" size="M" fullWidth onPress={onConnect} />
            <ActionButton
              label="추가 회차로"
              size="M"
              fullWidth
              variant="secondary"
              onPress={onExtra}
            />
          </View>
          <View style={s.navigation}>
            <Pressable role="button" onPress={onPickDate} style={s.link}>
              <Text style={s.linkText}>날짜 다시 선택</Text>
            </Pressable>
            <Pressable role="button" onPress={onBack} style={s.link}>
              <Text style={s.linkText}>돌아가기</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#2D303D80' },
  viewport: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: padding[24] },
  dialog: {
    width: '100%',
    maxWidth: 342,
    borderRadius: radius.large,
    backgroundColor: c.surface.subtle,
    padding: padding[24],
    gap: gap[20],
  },
  graphic: { alignSelf: 'center' },
  heading: { gap: gap[8], marginBottom: gap[20] },
  title: { ...t.heading[1].bold, color: c.text.default.neutral, textAlign: 'center' },
  description: { ...t.body[4].medium, color: c.text.default.weak, textAlign: 'center' },
  summary: {
    backgroundColor: c.surface.default,
    padding: padding[16],
    gap: gap[12],
    borderRadius: radius.small,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: gap[12] },
  label: { ...t.body[4].medium, color: c.text.default.weak },
  value: { flex: 1, ...t.body[4].semiBold, color: c.text.default.neutral, textAlign: 'right' },
  buttons: { gap: gap[8] },
  navigation: { flexDirection: 'row', gap: gap[8] },
  link: { flex: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  linkText: { ...t.body[5].medium, color: c.text.brand.assistive },
});
