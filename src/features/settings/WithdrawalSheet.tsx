import { useRef, useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { sheetStyles } from '@/features/home/notificationSheetStyles';
import { won } from '@/features/income/types';
import type { Resource } from '@/hooks/useApiResource';
import { semantic } from '@/styles/colors';
import { gap, lineWeight, padding, radius } from '@/styles/measurement';
import { fontWeight, typography } from '@/styles/typography';
import checkboxCheckedImage from '../../../assets/images/checkbox-checked.svg';
import type { PendingPayment } from './types';

// "링크는"이 줄 끝에서 "링크 / 는"으로 끊기지 않도록 붙여 둡니다.
const description =
  '계정, 과외, 수업 기록이 모두 삭제되고 학부모 · 학생 링\u2060크\u2060는 바로 닫혀요. 학부모 · 학생 연락처도 즉시 삭\u2060제\u2060돼\u2060요';

function pendingDetail([first, ...rest]: PendingPayment[]) {
  const others = rest.length ? ` 외 ${rest.length}건` : '';
  return `(${first.studentName} ${won(first.amount)}${others})`;
}

type WithdrawalSheetProps = {
  /** 입금 확인 대기 중인 교육비. 조회가 끝나야 확인 체크를 할 수 있습니다. */
  pendingPayments: Resource<PendingPayment[]>;
  onClose: () => void;
  /** 탈퇴 요청과 이후 화면 이동. 실패하면 reject 해 시트에 오류를 표시합니다. */
  onWithdraw: () => Promise<void>;
};

export function WithdrawalSheet({ pendingPayments, onClose, onWithdraw }: WithdrawalSheetProps) {
  const insets = useSafeAreaInsets();
  const sheet = useBottomSheet();
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const locked = useRef(false);
  const loading = pendingPayments.status === 'loading';
  const payments = pendingPayments.status === 'ready' ? pendingPayments.data : [];

  function close() {
    if (!locked.current) sheet.close(onClose);
  }

  async function withdraw() {
    if (locked.current || !checked) return;
    locked.current = true;
    setBusy(true);
    setFailed(false);
    try {
      await onWithdraw();
      onClose();
    } catch {
      setFailed(true);
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="회원 탈퇴"
      dismissLabel="회원 탈퇴 닫기"
      dismissDisabled={busy}
      onDismiss={close}
      busy={busy}
      style={sheetStyles.sheet}
    >
      <View style={sheetStyles.handle} />
      <ScrollView bounces={false}>
        <View style={s.content}>
          <View style={s.text}>
            <Text role="heading" style={sheetStyles.title}>
              탈퇴 전 꼭 확인해 주세요
            </Text>
            <Text style={sheetStyles.description}>{description}</Text>
          </View>
          {payments.length > 0 && (
            <View style={s.warning}>
              <Text style={s.warningText}>
                입금 확인 대기 중인 교육비가 {payments.length}건 있어요.{' '}
                <Text style={s.warningDetail}>{pendingDetail(payments)}</Text>
              </Text>
            </View>
          )}
          {pendingPayments.status === 'error' && (
            <View style={s.warning}>
              <Text style={s.warningText}>
                입금 확인 대기 중인 교육비가 있는지 불러오지 못했어요. 수입에서 확인해 주세요
              </Text>
            </View>
          )}
        </View>
        <Pressable
          role="checkbox"
          accessibilityLabel="위 내용을 확인했어요"
          aria-checked={checked}
          accessibilityState={{ checked, disabled: busy || loading }}
          disabled={busy || loading}
          onPress={() => setChecked((value) => !value)}
          style={[
            s.checkRow,
            (payments.length > 0 || pendingPayments.status === 'error') && s.near,
          ]}
        >
          <View aria-hidden style={s.checkSlot}>
            {checked ? (
              <Image source={checkboxCheckedImage} style={s.checkImage} />
            ) : (
              <View style={s.checkBox} />
            )}
          </View>
          <Text style={s.checkLabel}>위 내용을 확인했어요</Text>
        </Pressable>
        <View
          style={[
            sheetStyles.footer,
            s.footer,
            { paddingBottom: Math.max(insets.bottom, 32) + padding[20] },
          ]}
        >
          {failed && (
            <Text role="alert" style={s.error}>
              탈퇴하지 못했어요. 다시 시도해 주세요
            </Text>
          )}
          <ActionButton
            label="탈퇴하기"
            variant="danger"
            disabled={!checked}
            loading={busy}
            onPress={() => void withdraw()}
          />
          <View style={s.cancel}>
            <ActionButton label="취소" variant="text" disabled={busy} onPress={close} />
          </View>
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

const s = StyleSheet.create({
  content: { paddingHorizontal: padding[24], gap: gap[20] },
  // 시안의 문구 폭은 324로 경고 상자(342)보다 양옆이 9씩 좁습니다.
  text: { paddingHorizontal: 9, gap: gap[8] },
  warning: {
    paddingHorizontal: padding[12],
    paddingVertical: padding[16],
    borderRadius: radius.small,
    backgroundColor: semantic.surface.alert,
  },
  warningText: {
    ...typography.caption[1].medium,
    lineHeight: 16,
    color: semantic.text.feedback.alert,
  },
  warningDetail: { fontWeight: fontWeight.semiBold },
  // 보이는 높이는 20이고, 위아래 12씩은 누르는 영역만 넓힙니다.
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: gap[4],
    marginTop: gap[20] - 12,
    marginBottom: -12,
    marginLeft: padding[24],
    paddingVertical: 12,
    paddingHorizontal: padding[4],
  },
  near: { marginTop: gap[4] - 12 },
  checkSlot: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  checkImage: { width: 16, height: 16 },
  checkBox: {
    width: 16,
    height: 16,
    borderRadius: radius.small,
    borderWidth: lineWeight.regular,
    borderColor: semantic.icon.disabled,
  },
  checkLabel: {
    ...typography.caption[1].medium,
    lineHeight: 16,
    color: semantic.text.default.neutral,
  },
  footer: { marginTop: gap[20] },
  error: {
    ...typography.caption[1].medium,
    lineHeight: 16,
    color: semantic.text.feedback.alert,
    textAlign: 'center',
  },
  cancel: { borderRadius: radius.small, backgroundColor: semantic.surface.subtle },
});
