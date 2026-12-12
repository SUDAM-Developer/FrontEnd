import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { s } from './styles';
export function ParentMakeupLoading() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 300);
    return () => clearTimeout(timer);
  }, []);
  return (
    <SafeAreaView style={s.safe}>
      <View style={{ flex: 1, padding: 30 }}>
        {visible && (
          <View
            role="progressbar"
            accessibilityLabel="보강 후보 불러오는 중"
            style={{ gap: 12, paddingTop: 32 }}
          >
            <Text style={s.title}>보강 날짜를 골라 주세요</Text>
            {[0, 1, 2, 3].map((key) => (
              <View key={key} style={s.skeleton} />
            ))}
          </View>
        )}
      </View>
      <View style={[s.footer, { paddingBottom: 24 }]}>
        <ActionButton label="이 날짜로 확정하기" fullWidth disabled />
      </View>
    </SafeAreaView>
  );
}
