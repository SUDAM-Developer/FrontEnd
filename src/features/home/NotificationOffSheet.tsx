import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { padding } from '@/styles/measurement';
import { sheetStyles as s } from './notificationSheetStyles';

type NotificationOffSheetProps = {
  onClose: () => void;
  /** 알림 해제 동작. 시트가 닫힌 뒤 호출하며, 없으면 준비 중 안내를 표시합니다. */
  onTurnOff?: () => void;
};

/** 알림이 켜진 상태에서 여는 안내·해제 시트입니다. */
export function NotificationOffSheet({ onClose, onTurnOff }: NotificationOffSheetProps) {
  const insets = useSafeAreaInsets();
  const sheet = useBottomSheet();
  const [notice, setNotice] = useState(false);

  function turnOff() {
    if (!onTurnOff) {
      setNotice(true);
      return;
    }
    sheet.close(() => {
      onClose();
      onTurnOff();
    });
  }

  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="홈 화면 알림"
      dismissLabel="알림 안내 닫기"
      onDismiss={() => sheet.close(onClose)}
      style={s.sheet}
    >
      <View style={s.handle} />
      <ScrollView bounces={false}>
        <View style={s.content}>
          <View style={s.text}>
            <Text role="heading" style={s.title}>
              알림이 켜져있어요
            </Text>
            <Text style={s.description}>
              수업이 끝나면 기록 알림, 학부모님이 [입금했어요]를 누르거나 보강 날짜를 고르면 바로
              알려드려요.
            </Text>
          </View>
        </View>
        <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 36) + padding[20] }]}>
          {notice && (
            <Text role="alert" accessibilityLiveRegion="polite" style={s.notice}>
              알림 설정을 준비 중이에요. 이용 가능해지면 안내해 드릴게요.
            </Text>
          )}
          <ActionButton label="알림 끄기" onPress={turnOff} />
        </View>
      </ScrollView>
    </BottomSheet>
  );
}
