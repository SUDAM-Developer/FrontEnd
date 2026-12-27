import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { s } from '@/features/makeup/styles';

type Props = {
  studentName: string;
  /** YYYY-MM-DD */
  date: string;
  canChangeTime: boolean;
  onMakeup: () => void;
  onChangeTime: () => void;
  onClose: () => void;
};

function dayLabel(date: string) {
  const day = new Date(`${date}T00:00:00Z`);
  return `${day.getUTCMonth() + 1}월 ${day.getUTCDate()}일 (${'일월화수목금토'[day.getUTCDay()]})`;
}

/** T-12 일정의 '조율하기'를 누르면 뜨는 시트입니다. 바깥을 누르면 닫힙니다. */
export function LessonAdjustSheet({
  studentName,
  date,
  canChangeTime,
  onMakeup,
  onChangeTime,
  onClose,
}: Props) {
  const sheet = useBottomSheet();
  const insets = useSafeAreaInsets();
  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="수업 조율"
      dismissLabel="수업 조율 시트 닫기"
      onDismiss={() => sheet.close(onClose)}
      style={s.sheet}
    >
      <View style={s.handle} />
      <Text role="heading" style={s.heading}>
        {dayLabel(date)} {studentName} 수업
      </Text>
      <Text style={[s.description, s.lastDescription]}>
        휴강하면 보강 날짜를 학부모님께 물어볼 수 있어요.
      </Text>
      <View style={[s.cta, { paddingBottom: Math.max(insets.bottom + 24, 52) }]}>
        <ActionButton label="휴강하고 보강 날짜 받기" onPress={onMakeup} />
        {canChangeTime && (
          <ActionButton label="시간만 바꾸기" variant="subtle" onPress={onChangeTime} />
        )}
      </View>
    </BottomSheet>
  );
}
