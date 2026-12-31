import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackButton } from '@/components/BackButton';
import { primitive, semantic } from '@/styles/colors';
import { typography } from '@/styles/typography';
import { paymentHistoryDate, paymentHistoryGroups } from './historyModel';
import type { PaymentRequest } from './apiModel';
import arrowRight from '../../../assets/images/arrow_right_16.svg';
import home from '../../../assets/images/home.svg';

const tags = {
  PENDING: {
    label: '승인 대기',
    backgroundColor: primitive.orange[100],
    color: primitive.orange[300],
  },
  APPROVED: { label: '승인됨', backgroundColor: primitive.gray[100], color: primitive.gray[350] },
  REJECTED: { label: '확인 못함', backgroundColor: primitive.red[50], color: primitive.red[350] },
};

export function PaymentHistoryScreen({
  items,
  onBack,
  onHome,
  onOpenStatus,
  onRefresh,
}: {
  items: PaymentRequest[];
  onBack: () => void;
  onHome: () => void;
  onOpenStatus: (id: number) => void;
  onRefresh: () => void;
}) {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={s.safe}>
      <View style={s.phone}>
        <View style={s.header}>
          <View style={s.headerAction}>
            <BackButton onPress={onBack} />
          </View>
          <Text role="heading" style={s.title}>
            입금 내역
          </Text>
          <Pressable
            role="button"
            accessibilityLabel="홈으로"
            onPress={onHome}
            style={s.headerAction}
          >
            <Image
              source={home}
              style={s.home}
              tintColor={semantic.text.default.neutral}
              accessible={false}
            />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={s.content}>
          {!items.length ? (
            <Text style={s.empty}>입금 요청 내역이 없어요.</Text>
          ) : (
            paymentHistoryGroups(items).map((group) => {
              if (group.status === 'REJECTED' && !group.items.length) return null;
              return (
                <View key={group.status} style={s.section}>
                  <Text role="heading" style={s.sectionTitle}>
                    {group.title} {group.items.length}
                  </Text>
                  {!group.items.length && <Text style={s.empty}>{group.title} 내역이 없어요.</Text>}
                  {group.items.map((item) => {
                    const tag = tags[item.status];
                    return (
                      <View key={item.paymentRequestId} style={s.card}>
                        <View style={s.top}>
                          <View style={s.product}>
                            <Text style={s.productText}>{item.productName}</Text>
                            <Text style={s.amount}>{item.amount.toLocaleString('ko-KR')}원</Text>
                          </View>
                          <View style={[s.tag, { backgroundColor: tag.backgroundColor }]}>
                            <Text style={[s.tagText, { color: tag.color }]}>{tag.label}</Text>
                          </View>
                        </View>
                        <View style={s.meta}>
                          <Text style={s.metaText}>{item.depositorName}</Text>
                          <Text style={s.metaText}>{paymentHistoryDate(item.requestedAt)}</Text>
                        </View>
                        <Pressable
                          role="button"
                          accessibilityLabel={`${item.productName}, ${tag.label}, 입금 상태 보기`}
                          onPress={() => onOpenStatus(item.paymentRequestId)}
                          style={({ pressed }) => [s.link, pressed && s.pressed]}
                        >
                          <Text style={s.linkText}>입금 상태 보기</Text>
                          <Image
                            source={arrowRight}
                            style={s.arrow}
                            tintColor={primitive.gray[200]}
                            accessible={false}
                          />
                        </Pressable>
                      </View>
                    );
                  })}
                </View>
              );
            })
          )}
          <Pressable role="button" onPress={onRefresh} style={s.refresh}>
            <Text style={s.refreshText}>새로고침</Text>
          </Pressable>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: primitive.white[0] },
  phone: { flex: 1, width: '100%', maxWidth: 440, alignSelf: 'center' },
  header: {
    height: 56,
    marginHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerAction: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { ...typography.heading[1].bold, color: semantic.text.default.strong },
  home: { width: 21, height: 24 },
  content: { paddingHorizontal: 24, paddingTop: 24, paddingBottom: 24, gap: 20 },
  section: { gap: 8 },
  sectionTitle: {
    ...typography.body[4].semiBold,
    color: semantic.text.default.neutral,
    paddingHorizontal: 8,
  },
  card: { padding: 12, paddingTop: 20, borderRadius: 8, backgroundColor: semantic.surface.subtle },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  product: { flex: 1, gap: 4, minWidth: 0 },
  productText: { ...typography.body[3].semiBold, color: semantic.text.default.neutral },
  amount: { ...typography.body[3].semiBold, color: semantic.text.default.neutral },
  tag: { borderRadius: 4, paddingHorizontal: 4, paddingVertical: 4 },
  tagText: { ...typography.body[5].medium },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
    marginBottom: 8,
  },
  metaText: { ...typography.body[5].medium, color: semantic.text.default.weak },
  link: {
    minHeight: 44,
    paddingTop: 8,
    borderTopWidth: 0.5,
    borderTopColor: semantic.border.default,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  linkText: { ...typography.body[4].semiBold, color: semantic.text.brand.assistive },
  arrow: { width: 16, height: 16 },
  pressed: { opacity: 0.6 },
  empty: { ...typography.body[4].medium, color: semantic.text.default.weak, padding: 12 },
  refresh: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  refreshText: { ...typography.body[4].medium, color: semantic.text.default.weak },
});
