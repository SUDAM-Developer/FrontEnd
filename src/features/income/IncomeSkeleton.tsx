import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { s } from './styles';
import { incomeFilters } from './types';
import { Text } from 'react-native';
export function IncomeSkeleton() {
  return (
    <View role="progressbar" accessibilityLabel="수입 정보 불러오는 중" aria-busy>
      <View aria-hidden>
        <View style={s.summary}>
          <View style={[s.skeleton, s.skeletonLabel]} />
          <View style={[s.skeleton, s.skeletonSummary]} />
          <View style={s.totals}>
            {[0, 1].map((index) => (
              <View key={index} style={s.totalColumn}>
                <View style={[s.skeleton, { width: 54, height: 16 }]} />
                <View style={[s.skeleton, { height: 22, width: 80, marginTop: 4 }]} />
              </View>
            ))}
          </View>
        </View>
        <View style={s.sectionDivider} />
        <View style={s.students}>
          <View style={[s.skeleton, { height: 22, width: 60, marginBottom: 12 }]} />
          <View style={s.tabs}>
            {incomeFilters.map((item, index) => (
              <View key={item.id} style={[s.tab, index === 0 && s.activeTab]}>
                <Text style={[s.tabText, index === 0 && s.activeTabText]}>{item.label}</Text>
              </View>
            ))}
          </View>
          {[0, 1].map((index) => (
            <View key={index}>
              <View style={[s.skeleton, { width: 48, height: 18, marginBottom: 8 }]} />
              <View style={[s.skeleton, s.skeletonCard]} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

export function DelayedIncomeSkeleton() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 300);
    return () => clearTimeout(timer);
  }, []);
  return visible ? (
    <IncomeSkeleton />
  ) : (
    <View role="status" accessibilityLabel="수입 정보 불러오는 중" style={{ minHeight: 160 }} />
  );
}
