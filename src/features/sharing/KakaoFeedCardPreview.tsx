import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { ThumbnailCard, type ThumbnailCardType } from '@/components/ThumbnailCard';
import { typography } from '@/styles/typography';
import appIcon from '../../../assets/images/thumbnail-cards/kakao-profile.png';

type CardItem = { item: string; itemOp: string };

/** 실수신 피드 B형 카드 구조를 기준으로 렌더링합니다. 카카오톡 버전·글꼴 설정에 따라 크기는 달라질 수 있습니다. */
export function KakaoFeedCardPreview({
  thumbnail,
  header,
  title,
  description,
  items,
  sum,
  buttonLabel,
  compact = false,
  testID,
}: {
  thumbnail: ThumbnailCardType;
  header: string;
  title: string;
  description?: string;
  items: CardItem[];
  sum?: CardItem;
  buttonLabel: string | null;
  compact?: boolean;
  testID?: string;
}) {
  return (
    <View style={s.chat} testID={testID}>
      <View style={[s.card, compact && s.compactCard]}>
        <ThumbnailCard type={thumbnail} />
        <View style={s.content}>
          <Text style={s.header} numberOfLines={1}>
            {header}
          </Text>
          <View style={s.divider} />
          <View style={s.table}>
            {items.map(({ item, itemOp }) => (
              <View style={s.row} key={item}>
                <Text style={s.label} numberOfLines={1}>
                  {item}
                </Text>
                <Text style={[s.value, sum ? s.alignRight : s.alignLeft]}>{itemOp}</Text>
              </View>
            ))}
            {!!sum && (
              <View style={s.row}>
                <Text style={s.label} numberOfLines={1}>
                  {sum.item}
                </Text>
                <Text style={[s.value, s.sumValue, s.alignRight]}>{sum.itemOp}</Text>
              </View>
            )}
          </View>
          <View style={s.divider} />
          <View style={s.message}>
            <Text style={s.title} numberOfLines={2}>
              {title}
            </Text>
            {!!description && (
              <Text style={s.description} numberOfLines={2}>
                {description}
              </Text>
            )}
          </View>
          {!!buttonLabel && (
            <View style={s.button}>
              <Text style={s.buttonText}>{buttonLabel.slice(0, 8)}</Text>
            </View>
          )}
        </View>
        <View style={s.footer}>
          <Image source={appIcon} style={s.icon} contentFit="contain" accessible={false} />
          <Text style={s.appName}>수담(SUDAM)</Text>
          <View style={s.arrow} />
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  chat: { backgroundColor: '#B6CADB', padding: 12, borderRadius: 8, alignItems: 'center' },
  card: {
    width: '100%',
    maxWidth: 280,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
  },
  compactCard: { maxWidth: 224 },
  content: { padding: 13, gap: 13 },
  header: { ...typography.body[2].medium, color: '#151515' },
  divider: { height: 1, backgroundColor: '#E6E6E6' },
  table: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  label: { ...typography.body[3].regular, color: '#777777', flex: 1 },
  value: { ...typography.body[3].medium, color: '#151515', flexShrink: 1 },
  alignRight: { textAlign: 'right' },
  alignLeft: { textAlign: 'left', flex: 1 },
  sumValue: { ...typography.body[1].bold },
  message: { gap: 3 },
  title: { ...typography.body[3].medium, color: '#151515' },
  description: { ...typography.body[4].regular, color: '#777777' },
  button: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: '#E6E6E6',
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: { ...typography.body[2].medium, color: '#151515' },
  footer: {
    minHeight: 40,
    borderTopWidth: 1,
    borderTopColor: '#DFDFDF',
    backgroundColor: '#F5F5F5',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 13,
    gap: 8,
  },
  icon: { width: 20, height: 20 },
  appName: { ...typography.body[3].regular, color: '#444444', flex: 1 },
  arrow: {
    width: 9,
    height: 9,
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderColor: '#777777',
    transform: [{ rotate: '45deg' }],
    marginRight: 4,
  },
});
