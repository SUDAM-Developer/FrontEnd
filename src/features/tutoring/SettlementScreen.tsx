import { TUTORING_FIELD_ERRORS, matchingFieldError } from './fieldErrors';
import { TUTORING_SETTLEMENT_DRAFT, useTutoringDraft } from './TutoringDraftProvider';
import { SETTLEMENT_MIN, SETTLEMENT_MAX } from './operation';
import arrowDownImage from '../../../assets/images/arrow_down.svg';
import { useEffect, useRef, useState } from 'react';
import { getLastAccount } from '@/apis/banks';
import { ActionButton } from '@/components/ActionButton';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Chip } from '@/components/Chip';
import { semantic } from '@/styles/colors';
import { gap, lineWeight, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import { TextInput } from '@/components/TextInput';
import { formatWonInput, nextWonDigits, onlyDigits } from '@/utils/won';
import { BankSheet, OTHER_BANK } from './BankSheet';
import type { Bank } from './BankSheet';
import { FieldLabel, TOO_LONG_MESSAGE, TextField, isTooLong } from './FormFields';
import { PrefillNotice, TutoringFormLayout } from './TutoringFormLayout';
import type { PrefillSource } from './TutoringFormLayout';

const CYCLES = ['4회차', '8회차', '12회차', '직접'] as const;
const TIMINGS = ['선불', '후불'] as const;

type Cycle = (typeof CYCLES)[number];
type Timing = (typeof TIMINGS)[number];

// 입력값 규칙
const CUSTOM_CYCLE_MIN = SETTLEMENT_MIN;
const CUSTOM_CYCLE_MAX = SETTLEMENT_MAX;
const FEE_MIN = 10_000;
const FEE_MAX = 10_000_000;
const BANK_NAME_MAX = 20;
const ACCOUNT_DIGITS_MIN = 10;
const ACCOUNT_DIGITS_MAX = 14;
const HOLDER_MAX = 20;

const inRange = (value: number, min: number, max: number) => value >= min && value <= max;

/** 직접 바꾼 값만 담습니다. 비어 있으면 운영 방식 답과 지난 계좌로 다시 채웁니다. */
type SettlementForm = {
  terms?: { cycle: Cycle | null; customCycle: string; timing: Timing | null };
  fee: string;
  account?: {
    bank: Bank | null;
    otherBankName: string;
    accountNumber: string;
    holder: string;
  };
};

export type SettlementScreenProps = {
  /** 'lastTutoring'이면 입금 계좌 위에 "지난 과외 계좌를 불러왔어요." 안내를 보여 줍니다. */
  prefillSource?: PrefillSource;
};

/** T-07 과외 만들기 · 정산 조건 · 입금 계좌 (4/5 단계) */
export function SettlementScreen({ prefillSource }: SettlementScreenProps) {
  // 호출부 호환 옵션이며 조회 성공 전에는 안내를 표시하지 않습니다.
  void prefillSource;
  const { operation, settlement, setSettlement, formDrafts } = useTutoringDraft();
  // [다음] 전에 뒤로 갔다 와도 입력하던 값이 남습니다.
  const [saved] = useState(
    () => formDrafts.get(TUTORING_SETTLEMENT_DRAFT) as SettlementForm | undefined,
  );
  const savedCount = settlement?.count ?? operation?.settlementSessionCount;
  // 진입할 때의 기본값으로 고정합니다. 화면이 남아 있는 동안 초안이 비워져도 다시 저장하지 않습니다.
  const [defaults] = useState(() => {
    const payment = settlement?.timing ?? operation?.paymentTiming;
    return {
      cycle: (savedCount
        ? [4, 8, 12].includes(savedCount)
          ? `${savedCount}회차`
          : '직접'
        : null) as Cycle | null,
      customCycle: savedCount ? String(savedCount) : '',
      timing: (payment ? (payment === 'PREPAID' ? '선불' : '후불') : null) as Timing | null,
    };
  });
  const [cycle, setCycle] = useState<Cycle | null>(
    saved?.terms ? saved.terms.cycle : defaults.cycle,
  );
  const [customCycle, setCustomCycle] = useState(saved?.terms?.customCycle ?? defaults.customCycle);
  const [timing, setTiming] = useState<Timing | null>(
    saved?.terms ? saved.terms.timing : defaults.timing,
  );
  const [initialAccount] = useState(() => saved?.account ?? settlement);
  const [fee, setFee] = useState(saved?.fee ?? settlement?.fee ?? '');
  const [bank, setBank] = useState<Bank | null>(initialAccount?.bank ?? null);
  const [otherBankName, setOtherBankName] = useState(initialAccount?.otherBankName ?? '');
  const [bankOpen, setBankOpen] = useState(false);
  /** 하이픈 입력을 허용합니다. 저장할 때는 숫자만 씁니다(accountDigits). */
  const [accountNumber, setAccountNumber] = useState(initialAccount?.accountNumber ?? '');
  const [holder, setHolder] = useState(initialAccount?.holder ?? '');
  /** 범위 오류는 입력을 마친 뒤(포커스가 빠진 뒤)에 보여 줍니다. */
  const [touched, setTouched] = useState({ cycle: false, fee: false, account: false });
  const touch = (field: keyof typeof touched) =>
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));

  const accountEdited = useRef(Boolean(initialAccount));
  const [accountLoaded, setAccountLoaded] = useState(false);
  const [accountErrorMessage, setAccountErrorMessage] = useState('');
  const [accountVersion, setAccountVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    getLastAccount(controller.signal)
      .then((account) => {
        if (controller.signal.aborted) return;
        setAccountErrorMessage('');
        if (accountEdited.current || !account) return;
        setBank(
          account.bankCode
            ? { code: account.bankCode, name: account.bankName }
            : { code: null, name: OTHER_BANK },
        );
        setOtherBankName(account.bankCode ? '' : account.bankName);
        setAccountNumber(account.accountNumber);
        setHolder(account.accountHolder);
        setAccountLoaded(true);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setAccountErrorMessage(
            '지난 과외 계좌를 불러오지 못했어요. 직접 입력하거나 다시 시도해 주세요.',
          );
      });
    return () => controller.abort();
  }, [accountVersion]);
  useEffect(() => {
    const termsChanged =
      cycle !== defaults.cycle ||
      customCycle !== defaults.customCycle ||
      timing !== defaults.timing;
    formDrafts.set(TUTORING_SETTLEMENT_DRAFT, {
      terms: termsChanged ? { cycle, customCycle, timing } : undefined,
      fee,
      account: accountEdited.current ? { bank, otherBankName, accountNumber, holder } : undefined,
    });
  }, [
    formDrafts,
    cycle,
    customCycle,
    timing,
    defaults,
    fee,
    bank,
    otherBankName,
    accountNumber,
    holder,
  ]);
  function editAccount() {
    accountEdited.current = true;
    setAccountLoaded(false);
  }

  const changeFee = (text: string) => setFee(nextWonDigits(fee, text));

  const cycleValid =
    cycle !== null &&
    (cycle !== '직접' ||
      (customCycle.length > 0 && inRange(Number(customCycle), CUSTOM_CYCLE_MIN, CUSTOM_CYCLE_MAX)));
  const feeValid = fee.length > 0 && inRange(Number(fee), FEE_MIN, FEE_MAX);
  // '기타'를 골랐는데 은행 이름이 비어 있으면 고르지 않은 것으로 봅니다.
  const otherBankNameTooLong = isTooLong(otherBankName, BANK_NAME_MAX);
  const bankValid =
    bank !== null &&
    (bank?.code !== null || (otherBankName.trim().length > 0 && !otherBankNameTooLong));
  const accountDigits = onlyDigits(accountNumber);
  const accountValid = inRange(accountDigits.length, ACCOUNT_DIGITS_MIN, ACCOUNT_DIGITS_MAX);
  const holderTooLong = isTooLong(holder, HOLDER_MAX);
  const holderError = matchingFieldError(formDrafts.get(TUTORING_FIELD_ERRORS), 'holder', holder);
  const holderValid = holder.trim().length > 0 && !holderTooLong && !holderError;

  const cycleError =
    touched.cycle && cycle === '직접' && customCycle.length > 0 && !cycleValid
      ? `${CUSTOM_CYCLE_MIN}~${CUSTOM_CYCLE_MAX}회 사이로 입력해 주세요`
      : undefined;
  const feeError =
    touched.fee && fee.length > 0 && !feeValid
      ? `${FEE_MIN.toLocaleString('ko-KR')}원 ~ ${FEE_MAX.toLocaleString('ko-KR')}원 사이로 입력해 주세요`
      : undefined;
  const accountError =
    (touched.account && accountDigits.length > 0 && !accountValid) ||
    accountDigits.length > ACCOUNT_DIGITS_MAX
      ? `계좌번호는 숫자 ${ACCOUNT_DIGITS_MIN}~${ACCOUNT_DIGITS_MAX}자리예요`
      : undefined;

  const canProceed =
    cycleValid && timing !== null && feeValid && bankValid && accountValid && holderValid;

  const handleNext = () => {
    if (!canProceed || !bank || !timing || !cycle) return;
    setSettlement({
      count: cycle === '직접' ? Number(customCycle) : Number(cycle.replace('회차', '')),
      timing: timing === '선불' ? 'PREPAID' : 'POSTPAID',
      fee,
      bank,
      otherBankName,
      accountNumber: accountDigits,
      holder,
    });
    router.push('/tutoring/invite');
  };

  return (
    <TutoringFormLayout
      step={4}
      heading="정산방식"
      canProceed={canProceed}
      submitting={false}
      onNext={handleNext}
      helpText="수업료는 선생님 계좌로 바로 입금돼요. 수담은 돈을 대신 받지 않아요."
    >
      <View style={s.sections}>
        <View style={s.section}>
          <View style={s.sectionLabel}>
            <FieldLabel label="정산" required={false} />
          </View>
          <View style={s.chips}>
            <View role="radiogroup" accessibilityLabel="정산 주기" style={s.chipGroup}>
              {CYCLES.map((option) => (
                <Chip
                  key={option}
                  label={option}
                  muted
                  role="radio"
                  selected={cycle === option}
                  onPress={() => setCycle(option)}
                />
              ))}
            </View>
            <View role="radiogroup" accessibilityLabel="정산 시점" style={s.chipGroup}>
              {TIMINGS.map((option) => (
                <Chip
                  key={option}
                  label={option}
                  muted
                  role="radio"
                  selected={timing === option}
                  onPress={() => setTiming(option)}
                />
              ))}
            </View>
          </View>
          {cycle === '직접' ? (
            <TextInput
              value={customCycle}
              onChangeText={(text) => setCustomCycle(onlyDigits(text).replace(/^0+/, ''))}
              onBlur={() => touch('cycle')}
              keyboardType="number-pad"
              maxLength={2}
              placeholder={`정산 회차를 입력해 주세요 (${CUSTOM_CYCLE_MIN}~${CUSTOM_CYCLE_MAX}회)`}
              accessibilityLabel="정산 회차 직접 입력"
              returnKeyType="done"
              errorMessage={cycleError}
            />
          ) : null}
        </View>

        <TextField
          label="수업료 (정산 1회당)"
          value={formatWonInput(fee)}
          onChangeText={changeFee}
          onBlur={() => touch('fee')}
          keyboardType="number-pad"
          placeholder="수업료를 입력해 주세요"
          errorMessage={feeError}
        />

        <View style={s.section}>
          <View style={s.sectionLabel}>
            <FieldLabel label="입금 계좌 · 교육비 안내에 보여요" required={false} />
          </View>
          <View style={s.accountFields}>
            {accountLoaded ? <PrefillNotice source="lastTutoring" /> : null}
            {accountErrorMessage ? (
              <View>
                <Text role="alert">{accountErrorMessage}</Text>
                <ActionButton
                  label="지난 계좌 다시 불러오기"
                  onPress={() => setAccountVersion((value) => value + 1)}
                />
              </View>
            ) : null}

            <View style={s.field}>
              <View style={s.fieldLabel}>
                <FieldLabel label="은행" />
              </View>
              <Pressable
                role="combobox"
                accessibilityLabel="은행"
                aria-expanded={bankOpen}
                onPress={() => setBankOpen(true)}
                style={[s.select, bankOpen && s.selectOpen]}
              >
                <Text style={[s.selectText, bank && s.selectTextFilled]}>
                  {bank?.name ?? '은행을 선택해주세요'}
                </Text>
                <Image source={arrowDownImage} style={s.arrow} />
              </Pressable>
              {bank?.code === null ? (
                <TextInput
                  value={otherBankName}
                  onChangeText={(value) => {
                    editAccount();
                    setOtherBankName(value);
                  }}
                  placeholder="은행 이름을 입력해 주세요"
                  accessibilityLabel="은행 이름"
                  returnKeyType="done"
                  errorMessage={otherBankNameTooLong ? TOO_LONG_MESSAGE : undefined}
                />
              ) : null}
            </View>

            <TextField
              label="계좌번호"
              value={accountNumber}
              onChangeText={(text) => {
                editAccount();
                setAccountNumber(text.replace(/[^0-9-]/g, ''));
              }}
              onBlur={() => touch('account')}
              keyboardType="number-pad"
              placeholder="계좌 번호를 입력해 주세요"
              errorMessage={accountError}
            />
            <TextField
              label="예금주"
              value={holder}
              onChangeText={(value) => {
                editAccount();
                setHolder(value);
              }}
              placeholder="예금주를 입력해 주세요"
              errorMessage={holderTooLong ? TOO_LONG_MESSAGE : holderError}
            />
          </View>
        </View>
      </View>
      {bankOpen && (
        <BankSheet
          selected={bank}
          onSelect={(next) => {
            editAccount();
            setBank(next);
            setBankOpen(false);
          }}
          onClose={() => setBankOpen(false)}
        />
      )}
    </TutoringFormLayout>
  );
}

const s = StyleSheet.create({
  sections: { gap: gap[24] },
  section: { gap: gap[12] },
  sectionLabel: { paddingHorizontal: padding[8] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: gap[8] },
  chipGroup: { flexDirection: 'row', gap: gap[8] },
  accountFields: { gap: gap[12] },
  field: { gap: gap[8] },
  fieldLabel: { paddingHorizontal: padding[8] },
  // TextInput 상자와 같은 모양입니다.
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: padding[16],
    paddingHorizontal: padding[12],
    borderRadius: radius.small,
    borderWidth: lineWeight.regular,
    borderColor: semantic.border.default,
    backgroundColor: semantic.surface.input,
  },
  selectOpen: { borderColor: semantic.border.focused },
  selectText: {
    flex: 1,
    ...typography.body[4].medium,
    color: semantic.text.default.weak,
  },
  selectTextFilled: { color: semantic.text.default.normal },
  // 디자인에서 16px 아이콘을 26px 칸에 맞춰 키워 씁니다.
  arrow: { width: 26, height: 26 },
});
