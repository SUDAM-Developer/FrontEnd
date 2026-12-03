import { Image } from 'expo-image';
import { Text, View } from 'react-native';
import { empty } from './styles';
import type { ReportFilter } from './types';
// SVG로는 폴더 앞면의 배경 흐림 효과가 빠져서 PNG(4배)를 씁니다. 배경은 카드 색(surface.subtle)입니다.
import emptyGraphic from '../../../assets/images/report-empty.png';

const titles: Record<ReportFilter, string> = {
  all: '아직 정산 리포트가 없어요',
  unsent: '발송 전인 리포트가 없어요',
  sent: '발송 완료된 리포트가 없어요',
};

/** 보여 줄 리포트가 없을 때 표시합니다. 리포트가 하나도 없으면 filter는 all입니다. */
export function ReportEmpty({ filter }: { filter: ReportFilter }) {
  return (
    <View style={empty.card}>
      <View style={empty.texts}>
        <Text role="heading" style={empty.title}>
          {titles[filter]}
        </Text>
        {filter === 'all' && (
          <Text style={empty.description}>첫 정산은 마지막 수업 후에 가능해요</Text>
        )}
      </View>
      <Image source={emptyGraphic} style={empty.graphic} aria-hidden />
    </View>
  );
}
