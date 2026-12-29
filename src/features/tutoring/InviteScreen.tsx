import { TUTORING_FIELD_ERRORS, TUTORING_INVITE_INPUT } from './fieldErrors';
import { FirstInvoiceAction } from './FirstInvoiceSheet';
import { LiveSubscription } from '@/features/subscription/LiveSubscription';
import { ApiError, apiFieldError } from '@/apis/client';
import type { TutoringCreateRequest } from './createModel';
import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { useTutoringDraft } from './TutoringDraftProvider';
import { buildTutoringRequest } from './createModel';
import { renameConsultStudent } from '@/apis/consultCurriculum';
import { getCurrentTutoringDraft } from '@/apis/tutoringDrafts';
import { comparablePayload } from './savedDraftModel';
import type { SavedTutoringDraft } from './savedDraftModel';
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
import { FieldLabel } from './FormFields';
import { Chip } from '@/components/Chip';
import { TextInput } from '@/components/TextInput';
import type { TextFieldProps } from './FormFields';
import { TutoringFormLayout } from './TutoringFormLayout';
import { semantic } from '@/styles/colors';
import { gap, lineWeight, padding, radius } from '@/styles/measurement';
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
  secondaryLabel?: boolean;
};

/** 하이픈을 자동으로 넣고, 입력칸을 벗어났을 때 번호가 틀리면 오류 문구를 보여 주는 입력칸 */
function PhoneField({
  value,
  onChangeText,
  onBlur,
  label,
  required,
  secondaryLabel = false,
  ...props
}: PhoneFieldProps) {
  const [touched, setTouched] = useState(false);
  const invalid = touched && value.length > 0 && !isValidPhone(value);

  return (
    <View style={s.phoneField}>
      <View style={s.phoneLabel}>
        {secondaryLabel ? (
          <Text style={s.secondaryPhoneLabel}>{label}</Text>
        ) : (
          <FieldLabel label={label} required={required} />
        )}
      </View>
      <TextInput
        {...props}
        accessibilityLabel={label}
        value={value}
        onChangeText={(text) => onChangeText(formatPhone(text))}
        onBlur={(e) => {
          setTouched(true);
          onBlur?.(e);
        }}
        errorMessage={invalid ? INVALID_PHONE_MESSAGE : undefined}
        keyboardType="phone-pad"
        placeholder="전화번호를 입력해주세요"
        returnKeyType="done"
        large
      />
    </View>
  );
}

const savedTitles = { MOTHER: '어머님', FATHER: '아버님', GUARDIAN: '보호자님' } as const;
const savedFrequencies = {
  EVERY_SESSION: '매 수업 후',
  AT_SETTLEMENT: '정산 때만',
  NONE: '보내지 않음',
} as const;

/** 저장본과 승인 상태가 화면을 연 뒤 바뀌지 않았는지 확인하고 생성 요청을 만듭니다. */
async function buildSavedRequest(
  saved: SavedTutoringDraft,
  parents: Parent[],
  studentPhone: string,
  signal: AbortSignal,
): Promise<TutoringCreateRequest> {
  const latest = await getCurrentTutoringDraft(signal);
  if (
    !latest ||
    latest.draftId !== saved.draftId ||
    latest.status !== 'APPROVED' ||
    comparablePayload(latest.payload) !== comparablePayload(saved.payload)
  )
    throw new Error('저장본 또는 승인 상태가 바뀌었어요. 학생 목록에서 다시 확인해 주세요.');
  const digits = (phone: string) => phone.replaceAll('-', '');
  return {
    ...latest.payload,
    invite: {
      parents: parents
        .filter((p, i) => i === 0 || p.phone.length > 0)
        .map((p) => ({
          phone: digits(p.phone),
          ...(p.title
            ? {
                label: ({ 어머님: 'MOTHER', 아버님: 'FATHER', 보호자님: 'GUARDIAN' } as const)[
                  p.title
                ],
              }
            : {}),
        })),
      ...(studentPhone ? { studentPhone: digits(studentPhone) } : {}),
    },
    draftId: latest.draftId,
  };
}

/** T-05 과외 만들기 · 초대 (5/5 단계). saved가 있으면 저장해 둔 과외를 이어 만듭니다. */
export function InviteScreen({ saved }: { saved?: SavedTutoringDraft }) {
  const draft = useTutoringDraft();
  const restoredInvite = draft.formDrafts.get(TUTORING_INVITE_INPUT) as
    { parents: Parent[]; studentPhone: string } | undefined;
  const [parents, setParents] = useState<Parent[]>(() =>
    saved
      ? saved.payload.invite.parents.map((p) => ({
          phone: formatPhone(p.phone),
          title: p.label ? savedTitles[p.label] : null,
        }))
      : (restoredInvite?.parents ?? [emptyParent()]),
  );
  const [studentPhone, setStudentPhone] = useState(() =>
    formatPhone(saved?.payload.invite.studentPhone ?? restoredInvite?.studentPhone ?? ''),
  );
  const router = useRouter();
  const sharing = useKakaoShare();
  const [subscriptionBody, setSubscriptionBody] = useState<TutoringCreateRequest | null>(null);
  const [firstInvoiceId, setFirstInvoiceId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(() =>
    hasPendingCreation()
      ? '이전 저장 결과를 확인하지 못했어요. 입력을 바꾸지 않고 같은 요청으로 다시 확인할 수 있어요.'
      : '',
  );
  const [uncertain, setUncertain] = useState(() => hasPendingCreation());
  const [savedId, setSavedId] = useState<number | null>(null);
  // 저장하면 입력 초안을 비우므로, 보이는 요약은 저장한 순간의 값으로 남깁니다.
  const [savedFrequency, setSavedFrequency] = useState<string | null>(null);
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
  const reportFrequency = saved
    ? savedFrequencies[saved.payload.settings.parentUpdateFrequency]
    : draft.operation
      ? (
          {
            EVERY_LESSON: '매 수업 후',
            SETTLEMENT_ONLY: '정산 때만',
            NONE: '보내지 않음',
          } as const
        )[draft.operation.reportFrequency]
      : '보내지 않음';
  const inviteSummary = [
    { label: '학부모', value: `초대 링크 / 근황 ${savedFrequency ?? reportFrequency}` },
    ...(studentPhone.trim() ? [{ label: '학생', value: '초대 링크' }] : []),
    { label: '함께 보내요', value: '수업 계획서' },
  ];

  const updateParent = (index: number, patch: Partial<Parent>) =>
    setParents((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)));

  // 첫 번째 학부모 번호는 필수, 나머지 번호는 입력했다면 올바른 형식이어야 합니다.
  const optionalOk = (phone: string) => phone.length === 0 || isValidPhone(phone);
  // 초대를 보냈거나 저장한 뒤 뒤로 가기를 누르면 다음으로 넘어갑니다. 공유를 취소하면 이 화면에 남습니다.
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    if (finished && firstInvoiceId === null) router.replace('/home');
  }, [finished, firstInvoiceId, router]);

  function shareInvite(tutoringId: number) {
    void sharing
      .share({ kind: 'INVITE', tutoringId })
      .then(() => {
        if (active.current) setFinished(true);
      })
      .catch(() => {});
  }

  const canProceed =
    savedId !== null
      ? !sharing.dialog && !finished
      : uncertain ||
        (Boolean(saved || (draft.student && draft.textbook && draft.settlement)) &&
          isValidPhone(parents[0].phone) &&
          parents.slice(1).every((p) => optionalOk(p.phone)) &&
          optionalOk(studentPhone));

  async function submit() {
    if (!canProceed || locked.current) return;
    // 이미 저장한 과외는 다시 저장하지 않고 초대만 다시 보냅니다.
    if (savedId !== null) {
      shareInvite(savedId);
      return;
    }
    let body: TutoringCreateRequest | undefined;
    try {
      if (!uncertain && !saved) body = buildTutoringRequest(draft, parents, studentPhone);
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
      if (!uncertain && saved)
        body = await buildSavedRequest(saved, parents, studentPhone, request.signal);
      // 저장본으로 만드는 경우에는 작성 중인 입력을 건드리지 않습니다.
      if (!saved) draft.forgetStored();
      const handoff = saved ? null : draft.curriculumHandoff;
      // 이름을 맞추지 못해도 과외 만들기는 막지 않습니다.
      if (!uncertain && handoff && body && body.student.name !== handoff.student.name)
        await renameConsultStudent(
          handoff.consultStudentId,
          body.student.name,
          request.signal,
        ).catch(() => {});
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
      setSavedFrequency(reportFrequency);
      shareInvite(result.tutoringId);
      // 과외 저장 성공은 카카오 초대 발송 완료가 아닙니다.
      // 저장본으로 만든 경우에는 따로 작성 중인 입력을 지우지 않습니다.
      if (!saved) draft.reset();
    } catch (error) {
      if (!active.current) return;
      if (error instanceof ApiError && error.code === 'TUTORING402_1' && body) {
        setUncertain(false);
        setSubscriptionBody(body);
        if (!saved) draft.keepStored();
        return;
      }
      const nameError = apiFieldError(error, 'student.name') ?? apiFieldError(error, 'studentName');
      const holderError = apiFieldError(error, 'account.accountHolder');
      if (!saved && (nameError || holderError)) {
        draft.keepStored();
        draft.formDrafts.set(TUTORING_FIELD_ERRORS, {
          ...(nameError
            ? {
                studentName: {
                  value: body?.student.name ?? draft.student?.name ?? '',
                  message: nameError,
                },
              }
            : {}),
          ...(holderError
            ? {
                holder: {
                  value: body?.account.accountHolder ?? draft.settlement?.holder ?? '',
                  message: holderError,
                },
              }
            : {}),
        });
        draft.formDrafts.set(TUTORING_INVITE_INPUT, { parents, studentPhone });
        setUncertain(false);
        router.push(nameError ? '/tutoring/student' : '/tutoring/settlement');
        return;
      }
      const knownFailure = creationFailureIsFinal(error) || !hasPendingCreation();
      setUncertain(!knownFailure);
      if (knownFailure && !saved) draft.keepStored();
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
  return (
    <TutoringFormLayout
      step={5}
      canProceed={canProceed}
      submitting={submitting}
      onNext={submit}
      ctaLabel={
        savedId !== null
          ? '초대 링크 보내기'
          : uncertain
            ? '같은 저장 요청 다시 확인'
            : '저장하고 초대 링크 보내기'
      }
      // 저장한 뒤에는 앞 단계의 입력이 비어 있어 되돌아가지 않습니다.
      onBack={savedId !== null ? () => setFinished(true) : undefined}
      loadingOverlay={false}
      toast={message || undefined}
    >
      {sharing.dialog}
      {finished && savedId !== null && firstInvoiceId !== null && (
        <FirstInvoiceAction
          autoOpen
          invoiceId={firstInvoiceId}
          tutoringId={savedId}
          onDone={() => router.replace('/home')}
        />
      )}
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
      {uncertain ? (
        <ActionButton label="학생 목록에서 확인하기" onPress={() => router.replace('/students')} />
      ) : null}
      <View
        pointerEvents={submitting || uncertain || savedId !== null ? 'none' : 'auto'}
        accessibilityElementsHidden={submitting}
        style={s.fields}
      >
        {parents.map((parent, index) => (
          <Fragment key={index}>
            {index > 0 && <View style={s.sectionDivider} />}
            <View style={s.parentSection}>
              <View style={s.parentHeadingRow}>
                <Text role="heading" style={s.parentHeading}>
                  학부모 {index + 1}
                </Text>
                {index > 0 && (
                  <Pressable
                    role="button"
                    accessibilityLabel={`학부모 ${index + 1} 입력칸 삭제`}
                    disabled={submitting || uncertain}
                    hitSlop={8}
                    onPress={() => setParents((prev) => prev.filter((_, i) => i !== index))}
                    style={({ pressed }) => [s.deleteButton, pressed && s.deleteButtonPressed]}
                  >
                    <Text style={s.deleteLabel}>삭제</Text>
                  </Pressable>
                )}
              </View>
              <View style={s.parentFields}>
                <PhoneField
                  label={index === 0 ? '학부모 휴대폰 번호' : `학부모 휴대폰 번호 ${index + 1}`}
                  required={index === 0}
                  secondaryLabel={index > 0}
                  value={parent.phone}
                  editable={!submitting && !uncertain}
                  onChangeText={(phone) => updateParent(index, { phone })}
                />
                <View style={s.titleField}>
                  <View style={s.titleLabel}>
                    <FieldLabel
                      label={index === 0 ? '호칭' : `호칭 ${index + 1}`}
                      required={false}
                      strong
                    />
                  </View>
                  <View
                    role="radiogroup"
                    accessibilityLabel={index === 0 ? '호칭' : `호칭 ${index + 1}`}
                    style={s.titleChips}
                  >
                    {TITLES.map((title) => (
                      <Chip
                        key={title}
                        label={title}
                        muted
                        role="radio"
                        disabled={submitting || uncertain}
                        selected={parent.title === title}
                        onPress={() => updateParent(index, { title })}
                      />
                    ))}
                  </View>
                </View>
              </View>
            </View>
          </Fragment>
        ))}
        {parents.length < MAX_PARENTS && (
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
        )}
        <View style={s.sectionDivider} />
        <PhoneField
          label="학생 휴대폰"
          required={false}
          value={studentPhone}
          editable={!submitting && !uncertain}
          onChangeText={setStudentPhone}
        />

        <View style={s.inviteSection}>
          <Text style={s.sectionLabel}>이렇게 초대해요</Text>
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
                {'초대를 수락해야 알림이 시작돼요. 링크로 볼지, 앱으로 볼지는 받는 분이 골라요.'}
              </Text>
            </View>
          )}
        </View>
      </View>
    </TutoringFormLayout>
  );
}

const s = StyleSheet.create({
  fields: { marginTop: -gap[20] },
  addButton: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: gap[8],
    marginTop: gap[20],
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
  phoneField: { gap: gap[8] },
  phoneLabel: { paddingHorizontal: padding[8] },
  secondaryPhoneLabel: { ...typography.body[4].semiBold, color: semantic.text.default.neutral },
  parentSection: { gap: gap[12] },
  parentFields: { gap: gap[20] },
  titleField: { gap: gap[8] },
  titleLabel: { height: 20, paddingHorizontal: padding[4] },
  titleChips: { flexDirection: 'row', flexWrap: 'wrap', gap: gap[8] },
  parentHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: padding[8],
  },
  parentHeading: { ...typography.body[2].bold, color: semantic.text.default.normal },
  deleteButton: { minHeight: 24, justifyContent: 'center', paddingHorizontal: padding[12] },
  deleteButtonPressed: { opacity: 0.6 },
  deleteLabel: { ...typography.body[4].semiBold, color: semantic.text.feedback.warning },
  sectionDivider: {
    height: 12,
    marginHorizontal: -padding[24],
    marginTop: gap[20],
    marginBottom: gap[20],
    backgroundColor: semantic.surface.default,
  },
  inviteSection: { marginTop: gap[20], gap: gap[12] },
  sectionLabel: {
    ...typography.body[5].semiBold,
    minHeight: 20,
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
