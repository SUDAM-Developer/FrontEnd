import arrowDownImage from '../../../assets/images/arrow_down.svg';
import closeImage from '../../../assets/images/ic_close_24.svg';
import { useRef, useState } from 'react';
import { Keyboard, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomDim } from '@/components/BottomDim';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import { todayInSeoul } from '@/features/schedule/dates';
import { useSubmission } from '@/features/session-record/useSubmission';
import { CalendarPicker, TimePicker } from './DateTimePicker';
import {
  candidateError,
  candidateDateError,
  candidateTimeError,
  makeupTimes,
  nextDate,
  normalizeDate,
  timeLabel,
  validTime,
} from './dateTime';
import { s } from './styles';
import type { MakeupActions, MakeupCandidate, MakeupLesson } from './types';
type Step = 'action' | 'candidates' | 'reschedule';
type Picker = { kind: 'date' | 'time'; id: string } | { kind: 'reschedule-time' };
type Props = {
  lesson: MakeupLesson;
  saveOnly?: boolean;
  /** 학부모가 다른 날짜를 요청해 다시 고르는 경우 */
  reselect?: boolean;
  blockedMessage?: string;
  errorMessage?: string;
  actions: MakeupActions;
  onClose: () => void;
  initialStep?: Step;
  initialCandidates?: MakeupCandidate[];
};
export function MakeupSheet({
  lesson,
  saveOnly = false,
  reselect = false,
  blockedMessage,
  errorMessage,
  actions,
  onClose,
  initialStep = 'action',
  initialCandidates,
}: Props) {
  const [step, setStep] = useState<Step>(initialStep);
  const [candidates, setCandidates] = useState<MakeupCandidate[]>(() =>
    initialCandidates?.slice(0, 3).length
      ? initialCandidates.slice(0, 3)
      : [{ id: 'candidate-1', date: '', time: '' }],
  );
  const [picker, setPicker] = useState<Picker | null>(null);
  const [newTime, setNewTime] = useState(lesson.time);
  const [notice, setNotice] = useState<string | null>(null);
  const [registered, setRegistered] = useState(Boolean(lesson.alreadyCancelled));
  const nextId = useRef(4);
  // 마지막으로 추가하거나 고른 후보를 파란 테두리로 표시합니다.
  const [focusedId, setFocusedId] = useState<string | null>(() => candidates[0]?.id ?? null);
  const submit = useSubmission();
  const insets = useSafeAreaInsets();
  const sheet = useBottomSheet();
  const { height: windowHeight } = useWindowDimensions();
  // 후보 입력 단계는 후보 3개가, 달력은 마지막 주까지 한 번에 보여야 해서 높이를 제한하지 않습니다.
  const limitedHeight =
    step === 'reschedule' || (picker !== null && picker.kind !== 'date') || notice !== null;
  const mainView = picker === null && notice === null;
  const bottomSpace = Math.max(insets.bottom + 24, 52);
  const today = todayInSeoul();
  const error = candidateError(candidates, today);
  const hasFieldError = candidates.some(
    (c) => candidateDateError(c.date, today) || candidateTimeError(c.time),
  );
  const mayShare = !error && lesson.parentConsented && !blockedMessage;
  function update(id: string, patch: Partial<MakeupCandidate>) {
    if (submit.pending) return;
    submit.clearError();
    setCandidates((current) => current.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }
  function close() {
    if (submit.pending) return;
    Keyboard.dismiss();
    if (picker) setPicker(null);
    else sheet.close(onClose);
  }
  function register() {
    if (blockedMessage) return;
    Keyboard.dismiss();
    if (registered) {
      setStep('candidates');
      return;
    }
    void submit.run(
      (signal) => actions.registerCancellation(lesson.id, signal),
      () => {
        setRegistered(true);
        setStep('candidates');
      },
    );
  }
  function share() {
    if (!mayShare || submit.pending) return;
    Keyboard.dismiss();
    const snapshot = candidates.map((c) => ({ ...c, date: normalizeDate(c.date)! }));
    void submit.run(
      (signal) => actions.shareCandidates(lesson.id, snapshot, signal),
      (result) =>
        setNotice(
          result === 'saved'
            ? '보강 후보를 저장했어요. 카카오 메시지는 아직 보내지 않았습니다.'
            : result === 'opened'
              ? '카카오 공유 창을 열었어요. 실제 전송 여부는 카카오톡에서 확인해 주세요.'
              : result === 'cancelled'
                ? '공유를 취소했어요. 보강 후보는 그대로 유지했어요.'
                : '카카오 공유는 아직 연결되지 않았어요. 선택한 후보를 확인했으며 실제 메시지는 보내지 않았습니다.',
        ),
    );
  }
  function reschedule() {
    if (!actions.rescheduleTime || !validTime(newTime) || newTime === lesson.time || submit.pending)
      return;
    void submit.run(
      (signal) => actions.rescheduleTime!(lesson.id, newTime, signal),
      () =>
        setNotice('시간 변경 요청을 처리했어요. 확인용 화면에서는 실제 일정이 변경되지 않습니다.'),
    );
  }
  const target = picker && 'id' in picker ? candidates.find((c) => c.id === picker.id) : undefined;
  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="휴강 보강 조율"
      dismissLabel="휴강 보강 시트 닫기"
      dismissDisabled={submit.pending}
      onDismiss={close}
      busy={submit.pending}
      style={[
        s.sheet,
        limitedHeight && { maxHeight: Math.min(466, windowHeight * 0.92) },
        { paddingBottom: mainView ? 0 : bottomSpace },
      ]}
    >
      <View style={s.handle} />
      {notice ? (
        <>
          <Text role="heading" style={s.heading}>
            처리 안내
          </Text>
          <Text role="status" style={s.notice}>
            {notice}
          </Text>
          <ActionButton
            label="확인"
            onPress={() => (saveOnly ? sheet.close(onClose) : setNotice(null))}
          />
        </>
      ) : picker ? (
        <View style={s.pickerBody}>
          {picker.kind === 'date' && target ? (
            <CalendarPicker
              value={target.date}
              fallback={lesson.date}
              min={nextDate(today)}
              onChange={(date) => {
                update(target.id, { date: date.replaceAll('-', '.') });
                setPicker(null);
              }}
              onCancel={() => setPicker(null)}
            />
          ) : (
            <TimePicker
              options={picker.kind === 'reschedule-time' ? undefined : makeupTimes}
              value={picker.kind === 'reschedule-time' ? newTime : (target?.time ?? '')}
              onChange={(time) => {
                if (picker.kind === 'reschedule-time') setNewTime(time);
                else if (target) update(target.id, { time });
                setPicker(null);
              }}
              onCancel={() => setPicker(null)}
            />
          )}
        </View>
      ) : (
        <>
          {step === 'candidates' && (
            <View style={s.fixedHeading}>
              <Text role="heading" style={s.heading}>
                {reselect ? '보강 날짜를 다시 골라 보내 주세요' : '보강 후보 날짜 고르기'}
              </Text>
              <Text style={s.description}>
                {reselect
                  ? '가능한 보강 후보 날짜를 1~3개 다시 골라주세요.'
                  : `${lesson.dateLabel} ${lesson.studentName} 학생의 수업을 휴강해요. 가능한 날짜를 1~3개 고르면 학부모님이 그중 하나를 고르고, 안 맞으면 다른 날짜를 요청해요.`}
              </Text>
            </View>
          )}
          <ScrollView
            style={s.formScroll}
            accessibilityLabel={step === 'candidates' ? '보강 후보 입력 영역' : undefined}
            contentContainerStyle={s.content}
            keyboardShouldPersistTaps="handled"
          >
            {step === 'action' ? (
              <>
                <Text role="heading" style={s.heading}>
                  {lesson.dateLabel} {lesson.studentName} 수업
                </Text>
                <Text style={[s.description, s.lastDescription]}>
                  휴강하면 보강 날짜를 학부모님께 물어볼 수 있어요.
                </Text>
              </>
            ) : step === 'candidates' ? (
              <>
                {candidates.map((candidate, index) => (
                  <View
                    key={candidate.id}
                    style={[s.candidate, index === candidates.length - 1 && s.lastCandidate]}
                  >
                    <View style={[s.candidateHeading, index === 0 && s.firstHeading]}>
                      <Text style={s.label}>
                        보강 후보 {index + 1}
                        {index === 0 && <Text style={s.required}>*</Text>}
                      </Text>
                      {index > 0 && (
                        <Pressable
                          role="button"
                          accessibilityLabel={`보강 후보 ${index + 1} 삭제`}
                          disabled={submit.pending}
                          onPress={() => {
                            submit.clearError();

                            setCandidates((current) =>
                              current.filter((c) => c.id !== candidate.id),
                            );
                          }}
                          style={s.remove}
                        >
                          <Image source={closeImage} style={s.removeIcon} />
                        </Pressable>
                      )}
                    </View>
                    <View style={s.row}>
                      <View style={s.dateColumn}>
                        <Pressable
                          role="button"
                          accessibilityLabel={`보강 후보 ${index + 1} 날짜 선택`}
                          disabled={submit.pending}
                          onPress={() => {
                            Keyboard.dismiss();
                            setFocusedId(candidate.id);
                            setPicker({ kind: 'date', id: candidate.id });
                          }}
                          style={[s.dateButton, focusedId === candidate.id && s.focusedDate]}
                        >
                          <Text style={[s.timeText, !candidate.date && s.placeholder]}>
                            {candidate.date || '날짜 선택'}
                          </Text>
                        </Pressable>
                      </View>
                      <Pressable
                        role="button"
                        accessibilityLabel={`보강 후보 ${index + 1} 시간 선택`}
                        disabled={submit.pending}
                        onPress={() => {
                          Keyboard.dismiss();
                          setFocusedId(candidate.id);
                          setPicker({ kind: 'time', id: candidate.id });
                        }}
                        style={[s.time, focusedId === candidate.id && s.focused]}
                      >
                        <Text style={s.timeValue}>{timeLabel(candidate.time)}</Text>
                        <UpDownIcon />
                      </Pressable>
                    </View>
                    {Boolean(candidateDateError(candidate.date, today)) && (
                      <Text role="alert" style={s.candidateError}>
                        {candidateDateError(candidate.date, today)}
                      </Text>
                    )}
                    {Boolean(candidateTimeError(candidate.time)) && (
                      <Text role="alert" style={s.candidateError}>
                        {candidateTimeError(candidate.time)}
                      </Text>
                    )}
                  </View>
                ))}
                {candidates.length < 3 && (
                  <Pressable
                    role="button"
                    accessibilityLabel="보강 후보 추가"
                    disabled={submit.pending}
                    hitSlop={10}
                    onPress={() => {
                      submit.clearError();
                      const id = `candidate-${nextId.current++}`;
                      setFocusedId(id);
                      setCandidates((current) =>
                        current.length < 3 ? [...current, { id, date: '', time: '' }] : current,
                      );
                    }}
                    style={s.add}
                  >
                    <Text style={s.addText}>후보 추가 ({candidates.length}/3)</Text>
                  </Pressable>
                )}
                {Boolean(error) && !hasFieldError && candidates.every((c) => c.date && c.time) && (
                  <Text role="alert" style={s.error}>
                    {error}
                  </Text>
                )}
                {!lesson.parentConsented && (
                  <Text role="alert" style={s.error}>
                    학부모 수신 동의 후 보강 후보를 공유할 수 있어요.
                  </Text>
                )}
              </>
            ) : (
              <>
                <Text role="heading" style={s.heading}>
                  수업 시간만 바꾸기
                </Text>
                <Text style={s.description}>
                  {lesson.dateLabel} {lesson.studentName} 수업 날짜는 유지하고 시간만 변경해요.
                </Text>
                <Pressable
                  role="button"
                  accessibilityLabel="변경할 수업 시간 선택"
                  disabled={submit.pending}
                  onPress={() => setPicker({ kind: 'reschedule-time' })}
                  style={s.time}
                >
                  <Text style={s.timeValue}>{timeLabel(newTime)}</Text>
                  <UpDownIcon />
                </Pressable>
              </>
            )}
          </ScrollView>
          {Boolean(submit.error || blockedMessage) && (
            <Text role="alert" style={s.error}>
              {blockedMessage ??
                errorMessage ??
                '처리하지 못했어요. 입력값은 유지했으니 다시 시도해 주세요.'}
            </Text>
          )}
          <View style={[s.cta, { paddingBottom: bottomSpace }]}>
            <BottomDim />
            {step === 'action' ? (
              <>
                <ActionButton
                  label="휴강하고 보강 날짜 받기"
                  loading={submit.pending}
                  disabled={Boolean(blockedMessage)}
                  onPress={register}
                />
                <ActionButton
                  label="시간만 바꾸기"
                  variant="secondary"
                  disabled={submit.pending || !actions.rescheduleTime}
                  onPress={() => {
                    submit.clearError();
                    setStep('reschedule');
                  }}
                />
              </>
            ) : step === 'candidates' ? (
              <>
                <ActionButton
                  label={
                    error
                      ? '날짜와 시간을 골라주세요'
                      : `후보 ${candidates.length}개 카톡으로 보내기`
                  }
                  disabledAppearance={
                    error && lesson.parentConsented && !blockedMessage ? 'brand' : 'muted'
                  }
                  disabled={!mayShare}
                  loading={submit.pending}
                  onPress={share}
                />
                <ActionButton
                  label="취소하기"
                  variant="secondary"
                  disabled={submit.pending}
                  onPress={() => sheet.close(onClose)}
                />
              </>
            ) : (
              <>
                <ActionButton
                  label="시간 변경하기"
                  disabled={!validTime(newTime) || newTime === lesson.time}
                  loading={submit.pending}
                  onPress={reschedule}
                />
                <ActionButton
                  label="취소하기"
                  variant="secondary"
                  disabled={submit.pending}
                  onPress={() => {
                    submit.clearError();
                    setStep('action');
                  }}
                />
              </>
            )}
          </View>
        </>
      )}
    </BottomSheet>
  );
}

function UpDownIcon() {
  return (
    <View style={s.upDown}>
      <Image source={arrowDownImage} style={[s.upDownArrow, s.upArrow]} />
      <Image source={arrowDownImage} style={[s.upDownArrow, s.downArrow]} />
    </View>
  );
}
