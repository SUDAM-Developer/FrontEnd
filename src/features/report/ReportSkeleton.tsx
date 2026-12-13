import { View } from 'react-native';
import { s, skeleton } from './styles';

/** 리포트 목록 로딩 중 표시하는 스켈레톤 (구역 제목 + 카드 104 / 136) */
export function ReportSkeleton() {
  return (
    <View role="progressbar" accessibilityLabel="리포트 불러오는 중" aria-busy>
      <View aria-hidden style={s.sections}>
        <View style={s.section}>
          <View style={skeleton.title} />
          <View style={[skeleton.card, skeleton.short]} />
        </View>
        <View style={s.section}>
          <View style={skeleton.title} />
          <View style={[skeleton.card, skeleton.tall]} />
        </View>
      </View>
    </View>
  );
}
