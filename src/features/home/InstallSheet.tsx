import { confirmInstalled } from './installGuidance';
import { useState } from 'react';
import { Image } from 'expo-image';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { semantic } from '@/styles/colors';
import { gap, lineWeight, padding } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import kebabImage from '../../../assets/images/kebab_16.svg';
import shareImage from '../../../assets/images/share_16.svg';
import { sheetStyles } from './notificationSheetStyles';

const instructions = [
  { browser: '아이폰 Safari', icon: shareImage, direction: '공유 버튼 → 홈 화면에 추가' },
  { browser: '안드로이드 Chrome', icon: kebabImage, direction: '더보기 버튼 → 홈 화면에 추가' },
];

type InstallSheetProps = {
  onClose: () => void;
  /** 알림 등록 동작. 알림 버튼을 누르면 즉시 호출하며, 없으면 준비 중 안내를 표시합니다. */
  onAllow?: () => void;
};

/** 홈 배너와 설정의 홈 화면 알림에서 함께 사용하는 안내 시트입니다. */
export function InstallSheet({ onClose, onAllow }: InstallSheetProps) {
  const insets = useSafeAreaInsets();
  const sheet = useBottomSheet();
  const [notice, setNotice] = useState(false);

  function allow() {
    if (!onAllow) {
      setNotice(true);
      return;
    }
    sheet.close(onClose);
    onAllow();
  }

  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="홈 화면에 수담 추가하기"
      dismissLabel="홈 화면 추가 안내 닫기"
      backdropColor="#0f111773"
      onDismiss={() => sheet.close(onClose)}
      style={sheetStyles.sheet}
    >
      <View style={sheetStyles.handle} />
      <ScrollView bounces={false}>
        <View style={sheetStyles.content}>
          <View style={sheetStyles.text}>
            <Text role="heading" style={sheetStyles.title}>
              홈 화면에 수담 추가하기
            </Text>
            <Text style={sheetStyles.description}>
              앱처럼 열리고 알림을 받을 수 있어요. 아이폰은 홈 화면에 추가해야 알림이 와요. (iOS
              16.4 이상)
            </Text>
          </View>
          <View style={s.instructions}>
            {instructions.map(({ browser, icon, direction }, index) => (
              <View key={browser} style={[s.instructionRow, index > 0 && s.divider]}>
                <Text style={s.browser}>{browser}</Text>
                <View style={s.direction}>
                  <Image source={icon} style={s.icon} accessible={false} />
                  <Text style={s.directionText}>{direction}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
        <View
          style={[sheetStyles.footer, { paddingBottom: Math.max(insets.bottom, 26) + padding[20] }]}
        >
          <Text style={s.hint}>추가한 뒤 알림 허용하기 버튼을 누르세요</Text>
          {notice && (
            <Text role="alert" accessibilityLiveRegion="polite" style={sheetStyles.notice}>
              알림 설정을 준비 중이에요. 이용 가능해지면 안내해 드릴게요.
            </Text>
          )}
          <ActionButton label="알림 허용하기" onPress={allow} />
          <ActionButton
            label="이미 홈 화면에 추가했어요"
            variant="text"
            onPress={() => {
              confirmInstalled();
              sheet.close(onClose);
            }}
          />
          <ActionButton label="나중에" variant="secondary" onPress={() => sheet.close(onClose)} />
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

const s = StyleSheet.create({
  instructions: {
    backgroundColor: semantic.surface.default,
    paddingHorizontal: padding[12],
    paddingVertical: padding[4],
  },
  instructionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: gap[8],
    rowGap: gap[4],
    paddingVertical: padding[16],
  },
  divider: { borderTopWidth: lineWeight.regular, borderTopColor: semantic.border.default },
  browser: { ...typography.body[4].medium, color: semantic.text.default.strong },
  direction: { flexDirection: 'row', alignItems: 'center', gap: gap[2] },
  icon: { width: 16, height: 16 },
  directionText: { ...typography.body[4].medium, color: semantic.text.default.normal },
  hint: {
    ...typography.caption[1].medium,
    lineHeight: 16,
    color: semantic.text.default.weak,
    textAlign: 'center',
  },
});
