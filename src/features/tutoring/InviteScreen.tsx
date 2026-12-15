import { LiveSubscription } from '@/features/subscription/LiveSubscription';
import { ApiError } from '@/apis/client';
import type { TutoringCreateRequest } from './createModel';
import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { useTutoringDraft } from './TutoringDraftProvider';
import { buildTutoringRequest } from './createModel';
import {
  createTutoring,
  retryTutoringCreation,
  hasPendingCreation,
  creationFailureIsFinal,
} from '@/apis/tutorings';

import { ActionButton } from '@/components/ActionButton';
import { useEffect, useRef } from 'react';
import addImage from '../../../assets/images/add.svg';
import { Fragment, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ChipSelectField, TextField } from './FormFields';
import type { TextFieldProps } from './FormFields';
import { TutoringFormLayout } from './TutoringFormLayout';
import { semantic } from '@/styles/colors';
import { gap, lineWeight, padding, radius, unit } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import { INVALID_PHONE_MESSAGE, formatPhone, isValidPhone } from '@/utils/phone';

const TITLES = ['어머님', '아버님', '보호자님'] as const;
const MAX_PARENTS = 2;

type ParentTitle = (typeof TITLES)[number];
type Parent = { phone: string; title: ParentTitle | null };

const emptyParent = (): Parent => ({ phone: '', title: null });

type PhoneFieldProps = Omit<TextFieldProps, 'value' | 'onChangeText'> & {
  value: string;
  onChangeText: (value: string) => void;
};

/** 하이픈을 자동으로 넣고, 입력칸을 벗어났을 때 번호가 틀리면 오류 문구를 보여 주는 입력칸 */
function PhoneField({ value, onChangeText, onBlur, ...props }: PhoneFieldProps) {
  const [touched, setTouched] = useState(false);
  const invalid = touched && value.length > 0 && !isValidPhone(value);

  return (
    <TextField
      {...props}
      value={value}
      onChangeText={(text) => onChangeText(formatPhone(text))}
      onBlur={(e) => {
        setTouched(true);
        onBlur?.(e);
      }}
      errorMessage={invalid ? INVALID_PHONE_MESSAGE : undefined}
      keyboardType="phone-pad"
      placeholder="전화번호"
    />
  );
}

/** T-05 과외 만들기 · 초대 (5/5 단계) */
export function InviteScreen() {
  const [parents, setParents] = useState<Parent[]>([emptyParent()]);
  const [studentPhone, setStudentPhone] = useState('');
  const router = useRouter();
  const sharing = useKakaoShare();
  const [subscriptionBody, setSubscriptionBody] = useState<TutoringCreateRequest | null>(null);
  const [firstInvoiceId, setFirstInvoiceId] = useState<number | null>(null);
  const draft = useTutoringDraft();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(() =>
    hasPendingCreation()
      ? '이전 저장 결과를 확인하지 못했어요. 입력을 바꾸지 않고 같은 요청으로 다시 확인할 수 있어요.'
      : '',
  );
  const [uncertain, setUncertain] = useState(() => hasPendingCreation());
  const [savedId, setSavedId] = useState<number | null>(null);
  const locked = useRef(false);
  const active = useRef(true);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      controller.current?.abort();
    };
  }, []);
  const inviteSummary = [
    {
      label: '학부모 근황',
      value: draft.operation
        ? (
            {
              EVERY_LESSON: '매 수업 후',
              SETTLEMENT_ONLY: '정산 때만',
              NONE: '보내지 않음',
            } as const
          )[draft.operation.reportFrequency]
        : '보내지 않음',
    },
    { label: '학생 번호', value: studentPhone ? '등록함' : '등록하지 않음' },
    { label: '초대 발송', value: '과외 저장 후 별도 안내' },
  ];

  const updateParent = (index: number, patch: Partial<Parent>) =>
    setParents((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));

  // 첫 번째 학부모 번호는 필수, 나머지 번호는 입력했다면 올바른 형식이어야 합니다.
  const optionalOk = (phone: string) => phone.length === 0 || isValidPhone(phone);
  const canProceed =
    uncertain ||
    (Boolean(draft.student && draft.textbook && draft.settlement) &&
      !uncertain &&
      isValidPhone(parents[0].phone) &&
      parents.slice(1).every((p) => optionalOk(p.phone)) &&
      optionalOk(studentPhone));

  async function submit() {
    if (!canProceed || locked.current) return;
    let body;
    try {
      if (!uncertain) body = buildTutoringRequest(draft, parents, studentPhone);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '입력값을 확인해 주세요.');
      return;
    }
    locked.current = true;
    setSubmitting(true);
    setMessage('');
    try {
      const request = new AbortController();
      controller.current = request;
      const result = uncertain
        ? await retryTutoringCreation(request.signal)
        : await createTutoring(body!, request.signal);
      if (!active.current) return;
      setFirstInvoiceId(
        Number.isSafeInteger(result.firstInvoice?.invoiceId) && result.firstInvoice!.invoiceId > 0
          ? result.firstInvoice!.invoiceId
          : null,
      );
      setSavedId(result.tutoringId);
      // 과외 저장 성공은 카카오 초대 발송 완료가 아닙니다.
      draft.reset();
    } catch (error) {
      if (!active.current) return;
      if (error instanceof ApiError && error.code === 'TUTORING402_1' && body) {
        setUncertain(false);
        setSubscriptionBody(body);
        return;
      }
      const knownFailure = creationFailureIsFinal(error) || !hasPendingCreation();
      setUncertain(!knownFailure);
      setMessage(
        knownFailure
          ? error instanceof Error
            ? error.message
            : '저장하지 못했어요. 다시 확인해 주세요.'
          : '저장 결과를 확인하지 못했어요. 이 화면을 유지한 채 잠시 후 같은 요청으로 다시 확인해 주세요. 입력값과 중복 방지 키는 그대로 유지됩니다.',
      );
    } finally {
      locked.current = false;
      if (active.current) setSubmitting(false);
    }
  }
  if (savedId)
    return (
      <TutoringFormLayout
        step={5}
        canProceed
        submitting={false}
        onNext={() => router.replace('/students')}
        ctaLabel="학생 목록으로"
      >
        <Text role="heading">과외를 저장했어요</Text>
        <ActionButton
          label="학부모 초대 보내기"
          onPress={() =>
            void sharing.share({ kind: 'INVITE', tutoringId: savedId }).catch(() => {})
          }
        />
        {firstInvoiceId && (
          <ActionButton
            label="첫 교육비 안내 보내기"
            variant="secondary"
            onPress={() =>
              void sharing
                .share({ kind: 'FIRST_INVOICE', sourceId: firstInvoiceId, tutoringId: savedId })
                .catch(() => {})
            }
          />
        )}
        <Text>
          학부모별 링크를 선택하고 카카오톡에서 보내 주세요. 실제 전송 후 ‘보냈어요’를 눌러
          확인합니다.
        </Text>
        {sharing.dialog}
      </TutoringFormLayout>
    );

  return (
    <TutoringFormLayout
      step={5}
      canProceed={canProceed}
      submitting={submitting}
      onNext={submit}
      ctaLabel={uncertain ? '같은 저장 요청 다시 확인' : '과외 저장하기'}
      loadingOverlay={false}
      toast={message || undefined}
    >
      {subscriptionBody && (
        <LiveSubscription
          body={subscriptionBody}
          onClose={() => setSubscriptionBody(null)}
          onSaved={() => {
            setSubscriptionBody(null);
            draft.reset();
            router.replace('/students');
          }}
        />
      )}
      {!draft.student || !draft.textbook || !draft.settlement ? (
        <View>
          <Text>앞 단계의 입력 정보가 없어요. 학생 정보부터 입력해 주세요.</Text>
          <ActionButton
            label="학생 정보 입력하기"
            onPress={() => router.push('/tutoring/student')}
          />
        </View>
      ) : null}
      {uncertain ? (
        <ActionButton label="학생 목록에서 확인하기" onPress={() => router.replace('/students')} />
      ) : null}
      <View
        pointerEvents={submitting || uncertain ? 'none' : 'auto'}
        accessibilityElementsHidden={submitting}
      >
        {parents.map((parent, index) => (
          <Fragment key={index}>
            <PhoneField
              label={index === 0 ? '학부모 휴대폰 번호' : `학부모 휴대폰 번호 ${index + 1}`}
              required={index === 0}
              value={parent.phone}
              editable={!submitting && !uncertain}
              onChangeText={(phone) => updateParent(index, { phone })}
            />
            <View>
              <ChipSelectField
                disabled={submitting || uncertain}
                label={index === 0 ? '호칭' : `호칭 ${index + 1}`}
                required={false}
                strong
                single
                options={TITLES}
                isSelected={(title) => parent.title === title}
                onPress={(title) => updateParent(index, { title })}
              />
              {index === parents.length - 1 && parents.length < MAX_PARENTS ? (
                <Pressable
                  role="button"
                  accessibilityLabel="학부모 추가"
                  disabled={submitting || uncertain}
                  onPress={() => setParents((prev) => [...prev, emptyParent()])}
                  style={({ pressed }) => [s.addButton, pressed && s.addButtonPressed]}
                >
                  <Image source={addImage} style={s.addIcon} />
                  <Text style={s.addLabel}>학부모 추가 (최대 2명)</Text>
                </Pressable>
              ) : null}
            </View>
          </Fragment>
        ))}

        <PhoneField
          label="학생 휴대폰"
          required={false}
          value={studentPhone}
          editable={!submitting && !uncertain}
          onChangeText={setStudentPhone}
        />

        <View style={s.inviteSection}>
          <Text style={s.sectionLabel}>입력 내용 확인</Text>
          <View style={s.summary}>
            {inviteSummary.map((row, i) => (
              <Fragment key={row.label}>
                {i > 0 ? <View style={s.divider} /> : null}
                <View style={s.summaryRow}>
                  <Text style={s.summaryLabel}>{row.label}</Text>
                  <Text style={s.summaryValue}>{row.value}</Text>
                </View>
              </Fragment>
            ))}
          </View>
          {/* 전송 실패 토스트가 떠 있는 동안에는 디자인대로 안내 상자를 숨기고 그 자리에 토스트를 보여 줍니다. */}
          {message ? null : (
            <View style={s.notice}>
              <Text style={s.noticeText}>
                {'과외를 저장한 뒤 카카오톡으로 학부모님께 초대와 교육비 안내를 보낼 수 있어요.'}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TutoringFormLayout>
  );
}

const s = StyleSheet.create({
  addButton: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: gap[8],
    // 칩 묶음과 버튼 사이가 12px입니다 (칩 영역 아래 여백 8 + 4).
    marginTop: unit[4],
    paddingHorizontal: padding[12],
    paddingVertical: padding[8],
    borderRadius: radius.medium,
    borderWidth: lineWeight.regular,
    borderColor: semantic.border.default,
    backgroundColor: semantic.surface.default,
  },
  addButtonPressed: { backgroundColor: semantic.surface.disabled },
  addIcon: { width: 16, height: 16 },
  addLabel: {
    ...typography.body[3].medium,
    textAlign: 'center',
    color: semantic.text.default.weak,
  },
  inviteSection: { paddingVertical: padding[12], gap: gap[12] },
  sectionLabel: {
    ...typography.body[5].semiBold,
    paddingHorizontal: padding[4],
    color: semantic.text.default.neutral,
  },
  summary: {
    gap: gap[12],
    paddingHorizontal: padding[16],
    paddingVertical: padding[12],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.subtle,
  },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summaryLabel: { ...typography.body[4].semiBold, color: semantic.text.default.neutral },
  summaryValue: { ...typography.body[4].medium, color: semantic.text.default.weak },
  divider: {
    height: lineWeight.subtle,
    borderRadius: radius.small,
    backgroundColor: semantic.border.default,
  },
  notice: {
    paddingHorizontal: padding[12],
    paddingVertical: padding[8],
    borderRadius: radius.small,
    backgroundColor: semantic.surface.focused,
  },
  noticeText: { ...typography.caption[1].medium, color: semantic.text.brand.assistive },
});
