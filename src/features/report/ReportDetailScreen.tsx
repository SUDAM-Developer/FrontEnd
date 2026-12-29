import { BottomDim } from '@/components/BottomDim';
import { AiDraftTag } from '@/components/AiDraftTag';
import arrowBackImage from '../../../assets/images/arrow_back.svg';
import checkboxCheckedImage from '../../../assets/images/checkbox-checked.svg';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentRef, ReactNode } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import type { TextInput as RNTextInput } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { TextInput } from '@/components/TextInput';
import { reportComment } from './apiData';
import { apiMessage } from '@/hooks/useApiResource';
import { FeeEditSheet } from './FeeEditSheet';
import { ReportStatusTag } from './ReportCard';
import { SoftenedSentences } from './SoftenedSentences';
import { detail as s } from './styles';
import { formatDateTime, formatPeriod, formatWon, givenName } from './types';
import type { FeeEdit, ReportDetail } from './types';
import type { ApiParentResponse, ApiReportCommentResponse } from '@/apis/models';

const TOAST_MS = 3000;
/** AI 초안을 다시 확인하는 간격과 횟수(약 1분). 넘으면 직접 입력할 수 있게 입력칸을 엽니다. */
const DRAFT_POLL_MS = 3000;
const DRAFT_POLL_LIMIT = 20;

export type ReportDetailScreenProps = {
  report: ReportDetail;
  onBack: () => void;
  onSend: (comment: string, participantId?: number) => Promise<void> | void;
  /** AI 초안을 만드는 동안 코멘트를 다시 조회합니다. */
  onLoadComment: (signal: AbortSignal) => Promise<ReportDetail['comment']>;
  onRegenerateComment?: (signal: AbortSignal) => Promise<ApiReportCommentResponse>;
  onSaveComment?: (comment: string) => Promise<ApiReportCommentResponse>;
  onSaveFee?: (edit: FeeEdit, signal: AbortSignal) => Promise<void>;
  parents?: ApiParentResponse[];
};
export function ReportDetailScreen({
  report,
  onBack,
  onSend,
  onLoadComment,
  onSaveComment,
  onRegenerateComment,
  onSaveFee,
  parents = [],
}: ReportDetailScreenProps) {
  // 서버 발송 상태는 편집 제한에만 사용하고 학부모별 공유는 계속 제공합니다.
  const status = report.status;
  const readOnly = status === 'sent';
  const [serverComment, setServerComment] = useState(report.comment);
  const [comment, setComment] = useState(report.comment.draft);
  const [source, setSource] = useState(report.comment.source);
  // 선생님이 코멘트를 한 번이라도 고쳤는지. 고친 뒤에는 "직접 수정" 대신 "다시 수정"을 보여 줍니다.
  const [edited, setEdited] = useState(
    report.comment.draft !== '' && report.comment.source !== 'AI_DRAFT',
  );
  const [checked, setChecked] = useState(
    Boolean(report.comment.reviewed && (readOnly || !report.comment.recordChanged)),
  );
  const [savedComment, setSavedComment] = useState(report.comment.draft);
  const [softened, setSoftened] = useState(report.comment.softened);
  const [drafting, setDrafting] = useState(report.comment.drafting);
  const [generation, setGeneration] = useState(report.comment);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [feeSheetOpen, setFeeSheetOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [recipient, setRecipient] = useState<number | undefined>(
    parents.length === 1 ? parents[0].participantId : undefined,
  );
  const commentInput = useRef<ComponentRef<typeof RNTextInput>>(null);
  // 웹에서는 링크를 누르는 순간 입력칸이 먼저 blur되므로, 누르기 시작할 때의 편집 여부를 기억합니다.
  const editingOnPress = useRef(false);
  const locked = useRef(false);
  const regenerateRequest = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      regenerateRequest.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);
  const applyComment = useCallback((next: ReportDetail['comment'], reviewed: boolean) => {
    setComment(next.draft);
    setSavedComment(next.draft);
    setSource(next.source);
    setSoftened(next.softened);
    setChecked(reviewed);
    setDrafting(next.drafting);
    setGeneration(next);
    setEdited(next.draft !== '' && next.source !== 'AI_DRAFT');
  }, []);
  // 재조회는 저장된 내용을 갱신하되 아직 저장하지 않은 입력은 덮어쓰지 않습니다.
  if (report.comment !== serverComment && !pending) {
    setServerComment(report.comment);
    if (comment === savedComment) {
      applyComment(
        report.comment,
        Boolean(report.comment.reviewed && (readOnly || !report.comment.recordChanged)),
      );
    } else {
      setChecked(false);
      setNotice('최신 코멘트를 불러왔어요. 작성 중인 내용은 유지했으니 확인 후 저장해 주세요.');
    }
  }
  useEffect(() => {
    if (!drafting) return;
    const controller = new AbortController();
    let tries = 0;
    let timer = setTimeout(poll, DRAFT_POLL_MS);
    async function poll() {
      tries += 1;
      const next = await onLoadComment(controller.signal).catch(() => null);
      if (controller.signal.aborted) return;
      if (next && !next.drafting) {
        applyComment(next, Boolean(next.reviewed && !next.recordChanged));
      } else if (tries >= DRAFT_POLL_LIMIT) {
        setDrafting(false);
        setChecked(false);
        setNotice('초안 상태를 확인하지 못했어요. 코멘트를 확인한 뒤 다시 저장해 주세요.');
      } else timer = setTimeout(poll, DRAFT_POLL_MS);
    }
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [applyComment, drafting, onLoadComment]);
  async function regenerate() {
    if (!onRegenerateComment || locked.current || readOnly || drafting) return;
    locked.current = true;
    setPending(true);
    setNotice(null);
    const request = new AbortController();
    regenerateRequest.current = request;
    try {
      const next = await onRegenerateComment(request.signal);
      if (mounted.current) applyComment(reportComment(next), false);
    } catch (error) {
      if (mounted.current) setNotice(apiMessage(error));
    } finally {
      locked.current = false;
      if (mounted.current) setPending(false);
    }
  }
  const busy = pending;
  const validComment = comment.trim().length > 0 && comment.length <= 1000;
  const fee = report.fee;
  async function confirmComment() {
    if (locked.current || busy || drafting || readOnly || !validComment) return;
    locked.current = true;
    setPending(true);
    setNotice(null);
    try {
      if (!onSaveComment) throw new Error('코멘트 저장을 연결하지 못했어요.');
      const result = await onSaveComment(comment);
      if (!mounted.current) return;
      applyComment(reportComment(result), result.reviewed);
      setNotice(result.reviewed ? '코멘트를 확인했어요' : null);
    } catch (error) {
      if (mounted.current) setNotice(apiMessage(error));
    } finally {
      locked.current = false;
      if (mounted.current) setPending(false);
    }
  }
  async function send() {
    if (locked.current || busy || drafting || !checked || comment !== savedComment || !validComment)
      return;
    locked.current = true;
    setPending(true);
    setNotice(null);
    try {
      await onSend(comment, recipient);
      // TODO: 시안의 "다음 사이클은 O월 O일부터 시작돼요"는 서버가 날짜를 주면 덧붙입니다.
      if (mounted.current) setToast('발송 확인을 저장했어요');
    } catch (error) {
      if (mounted.current) setNotice(apiMessage(error));
    } finally {
      locked.current = false;
      if (mounted.current) setPending(false);
    }
  }
  return (
    <View style={s.page}>
      <SafeAreaView edges={['top', 'bottom']} style={s.safe}>
        <View style={s.phone}>
          <View style={s.navBar}>
            <Pressable
              role="button"
              accessibilityLabel="뒤로 가기"
              onPress={onBack}
              disabled={busy}
              hitSlop={8}
            >
              <Image source={arrowBackImage} style={s.icon} />
            </Pressable>
            <Text role="heading" style={s.navTitle}>
              {report.studentName}
            </Text>
            <View style={s.icon} />
          </View>
          <ScrollView
            contentContainerStyle={s.content}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
          >
            <View style={s.overview}>
              <View style={s.summary}>
                {/* 발송 전이 기본 상태라 태그를 두지 않고, 완료·예약·실패만 표시합니다. */}
                {status !== 'created' && (
                  <View style={s.statusTag}>
                    <ReportStatusTag status={status} />
                  </View>
                )}
                <View style={s.summaryTexts}>
                  <Text role="heading" style={s.title}>
                    {givenName(report.studentName)}의 {report.sessionCount}회차 수업을 모두
                    마무리했어요
                  </Text>
                  <View style={s.meta}>
                    <Text style={s.metaText}>
                      {formatPeriod(report.periodStart, report.periodEnd, '~')}
                    </Text>
                    <Text style={s.metaText}>{report.teacherName} 선생님</Text>
                  </View>
                </View>
              </View>
              <View style={s.stats}>
                <StatCard
                  title="수업 현황"
                  items={[
                    ['수업', `${report.stats.completedSessions}/${report.stats.totalSessions}`],
                    ['휴강', `${report.stats.cancelledSessions}회`],
                  ]}
                />
                <StatCard
                  title="학습 현황"
                  items={[
                    [
                      '숙제',
                      report.stats.homeworkRate == null ? '-' : `${report.stats.homeworkRate}%`,
                    ],
                    ['이해도', report.stats.understanding ?? '-'],
                  ]}
                />
              </View>
            </View>
            <View style={s.band} />
            <View style={s.section}>
              <Text style={s.sectionLabel}>진도</Text>
              <View style={s.card}>
                <View style={s.tableHeader}>
                  <Text style={s.tableHeaderText}>교재</Text>
                  <View style={s.lessonCols}>
                    <Text style={s.tableHeaderText}>시작</Text>
                    <Text style={s.tableHeaderText}>완료</Text>
                  </View>
                </View>
                <View style={s.divider} />
                <View style={s.rows}>
                  {report.progress.length === 0 ? (
                    <Text>기록된 진도가 없어요.</Text>
                  ) : (
                    report.progress.map((item, i) => (
                      <Fragment key={`${item.textbook}-${i}`}>
                        {i > 0 && <View style={s.divider} />}
                        <View style={s.tableRow}>
                          <Text style={s.textbook}>{item.textbook}</Text>
                          <View style={s.lessonCols}>
                            <Text style={s.startLesson}>{item.startLesson}</Text>
                            <Text style={s.currentLesson}>{item.currentLesson}</Text>
                          </View>
                        </View>
                      </Fragment>
                    ))
                  )}
                </View>
              </View>
            </View>
            <View style={s.comment}>
              <View>
                <View style={s.sectionHeader}>
                  <View style={s.commentLabel}>
                    <Text style={s.sectionLabel}>선생님 코멘트</Text>
                    {(drafting || (source?.startsWith('AI_') && savedComment !== '')) && (
                      <AiDraftTag />
                    )}
                  </View>
                  {!readOnly && (
                    <LinkButton
                      label={editing ? '수정 완료' : edited ? '다시 수정' : '직접 수정'}
                      onPointerDown={() => {
                        editingOnPress.current = editing;
                      }}
                      onPress={
                        busy || drafting
                          ? undefined
                          : () => {
                              const input = commentInput.current;
                              if (editingOnPress.current || input?.isFocused()) input?.blur();
                              else input?.focus();
                              editingOnPress.current = false;
                            }
                      }
                    />
                  )}
                </View>
                <View style={s.commentInput}>
                  {drafting ? (
                    <View
                      role="progressbar"
                      accessibilityLabel="AI 코멘트 초안 만드는 중"
                      aria-busy
                      style={s.commentSkeleton}
                    />
                  ) : (
                    <TextInput
                      ref={commentInput}
                      placeholder="코멘트를 입력해 주세요"
                      onFocus={() => setEditing(true)}
                      onBlur={() => setEditing(false)}
                      accessibilityLabel="선생님 코멘트"
                      value={comment}
                      onChangeText={(value) => {
                        setComment(value);
                        setEdited(true);
                        setChecked(false);
                        setNotice(null);
                      }}
                      editable={!readOnly && !busy}
                      multiline
                      scrollEnabled={false}
                      textAlignVertical="top"
                      errorMessage={
                        comment.length > 1000 ? '코멘트는 1,000자 이내로 입력해 주세요.' : undefined
                      }
                    />
                  )}
                  {!readOnly && (
                    <Pressable
                      role="checkbox"
                      accessibilityLabel="코멘트를 확인했어요"
                      accessibilityState={{
                        checked,
                        disabled: busy || drafting || !validComment,
                      }}
                      aria-checked={checked}
                      disabled={busy || drafting || !validComment}
                      onPress={() => {
                        if (checked) {
                          setChecked(false);
                          setNotice(null);
                        } else void confirmComment();
                      }}
                      hitSlop={8}
                      style={s.checkRow}
                    >
                      <View aria-hidden style={s.checkSlot}>
                        {checked ? (
                          <Image source={checkboxCheckedImage} style={s.checkBoxImage} />
                        ) : (
                          <View style={s.checkBox} />
                        )}
                      </View>
                      <Text style={s.checkLabel}>코멘트를 확인했어요</Text>
                    </Pressable>
                  )}
                </View>
              </View>
              {generation.recordChanged && !readOnly && (
                <View style={s.recordChanged}>
                  <Text role="status" style={s.recordChangedText}>
                    수업 기록이 바뀌었어요. 코멘트를 확인해 주세요.
                  </Text>
                  {onRegenerateComment && (
                    <ActionButton
                      label="초안 다시 만들기"
                      size="M"
                      variant="text"
                      loading={pending}
                      disabled={busy || drafting}
                      onPress={() => void regenerate()}
                    />
                  )}
                </View>
              )}
              {generation.memoCount !== undefined && (
                <Text style={s.helpText}>관찰 메모 {generation.memoCount}건</Text>
              )}
              {!drafting && generation.generationStatus === 'SKIPPED' && (
                <Text role="status" style={s.helpText}>
                  초안을 만들 수업 기록이 부족해요. 코멘트를 직접 입력할 수 있어요.
                </Text>
              )}
              {!drafting && generation.generationStatus === 'FAILED' && (
                <Text role="status" style={s.helpText}>
                  초안을 만들지 못했어요. 코멘트를 직접 입력해 주세요.
                </Text>
              )}
              {softened.length > 0 && (
                <>
                  <View style={s.divider} />
                  <SoftenedSentences sentences={softened} />
                </>
              )}
            </View>
            {fee ? (
              <View>
                <View style={s.sectionHeader}>
                  <Text style={s.sectionLabel}>교육비 안내</Text>
                  {!readOnly && (
                    <LinkButton
                      label="수정"
                      onPress={!busy && onSaveFee ? () => setFeeSheetOpen(true) : undefined}
                    />
                  )}
                </View>
                <InfoCard
                  highlight={{ label: '총 교육비', value: formatWon(fee.total) }}
                  rows={[
                    ['적용설정', fee.setting],
                    ...((fee.previousUnpaidAmount ?? 0) > 0
                      ? [['지난 미납액', formatWon(fee.previousUnpaidAmount!)] as [string, string]]
                      : []),
                    ...(fee.editReason
                      ? [['교육비 수정 사유', fee.editReason] as [string, string]]
                      : []),
                    ...(fee.countedSessions !== null
                      ? [
                          [
                            fee.calculationNote ? '인정 회차 · 회당 단가' : '인정 회차 × 회당 단가',
                            `${fee.countedSessions}회${fee.calculationNote ? ' · ' : ' × '}${formatWon(fee.unitPrice)}`,
                          ] as [string, string],
                        ]
                      : []),
                    ...(fee.calculatedAmount !== undefined
                      ? [['자동 계산 교육비', formatWon(fee.calculatedAmount)] as [string, string]]
                      : []),
                    ...(fee.calculatedAmount !== undefined && fee.total !== fee.calculatedAmount
                      ? [
                          [
                            '교육비 조정',
                            `${fee.total > fee.calculatedAmount ? '+' : ''}${formatWon(fee.total - fee.calculatedAmount)}`,
                          ] as [string, string],
                        ]
                      : []),
                    ['휴강', fee.cancellation],
                    ['입금 계좌', fee.account],
                  ]}
                />
                {fee.calculationNote && <Text style={s.helpText}>{fee.calculationNote}</Text>}
              </View>
            ) : (
              <Text style={s.helpText}>
                조회할 교육비 청구가 없어요. 리포트 내용은 계속 확인할 수 있어요.
              </Text>
            )}
            {readOnly && (
              <InfoCard
                rows={[
                  ['발송', report.sentAt ? formatDateTime(report.sentAt) : '-'],
                  ['학부모 열람', report.parentReadAt ? formatDateTime(report.parentReadAt) : '-'],
                ]}
              />
            )}
          </ScrollView>
          {(parents.length > 0 || !readOnly) && (
            <View style={s.cta}>
              <BottomDim />
              {toast && (
                <View style={s.toastSlot}>
                  <View role="status" style={s.toast}>
                    <Text style={s.toastText}>{toast}</Text>
                  </View>
                </View>
              )}
              {parents.length > 1 && (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {parents.map((parent) => (
                    <Pressable
                      key={parent.participantId}
                      role="radio"
                      accessibilityState={{ selected: recipient === parent.participantId }}
                      onPress={() => setRecipient(parent.participantId)}
                      disabled={busy}
                    >
                      <Text
                        style={{
                          color: recipient === parent.participantId ? '#0070EF' : '#848A91',
                        }}
                      >
                        {parent.label === 'MOTHER'
                          ? '어머니'
                          : parent.label === 'FATHER'
                            ? '아버지'
                            : '보호자'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
              <Text role={notice ? 'status' : undefined} style={s.helpText}>
                {notice ??
                  (parents.length === 0
                    ? '공유할 학부모가 연결되어 있지 않아요.'
                    : checked
                      ? '카카오톡 공유 창에서 학부모님을 선택해 주세요.'
                      : '코멘트를 확인해야 리포트를 전송할 수 있어요')}
              </Text>
              <ActionButton
                label="카톡으로 보내기"
                loading={pending}
                disabled={
                  busy ||
                  drafting ||
                  !checked ||
                  !validComment ||
                  parents.length === 0 ||
                  (parents.length > 1 && !recipient)
                }
                onPress={() => void send()}
              />
            </View>
          )}
        </View>
        {feeSheetOpen && onSaveFee && report.fee && (
          <FeeEditSheet
            currentTotal={report.fee.total}
            onClose={() => setFeeSheetOpen(false)}
            onSave={onSaveFee}
            onSaved={() => {
              setFeeSheetOpen(false);
              setToast('교육비를 바꿨어요 · 사유와 함께 저장');
            }}
          />
        )}
      </SafeAreaView>
    </View>
  );
}
function StatCard({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <View
      style={s.statCard}
      accessible
      accessibilityLabel={[title, ...items.map((item) => item.join(' '))].join(', ')}
    >
      <Text style={s.statTitle}>{title}</Text>
      <View style={s.statDivider} />
      <View style={s.statItems}>
        {items.map(([label, value]) => (
          <View key={label} style={s.stat}>
            <Text style={s.statLabel}>{label}</Text>
            <Text style={s.statValue}>{value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function LinkButton({
  label,
  onPress,
  onPointerDown,
}: {
  label: string;
  onPress?: () => void;
  onPointerDown?: () => void;
}) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      disabled={!onPress}
      onPointerDown={onPointerDown}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [s.linkButton, pressed && s.pressed]}
    >
      <Text style={s.linkText}>{label}</Text>
    </Pressable>
  );
}

/** 회색 카드 안의 "라벨 — 값" 목록. highlight가 있으면 맨 위에 크게 보여 줍니다. */
function InfoCard({
  highlight,
  rows,
}: {
  highlight?: { label: string; value: string };
  rows: [string, ReactNode][];
}) {
  return (
    <View style={s.card}>
      <View style={s.rows}>
        {highlight && (
          <View style={s.totalBlock}>
            <View style={s.tableRow}>
              <Text style={s.totalLabel}>{highlight.label}</Text>
              <Text style={s.totalValue}>{highlight.value}</Text>
            </View>
            <View style={s.divider} />
          </View>
        )}
        {rows.map(([label, value], i) => (
          <Fragment key={label}>
            {i > 0 && <View style={s.divider} />}
            <View style={s.tableRow}>
              <Text style={s.feeRowLabel}>{label}</Text>
              <Text style={s.feeRowValue}>{value}</Text>
            </View>
          </Fragment>
        ))}
      </View>
    </View>
  );
}
