import { useCallback, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getCurrentTutoringDraft } from '@/apis/tutoringDrafts';
import { createTutoring } from '@/apis/tutorings';
import { useApiResource, apiMessage } from '@/hooks/useApiResource';
import { useSubmission } from '@/features/session-record/useSubmission';
import { useKakaoShare } from '@/features/sharing/useKakaoShare';
import { ApiState } from '@/components/ApiState';
import { ActionButton } from '@/components/ActionButton';
import { publicStyles as s } from '@/features/parent-links/PublicSections';
import { gradeName, subjectNames, comparablePayload } from './savedDraftModel';
import { LiveSubscription } from '@/features/subscription/LiveSubscription';
import { ApiError } from '@/apis/client';
import type { CreatedTutoring } from '@/apis/tutorings';
import type { TutoringCreateRequest } from './createModel';
export default function ResumeTutoringScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const submission = useSubmission(),
    sharing = useKakaoShare();
  const [created, setCreated] = useState<CreatedTutoring | null>(null);
  const [message, setMessage] = useState('');
  const [subscription, setSubscription] = useState<TutoringCreateRequest | null>(null);
  const { state, retry } = useApiResource(
    useCallback(
      async (signal) => {
        if (typeof id !== 'string' || !/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id)))
          throw new Error('저장한 과외 주소를 확인해 주세요.');
        const saved = await getCurrentTutoringDraft(signal);
        if (saved && saved.draftId !== Number(id))
          throw new Error('저장본이 다른 과외로 바뀌었어요. 학생 목록에서 다시 선택해 주세요.');
        return saved;
      },
      [id],
    ),
  );
  if (created)
    return (
      <SafeAreaView style={s.safe}>
        <ScrollView contentContainerStyle={s.content}>
          <Text role="heading" style={s.title}>
            과외를 저장했어요
          </Text>
          <Text style={s.text}>
            승인된 저장본으로 과외 생성을 마쳤어요. 학부모 초대는 별도로 보내 주세요.
          </Text>
          <ActionButton
            label="학부모 초대 보내기"
            onPress={() =>
              void sharing.share({ kind: 'INVITE', tutoringId: created.tutoringId }).catch(() => {})
            }
          />
          {created.firstInvoice && (
            <ActionButton
              label="첫 교육비 안내 보내기"
              onPress={() =>
                void sharing
                  .share({
                    kind: 'FIRST_INVOICE',
                    tutoringId: created.tutoringId,
                    sourceId: created.firstInvoice!.invoiceId,
                  })
                  .catch(() => {})
              }
            />
          )}
          <ActionButton
            label="학생 목록으로"
            variant="secondary"
            onPress={() => router.replace('/students')}
          />
        </ScrollView>
        {sharing.dialog}
      </SafeAreaView>
    );
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
      />
    );
  const saved = state.data;
  if (!saved)
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.content}>
          <Text style={s.text}>
            이어 만들 저장본이 없어요. 이미 생성한 과외는 학생 목록에서 확인해 주세요.
          </Text>
          <ActionButton label="학생 목록으로" onPress={() => router.replace('/students')} />
        </View>
      </SafeAreaView>
    );
  const p = saved.payload;
  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.content}>
        <Text role="heading" style={s.title}>
          저장한 과외 이어 만들기
        </Text>
        <Text style={s.heading}>
          {p.student.name} · {gradeName(p.student.gradeLevel, p.student.gradeOther)} ·{' '}
          {p.student.subjects
            .map((v) => (v === 'OTHER' ? (p.student.subjectOther ?? '기타') : subjectNames[v]))
            .join(' · ')}
        </Text>
        <Text style={s.note}>
          {
            {
              APPROVED: '구독 승인 완료 · 저장한 내용을 확인하고 과외 생성을 마무리해 주세요.',
              PENDING: '구독 입금 확인 중 · 승인 후 이어 만들 수 있어요.',
              REJECTED: '구독 입금을 확인하지 못했어요. 금액·입금자명을 확인해 주세요.',
              PAYMENT_REQUIRED: '구독 입금 확인이 필요해요.',
            }[saved.status]
          }
        </Text>
        <View style={s.card}>
          <Text role="heading" style={s.heading}>
            교재·수업 일정
          </Text>
          {p.textbooks.map((t, i) => (
            <Text key={i} style={s.text}>
              {t.name} ·{' '}
              {
                {
                  UNIT: 'Unit',
                  SECTION: '단원',
                  CHAPTER: 'Chapter',
                  PAGE: 'Page',
                  ROUND: '회',
                  CUSTOM: t.customUnitLabel ?? '기타',
                }[t.progressUnit]
              }{' '}
              · 시작 진도 {t.startPosition ?? '미입력'}
            </Text>
          ))}
          {p.schedules.map((v, i) => (
            <Text key={i} style={s.text}>
              {['월', '화', '수', '목', '금', '토', '일'][v.dayOfWeek - 1]} {v.startTime}~
              {v.endTime}
            </Text>
          ))}
        </View>
        <View style={s.card}>
          <Text role="heading" style={s.heading}>
            정산·계좌
          </Text>
          <Text style={s.text}>
            {p.policy.settlementSessionCount}회 ·{' '}
            {p.policy.paymentTiming === 'PREPAID' ? '선불' : '후불'} ·{' '}
            {p.policy.tuitionFee.toLocaleString('ko-KR')}원
          </Text>
          <Text selectable style={s.text}>
            {p.account.bankName} {p.account.accountNumber} {p.account.accountHolder}
          </Text>
        </View>
        <View style={s.card}>
          <Text role="heading" style={s.heading}>
            공유·초대
          </Text>
          <Text style={s.text}>
            학부모 근황:{' '}
            {
              { EVERY_SESSION: '매 수업 후', AT_SETTLEMENT: '정산 때만', NONE: '보내지 않음' }[
                p.settings.parentUpdateFrequency
              ]
            }{' '}
            · 숙제 알림 {p.settings.homeworkNotifyEnabled ? '켜짐' : '꺼짐'}
          </Text>
          {p.invite.parents.map((v, i) => (
            <Text key={i} style={s.text}>
              {{ MOTHER: '어머니', FATHER: '아버지', GUARDIAN: '보호자' }[v.label ?? 'GUARDIAN']} ·{' '}
              {v.phone}
            </Text>
          ))}
          {p.invite.studentPhone && <Text style={s.text}>학생 · {p.invite.studentPhone}</Text>}
        </View>
        {message && (
          <Text role="alert" style={s.note}>
            {message}
          </Text>
        )}
        {saved.status === 'APPROVED' && (
          <ActionButton
            label="저장한 내용으로 과외 생성"
            disabled={submission.pending}
            loading={submission.pending}
            onPress={() => {
              setMessage('');
              void submission.run(
                async (signal) => {
                  const latest = await getCurrentTutoringDraft(signal);
                  if (
                    !latest ||
                    latest.draftId !== saved.draftId ||
                    latest.status !== 'APPROVED' ||
                    comparablePayload(latest.payload) !== comparablePayload(saved.payload)
                  )
                    throw new Error('저장본 또는 승인 상태가 바뀌었어요. 다시 불러와 주세요.');
                  try {
                    return await createTutoring(
                      { ...latest.payload, draftId: latest.draftId },
                      signal,
                    );
                  } catch (e) {
                    if (!signal.aborted)
                      setMessage(
                        e instanceof TypeError
                          ? '연결 상태를 확인하지 못했어요. 학생 목록을 먼저 확인해 주세요.'
                          : apiMessage(e),
                      );
                    if (e instanceof ApiError && e.code === 'TUTORING402_1' && !signal.aborted)
                      setSubscription(latest.payload);
                    throw e;
                  }
                },
                (v) => setCreated(v),
              );
            }}
          />
        )}
        {saved.paymentRequestId && (
          <ActionButton
            label="구독 입금 상태 보기"
            variant="secondary"
            disabled={submission.pending}
            onPress={() => router.push(`/payment/status/${saved.paymentRequestId}`)}
          />
        )}
        {['REJECTED', 'PAYMENT_REQUIRED'].includes(saved.status) && (
          <ActionButton
            label="저장본으로 구독 다시 요청"
            disabled={submission.pending}
            onPress={() => setSubscription(p)}
          />
        )}
        {submission.error && (
          <Text role="alert" style={s.note}>
            과외 생성 결과를 확인하지 못했어요. 같은 저장본의 승인 상태와 학생 목록을 먼저 확인해
            주세요.
          </Text>
        )}
        <ActionButton
          label="저장본 다시 불러오기"
          variant="secondary"
          disabled={submission.pending}
          onPress={retry}
        />
        <ActionButton
          label="학생 목록으로"
          variant="secondary"
          disabled={submission.pending}
          onPress={() => router.replace('/students')}
        />
      </ScrollView>
      {subscription && (
        <LiveSubscription
          body={subscription}
          onClose={() => setSubscription(null)}
          onSaved={() => {
            setSubscription(null);
            retry();
          }}
        />
      )}
    </SafeAreaView>
  );
}
