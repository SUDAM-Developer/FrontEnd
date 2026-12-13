import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { s } from './styles';
/** 최초 조회가 300ms 이상 걸릴 때만 스켈레톤을 표시합니다. */
export function DiagnosisLoading() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 300);
    return () => clearTimeout(timer);
  }, []);
  if (!visible) return <View style={{ flex: 1 }} />;
  return (
    <ScrollView accessibilityLabel="소개서 진단을 불러오는 중" contentContainerStyle={s.content}>
      <Text role="status" style={{ fontSize: 0, height: 0 }}>
        소개서 진단을 불러오는 중이에요
      </Text>
      <View style={s.intro}>
        <View style={[s.skeleton, s.skeletonChip]} />
        <View style={[s.skeleton, { height: 26, width: '90%', marginTop: 12 }]} />
        <View style={[s.skeleton, { height: 36, marginTop: 4 }]} />
        <View style={[s.skeleton, { height: 608, marginTop: 24, borderRadius: 8 }]} />
      </View>
      <View style={s.divider} />
      <View style={s.previewHeader}>
        <View style={[s.skeleton, { width: 90, height: 18 }]} />
        <View style={[s.skeleton, { height: 52, marginTop: 12 }]} />
      </View>
      {Array.from({ length: 8 }, (_, index) => (
        <View key={index} style={[s.section, { paddingBottom: 50 }]}>
          <View style={[s.skeleton, { width: 72, height: 18 }]} />
          <View style={[s.skeleton, { height: index === 0 ? 96 : 52, marginTop: 8 }]} />
        </View>
      ))}
    </ScrollView>
  );
}
