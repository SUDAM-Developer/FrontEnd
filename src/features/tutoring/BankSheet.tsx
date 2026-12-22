import busanLogo from '../../../assets/images/banks/busan.png';
import citiLogo from '../../../assets/images/banks/citi.png';
import cuLogo from '../../../assets/images/banks/cu.png';
import gwangjuLogo from '../../../assets/images/banks/gwangju.png';
import hanaLogo from '../../../assets/images/banks/hana.png';
import ibkLogo from '../../../assets/images/banks/ibk.png';
import imbankLogo from '../../../assets/images/banks/imbank.png';
import jejuLogo from '../../../assets/images/banks/jeju.png';
import kakaobankLogo from '../../../assets/images/banks/kakaobank.jpg';
import kbankLogo from '../../../assets/images/banks/kbank.png';
import kdbLogo from '../../../assets/images/banks/kdb.png';
import kfccLogo from '../../../assets/images/banks/kfcc.png';
import kookminLogo from '../../../assets/images/banks/kookmin.png';
import kyongnamLogo from '../../../assets/images/banks/kyongnam.png';
import nfcfLogo from '../../../assets/images/banks/nfcf.png';
import nonghyupLogo from '../../../assets/images/banks/nonghyup.png';
import postLogo from '../../../assets/images/banks/post.png';
import savingsLogo from '../../../assets/images/banks/savings.png';
import scLogo from '../../../assets/images/banks/sc.png';
import shinhanLogo from '../../../assets/images/banks/shinhan.png';
import suhyupLogo from '../../../assets/images/banks/suhyup.png';
import tossbankLogo from '../../../assets/images/banks/tossbank.png';
import uriLogo from '../../../assets/images/banks/uri.svg';
import { useCallback, useState } from 'react';
import { getBanks } from '@/apis/banks';
import type { Bank } from '@/apis/banks';
import { useApiResource } from '@/hooks/useApiResource';
import { ActionButton } from '@/components/ActionButton';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { SearchBar } from '@/components/SearchBar';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import { toJamo } from '@/utils/hangul';

type BankLogo = { logo: number; fit?: 'cover' | 'contain' };
// 이름과 순서는 서버가 관리하고 프론트는 코드별 로고만 연결합니다.
const BANK_LOGOS: Record<string, BankLogo> = {
  '004': { logo: kookminLogo, fit: 'contain' },
  '088': { logo: shinhanLogo },
  '020': { logo: uriLogo },
  '081': { logo: hanaLogo },
  '011': { logo: nonghyupLogo },
  '003': { logo: ibkLogo },
  '023': { logo: scLogo, fit: 'contain' },
  '027': { logo: citiLogo },
  '090': { logo: kakaobankLogo },
  '092': { logo: tossbankLogo },
  '089': { logo: kbankLogo },
  '031': { logo: imbankLogo },
  '032': { logo: busanLogo },
  '039': { logo: kyongnamLogo },
  '034': { logo: gwangjuLogo, fit: 'contain' },
  '037': { logo: gwangjuLogo },
  '035': { logo: jejuLogo },
  '007': { logo: suhyupLogo, fit: 'contain' },
  '002': { logo: kdbLogo },
  '045': { logo: kfccLogo, fit: 'contain' },
  '048': { logo: cuLogo, fit: 'contain' },
  '071': { logo: postLogo },
  '050': { logo: savingsLogo },
  '064': { logo: nfcfLogo },
};
export const OTHER_BANK = '기타';
export type { Bank } from '@/apis/banks';

/** "국민은행"처럼 "은행"을 붙여 검색해도 찾을 수 있게 공백과 "은행"을 빼고 비교합니다. */
const normalize = (text: string) => text.replace(/\s|은행/g, '').toLowerCase();

/**
 * 입력 중인 글자('신한은ㅎ', 자판이 잠깐 만드는 '신한읂')로도 찾도록 낱자로 풀어 비교합니다.
 * 이름 뒤에 "은행"을 붙여 두어 "신한은행"까지 이어서 쳐도 계속 보입니다.
 */
const searchKey = (text: string) => toJamo(text.replace(/\s/g, '').toLowerCase());
export type BankSheetProps = {
  selected: Bank | null;
  onSelect: (bank: Bank) => void;
  onClose: () => void;
};

/** T-07 은행 선택 바텀시트 */
export function BankSheet({ selected, onSelect, onClose }: BankSheetProps) {
  const [query, setQuery] = useState('');
  const { state, retry } = useApiResource(
    useCallback((signal: AbortSignal) => getBanks(signal), []),
  );
  const choices = [
    ...(state.status === 'ready' ? state.data : []),
    { code: null, name: OTHER_BANK },
  ].map((bank) => ({
    ...bank,
    ...(bank.code ? BANK_LOGOS[bank.code] : undefined),
  }));
  const insets = useSafeAreaInsets();
  const sheet = useBottomSheet();

  const keyword = normalize(query);
  const typed = searchKey(query);
  const banks = keyword
    ? choices.filter((bank) => searchKey(`${bank.name}은행`).includes(typed))
    : choices;
  // "국민은행"처럼 은행 이름을 그대로 입력하고 완료를 누르면 그 은행을 고릅니다.
  const exactMatch = keyword ? choices.find((bank) => normalize(bank.name) === keyword) : undefined;

  const select = (bank: Bank) => sheet.close(() => onSelect(bank));

  const submitSearch = () => {
    if (exactMatch) select(exactMatch);
  };

  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="은행 선택"
      dismissLabel="은행 선택 닫기"
      onDismiss={() => sheet.close(onClose)}
      style={s.sheet}
    >
      <View style={s.handleArea}>
        <View style={s.handle} />
      </View>
      <View style={s.header}>
        <Text role="heading" style={s.heading}>
          은행 선택
        </Text>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="은행을 검색하세요"
          accessibilityLabel="은행 이름"
          returnKeyType="done"
          onSubmitEditing={submitSearch}
        />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.list, { paddingBottom: padding[12] + insets.bottom }]}
      >
        {state.status === 'loading' && <Text style={s.empty}>은행 목록을 불러오는 중이에요</Text>}
        {state.status === 'error' && (
          <View>
            <Text role="alert" style={s.empty}>
              {state.message}
            </Text>
            <ActionButton label="다시 시도" onPress={retry} />
          </View>
        )}
        <View role="list" accessibilityLabel="은행 목록" style={s.grid}>
          {toRows(banks).map((row) => (
            <View key={row[0].name} style={s.row}>
              {row.map((bank) => (
                <Pressable
                  key={bank.name}
                  role="option"
                  aria-selected={selected?.code === bank.code}
                  accessibilityLabel={bank.name}
                  onPress={() => select(bank)}
                  style={({ pressed }) => [s.cell, s.bank, pressed && s.bankPressed]}
                >
                  <View style={[s.logoBox, !bank.logo && s.logoFallback]}>
                    {bank.logo ? (
                      <Image source={bank.logo} contentFit={bank.fit ?? 'cover'} style={s.logo} />
                    ) : (
                      <Text style={s.logoFallbackText}>{bank.name.slice(0, 1)}</Text>
                    )}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[s.bankName, selected?.code === bank.code && s.bankNameSelected]}
                  >
                    {bank.name}
                  </Text>
                </Pressable>
              ))}
              {/* 마지막 줄이 3칸보다 적으면 빈 칸으로 채워 칸 너비를 맞춥니다. */}
              {Array.from({ length: COLUMNS - row.length }, (_, i) => (
                <View key={`empty-${i}`} style={s.cell} />
              ))}
            </View>
          ))}
        </View>
        {state.status === 'ready' && banks.length === 0 ? (
          <Text style={s.empty}>검색 결과가 없어요</Text>
        ) : null}
      </ScrollView>
    </BottomSheet>
  );
}

const COLUMNS = 3;
const LOGO_SIZE = 40;

const toRows = <T,>(items: readonly T[]) =>
  Array.from({ length: Math.ceil(items.length / COLUMNS) }, (_, i) =>
    items.slice(i * COLUMNS, i * COLUMNS + COLUMNS),
  );

const s = StyleSheet.create({
  sheet: {
    width: '100%',
    maxWidth: 440,
    // 검색 결과 수에 따라 시트 높이가 바뀌면 입력할 때마다 출렁여서 높이를 고정합니다.
    height: '80%',
    gap: gap[8],
    backgroundColor: semantic.surface.subtle,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
  },
  handleArea: { alignItems: 'center', paddingVertical: padding[12] },
  handle: {
    width: 56,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: semantic.border.default,
  },
  header: { gap: gap[20], paddingHorizontal: padding[24] },
  heading: { ...typography.heading[1].bold, color: semantic.text.default.strong },
  list: { paddingHorizontal: padding[24], paddingTop: padding[12] },
  // 3열 그리드: 열 사이 6px, 줄 사이 8px
  grid: { gap: gap[8] },
  row: { flexDirection: 'row', gap: 6 },
  // 빈 칸도 같은 좌우 여백을 가져야 flex로 나눌 때 칸 너비가 똑같아집니다.
  cell: { flex: 1, paddingHorizontal: padding[12] },
  bank: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: gap[8],
    paddingVertical: padding[8],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.subtle,
  },
  bankPressed: { backgroundColor: semantic.surface.default },
  logoBox: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: radius.medium,
    overflow: 'hidden',
    backgroundColor: semantic.surface.input,
  },
  logo: { width: LOGO_SIZE, height: LOGO_SIZE },
  logoFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: semantic.surface.default,
  },
  logoFallbackText: { ...typography.body[4].semiBold, color: semantic.text.default.weak },
  bankName: {
    ...typography.caption[1].semiBold,
    height: 24,
    textAlign: 'center',
    color: semantic.text.default.neutral,
  },
  bankNameSelected: { color: semantic.text.brand.assistive },
  empty: {
    ...typography.body[4].medium,
    color: semantic.text.default.weak,
    textAlign: 'center',
    paddingVertical: padding[24],
  },
});
