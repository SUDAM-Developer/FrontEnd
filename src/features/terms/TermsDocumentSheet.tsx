import { useEffect, useRef, useState } from 'react';
import {
  PanResponder,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomDim } from '@/components/BottomDim';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { sheetStyles } from '@/features/home/notificationSheetStyles';
import { semantic } from '@/styles/colors';
import { padding } from '@/styles/measurement';
import { lineHeight, typography } from '@/styles/typography';

type Props = {
  title: string;
  /** 약관 원문. 비어 있으면 안내 문구를 보여 줍니다. */
  body?: string;
  /** 가입 화면에서는 '동의하고 닫기', 설정에서는 '닫기'를 씁니다. */
  confirmLabel?: string;
  /** 하단 버튼으로 닫을 때만 부릅니다. 바깥을 눌러 닫으면 부르지 않습니다. */
  onConfirm?: () => void;
  onClose: () => void;
};

const MIN_RATIO = 0.4;
const MAX_RATIO = 0.9;

const placeholder = '약관 원문을 불러오지 못했어요. 잠시 뒤에 다시 열어 주세요.';

/** 조 · 항목 번호로 시작하는 줄은 소제목으로 굵게 보여 줍니다. */
const headingPattern = /^(제\d+조|\d+\))/;

/** 줄머리 `• `와 들여쓰기(공백 2칸마다 한 단계)를 살려 한 줄씩 그립니다. */
function DocumentLine({ line }: { line: string }) {
  if (!line.trim()) return <View style={s.gap} />;
  const depth = Math.floor((line.length - line.trimStart().length) / 2);
  const text = line.trim();
  const bullet = text.startsWith('• ');
  return (
    <View style={[s.line, { paddingLeft: depth * 16 }]}>
      {bullet && <Text style={s.bullet}>•</Text>}
      <Text style={[s.description, headingPattern.test(text) && s.heading, s.lineText]}>
        {bullet ? text.slice(2) : text}
      </Text>
    </View>
  );
}

/** T-02 · T-18 약관 · 방침 전문 보기 시트입니다. */
export function TermsDocumentSheet({
  title,
  body,
  confirmLabel = '동의하고 닫기',
  onConfirm,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const sheet = useBottomSheet();
  const close = () => sheet.close(onClose);
  const confirm = () =>
    sheet.close(() => {
      onConfirm?.();
      onClose();
    });
  const { height: windowHeight } = useWindowDimensions();
  const minHeight = windowHeight * MIN_RATIO;
  const maxHeight = windowHeight * MAX_RATIO;
  /** 손잡이를 끌어 정한 높이입니다. null이면 내용에 맞춰 최대 90%까지 자랍니다. */
  const [resized, setResized] = useState<number | null>(null);
  const measured = useRef(0);
  const start = useRef(0);
  const limits = useRef({ minHeight, maxHeight });
  useEffect(() => {
    limits.current = { minHeight, maxHeight };
  }, [minHeight, maxHeight]);

  // ref는 손가락을 움직일 때의 콜백에서만 읽으며 렌더 중에는 읽지 않습니다.
  // eslint-disable-next-line react-hooks/refs
  const [dragHandle] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        start.current = measured.current;
      },
      onPanResponderMove: (_, { dy }) => {
        // 위로 끌면 길어지고 아래로 끌면 짧아집니다.
        const { minHeight: min, maxHeight: max } = limits.current;
        setResized(Math.min(max, Math.max(min, start.current - dy)));
      },
    }),
  );

  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel={title}
      dismissLabel="약관 전문 닫기"
      onDismiss={close}
      style={[sheetStyles.sheet, resized !== null && { height: resized }]}
    >
      <View
        style={[s.frame, resized !== null && s.frameFill]}
        onLayout={({ nativeEvent }) => {
          measured.current = nativeEvent.layout.height;
        }}
      >
        <View style={s.grip} accessibilityLabel="시트 높이 조절" {...dragHandle.panHandlers}>
          <View style={sheetStyles.handle} />
        </View>
        <View style={[s.body, resized !== null && s.bodyGrow]}>
          <View style={s.text}>
            <Text role="heading" style={s.title}>
              {title}
            </Text>
            <ScrollView bounces={false} style={s.scroll}>
              {body ? (
                body.split('\n').map((line, index) => <DocumentLine key={index} line={line} />)
              ) : (
                <Text style={s.description}>{placeholder}</Text>
              )}
            </ScrollView>
          </View>
        </View>
        <View style={[sheetStyles.footer, { paddingBottom: Math.max(insets.bottom, 36) }]}>
          <BottomDim />
          <ActionButton label={confirmLabel} onPress={confirm} />
        </View>
      </View>
    </BottomSheet>
  );
}

const s = StyleSheet.create({
  frame: { flexShrink: 1 },
  frameFill: { flex: 1 },
  grip: { alignSelf: 'stretch' },
  body: { flexShrink: 1, paddingHorizontal: padding[24] },
  bodyGrow: { flexGrow: 1 },
  text: { flexShrink: 1, gap: 8 },
  scroll: { flexShrink: 1 },
  title: { ...typography.heading[1].bold, color: semantic.text.default.normal },
  line: { flexDirection: 'row', gap: 6 },
  lineText: { flexShrink: 1 },
  gap: { height: lineHeight[13] },
  bullet: {
    ...typography.body[4].medium,
    lineHeight: lineHeight[13],
    color: semantic.text.default.weak,
  },
  description: {
    ...typography.body[4].medium,
    lineHeight: lineHeight[13],
    color: semantic.text.default.weak,
  },
  heading: { ...typography.body[4].semiBold, color: semantic.text.default.neutral },
});
