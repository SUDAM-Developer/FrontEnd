import { Platform, StyleSheet, View } from 'react-native';
import { semantic } from '@/styles/colors';
import { gap } from '@/styles/measurement';

/**
 * 하단 버튼 영역 바로 위를 덮는 그라데이션입니다. (시안의 Bottom Dim)
 * 버튼 영역의 첫 자식으로 넣으면 그 위로 스크롤되는 내용이 배경색에 자연스럽게 묻힙니다.
 * color에는 버튼 영역의 배경색을 6자리 hex로 넘깁니다.
 */
export function BottomDim({ color = semantic.surface.input }: { color?: string }) {
  const gradient = `linear-gradient(to bottom, ${color}00, ${color})`;

  return (
    <View
      style={[
        s.dim,
        Platform.select({
          web: { backgroundImage: gradient },
          default: { experimental_backgroundImage: gradient },
        }),
      ]}
    />
  );
}

const s = StyleSheet.create({
  dim: {
    position: 'absolute',
    bottom: '100%',
    left: 0,
    right: 0,
    height: gap[16],
    pointerEvents: 'none',
  },
});
