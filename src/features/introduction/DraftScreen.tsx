import { BottomDim } from '@/components/BottomDim';
import { AiDraftTag } from '@/components/AiDraftTag';
import { useSubmission } from '@/features/session-record/useSubmission';
import { apiMessage } from '@/hooks/useApiResource';
import arrowBackImage from '../../../assets/images/arrow_back.svg';
import inlineInfoImage from '../../../assets/images/inline_info.svg';
import { useEffect, useRef, useState } from 'react';
import { GeneratingOverlay, RegenerateConfirm } from './GenerationDialogs';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput as RNTextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { NotificationThumbnail } from '@/components/NotificationThumbnail';
import { primitive, semantic } from '@/styles/colors';
import { gap, lineWeight, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import {
  countDraftChars,
  draftModes,
  draftToText,
  sectionsFor,
  type DraftMode,
  type DraftSectionKey,
  type IntroductionDraft,
  type RegenerateDraft,
} from './draft';

const TOAST_MS = 3000;
const TOAST_DONE = '새 초안을 만들었어요';
// TODO: 시안에 없는 실패 문구입니다. 디자인 확인 후 교체합니다.
const TOAST_FAILED = '새 초안을 만들지 못했어요. 다시 시도해 주세요';

type Props = {
  initialDraft: IntroductionDraft;
  /** 선생님 정보 요약 (예: 이화여대 영어교육과 · 영어 · 고등학생) */
  summary: string;
  onBack: () => void;
  onEditInput?: () => void;
  onRegenerate?: RegenerateDraft;
  /** true면 다시 만들기 전에 고친 내용이 사라진다고 확인받습니다. */
  confirmRegenerate?: boolean;
  onSaveSection?: (
    key: DraftSectionKey,
    body: string,
    signal: AbortSignal,
  ) => Promise<{ body: string; isAiDraft: boolean }>;
  onModeChange?: (mode: DraftMode, signal: AbortSignal) => Promise<DraftMode>;
  sectionDefinitions?: { key: DraftSectionKey; label: string; short: boolean; aiDraft: boolean }[];
  typicalLength?: { min: number; max: number } | null;
  totalLength?: number;
  onCopy: (text: string, signal?: AbortSignal) => void | Promise<void>;
  /** 이미 복사한 적이 있으면 true입니다. */
  initialCopied?: boolean;
  /** 아래 값은 화면 비교용 미리보기에서 시작 상태를 정할 때만 사용합니다. */
  initialMode?: DraftMode;
  initialEditingKey?: DraftSectionKey;
  initialToast?: boolean;
};

export function DraftScreen({
  initialDraft,
  summary,
  onBack,
  onEditInput,
  onRegenerate,
  confirmRegenerate = false,
  onSaveSection,
  onModeChange,
  sectionDefinitions,
  typicalLength,
  totalLength,
  onCopy,
  initialCopied = false,
  initialMode = 'normal',
  initialEditingKey,
  initialToast = false,
}: Props) {
  const submission = useSubmission();
  const definitions =
    sectionDefinitions ?? sectionsFor('normal').map((s) => ({ ...s, aiDraft: true }));
  const [aiTags, setAiTags] = useState(() =>
    Object.fromEntries(definitions.map((s) => [s.key, s.aiDraft])),
  );
  const [draft, setDraft] = useState(initialDraft);
  const [mode, setMode] = useState<DraftMode>(initialMode);
  const [editingKey, setEditingKey] = useState<DraftSectionKey | null>(initialEditingKey ?? null);
  const [regenerating, setRegenerating] = useState(false);
  const [asking, setAsking] = useState(false);
  const [toast, setToast] = useState<string | null>(initialToast ? TOAST_DONE : null);
  const controller = useRef<AbortController | null>(null);
  const [copied, setCopied] = useState(initialCopied);
  // 편집을 시작할 때의 내용입니다. 실제로 고친 칸만 저장하고 'AI 초안' 표시를 지웁니다.
  const beforeEdit = useRef(initialEditingKey ? initialDraft[initialEditingKey] : '');

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => () => controller.current?.abort(), []);

  async function regenerate() {
    if (controller.current || !onRegenerate) return;
    const request = new AbortController();
    controller.current = request;
    setEditingKey(null);
    setToast(null);
    setRegenerating(true);
    try {
      const next = await onRegenerate(request.signal);
      if (request.signal.aborted) return;
      setDraft(next);
      setAiTags(Object.fromEntries(definitions.map((s) => [s.key, s.aiDraft])));
      setToast(TOAST_DONE);
    } catch (error) {
      if (!request.signal.aborted)
        setToast(error instanceof Error ? apiMessage(error) : TOAST_FAILED);
    } finally {
      if (controller.current === request) controller.current = null;
      if (!request.signal.aborted) setRegenerating(false);
    }
  }

  function cancelRegenerate() {
    controller.current?.abort();
    controller.current = null;
    setRegenerating(false);
  }

  function toggleField(key: DraftSectionKey) {
    if (submission.pending || regenerating) return;
    if (editingKey !== key) {
      if (editingKey && onSaveSection) return;
      beforeEdit.current = draft[key];
      setEditingKey(key);
      return;
    }
    const changed = draft[key] !== beforeEdit.current;
    if (!changed || !onSaveSection) {
      if (changed) setAiTags((prev) => ({ ...prev, [key]: false }));
      setEditingKey(null);
      return;
    }
    void submission.run(
      async (signal) => {
        try {
          return await onSaveSection(key, draft[key], signal);
        } catch (error) {
          if (!signal.aborted) setToast(apiMessage(error));
          throw error;
        }
      },
      (result) => {
        setDraft((prev) => ({ ...prev, [key]: result.body }));
        setAiTags((prev) => ({ ...prev, [key]: result.isAiDraft }));
        setEditingKey(null);
        setToast('수정 내용을 저장했어요');
      },
    );
  }
  function selectMode(next: DraftMode) {
    if (submission.pending || regenerating || (editingKey && onModeChange)) return;
    if (!onModeChange) {
      setMode(next);
      setEditingKey(null);
      return;
    }
    void submission.run(
      async (signal) => {
        try {
          return await onModeChange(next, signal);
        } catch (error) {
          if (!signal.aborted) setToast(apiMessage(error));
          throw error;
        }
      },
      (value) => setMode(value),
    );
  }
  const visibleDefinitions = definitions.filter((s) => mode === 'normal' || s.short);
  // 서버의 totalLength는 8칸 전체 기준이라, 짧게 볼 때는 보이는 칸만 직접 셉니다.
  const shownLength =
    mode === 'short'
      ? countDraftChars(draft, visibleDefinitions)
      : (totalLength ?? countDraftChars(draft));
  function copy() {
    if (submission.pending || regenerating || (editingKey && onSaveSection)) return;
    const text = sectionDefinitions
      ? visibleDefinitions.map((s) => `[${s.label}]\n${draft[s.key]}`).join('\n\n')
      : draftToText(draft, mode);
    void submission.run(
      async (signal) => {
        try {
          await onCopy(text, signal);
        } catch (error) {
          if (!signal.aborted) setToast(apiMessage(error));
          throw error;
        }
      },
      () => {
        setCopied(true);
        setToast('복사했어요 · 올릴 곳에 붙여 넣으세요');
      },
    );
  }
  return (
    <SafeAreaView edges={['top', 'bottom']} style={s.safe}>
      <View style={s.phone}>
        <View style={s.navBar}>
          <Pressable
            role="button"
            accessibilityLabel="뒤로 가기"
            disabled={submission.pending || regenerating}
            onPress={onBack}
            hitSlop={8}
          >
            <Image source={arrowBackImage} style={s.icon} />
          </Pressable>
          <Text role="heading" style={s.navTitle}>
            소개서 초안
          </Text>
          <View style={s.icon} />
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={s.scroll}
        >
          <View style={s.heroWrap}>
            <View style={s.hero}>
              <View style={s.heroText}>
                <Text style={s.heroTitle}>작성해 둔 소개서를 다시 확인해요</Text>
                <Text style={s.heroSummary}>{summary}</Text>
              </View>
              <NotificationThumbnail type="homework" size={78} />
            </View>
          </View>

          <View style={s.divider} />

          <View style={s.controls}>
            <View style={s.inlineMessage}>
              <Image source={inlineInfoImage} style={s.inlineIcon} />
              <Text style={s.inlineMessageText}>
                지금 {shownLength}자
                {typicalLength === undefined
                  ? ' · 인기 선생님 소개서는 보통 900~2,300자예요'
                  : typicalLength
                    ? ` · 보통 ${typicalLength.min.toLocaleString('ko-KR')}~${typicalLength.max.toLocaleString('ko-KR')}자예요`
                    : ''}
              </Text>
            </View>
            <View role="tablist" style={s.segmented}>
              {draftModes.map((item) => {
                const selected = item.mode === mode;
                return (
                  <Pressable
                    key={item.mode}
                    role="tab"
                    aria-selected={selected}
                    disabled={
                      submission.pending || regenerating || Boolean(editingKey && onModeChange)
                    }
                    onPress={() => selectMode(item.mode)}
                    style={[s.segment, selected && s.segmentSelected]}
                  >
                    <Text style={[s.segmentText, selected && s.segmentTextSelected]}>
                      {sectionDefinitions
                        ? item.mode === 'short'
                          ? `짧게 · 핵심 ${definitions.filter((s) => s.short).length}칸`
                          : `보통 · ${definitions.length}칸 모두`
                        : item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={s.contents}>
            {visibleDefinitions.map(({ key, label }) => (
              <DraftField
                key={key}
                fieldKey={key}
                label={label}
                value={draft[key]}
                editing={editingKey === key}
                aiDraft={aiTags[key]}
                disabled={
                  submission.pending ||
                  regenerating ||
                  Boolean(onSaveSection && editingKey && editingKey !== key)
                }
                onToggle={() => toggleField(key)}
                onChange={(value) => setDraft((prev) => ({ ...prev, [key]: value }))}
              />
            ))}
            <Text style={s.footnote}>
              학부모님 문의가 오면 상담에서 들은 내용을 &apos;학생 정보 넣기&apos;에 적어 주세요.
              커리큘럼 초안으로 이어져요.
            </Text>
          </View>
        </ScrollView>

        <View style={s.cta}>
          <BottomDim />
          {toast ? (
            <View pointerEvents="none" style={s.toastSlot}>
              <View role="alert" accessibilityLiveRegion="assertive" style={s.toast}>
                <Text style={s.toastText}>{toast}</Text>
              </View>
            </View>
          ) : null}
          {onEditInput && (
            <ActionButton
              label="입력 정보 수정"
              variant="text"
              disabled={submission.pending || regenerating || Boolean(editingKey)}
              onPress={onEditInput}
            />
          )}
          <View style={s.actions}>
            {onRegenerate && (
              <View style={s.action}>
                <ActionButton
                  variant="secondary"
                  fullWidth
                  label="다시 만들기"
                  loading={regenerating}
                  disabled={submission.pending || Boolean(editingKey && onSaveSection)}
                  onPress={() => (confirmRegenerate ? setAsking(true) : void regenerate())}
                />
              </View>
            )}
            <View style={s.action}>
              <ActionButton
                fullWidth
                label={copied ? '다시 복사하기' : '복사하기'}
                loading={submission.pending}
                disabled={regenerating || Boolean(editingKey && onSaveSection)}
                onPress={copy}
              />
            </View>
          </View>
        </View>
      </View>
      <GeneratingOverlay visible={regenerating} onCancel={cancelRegenerate} />
      <RegenerateConfirm
        visible={asking}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          void regenerate();
        }}
      />
    </SafeAreaView>
  );
}

function DraftField({
  fieldKey,
  label,
  value,
  editing,
  aiDraft = true,
  disabled = false,
  onToggle,
  onChange,
}: {
  fieldKey: DraftSectionKey;
  label: string;
  value: string;
  editing: boolean;
  aiDraft?: boolean;
  disabled?: boolean;
  onToggle: () => void;
  onChange: (value: string) => void;
}) {
  return (
    <View>
      <View style={s.fieldHeader}>
        <View style={s.fieldTitle}>
          <Text style={s.fieldLabel}>{label}</Text>
          {aiDraft && <AiDraftTag />}
        </View>
        <Pressable
          role="button"
          accessibilityLabel={`${label} ${editing ? '수정 완료' : '직접 수정'}`}
          disabled={disabled}
          onPress={onToggle}
          hitSlop={{ top: 10, bottom: 10 }}
          style={s.linkButton}
        >
          <Text style={s.linkButtonText}>{editing ? '완료' : '직접 수정'}</Text>
        </Pressable>
      </View>
      <View style={[s.box, editing && s.boxEditing]}>
        {editing ? (
          // 입력칸은 스스로 늘어나지 않아서, 같은 글을 뒤에 깔아 높이를 맞춥니다.
          <View>
            <Text
              nativeID={`introduction-draft-text-${fieldKey}`}
              aria-hidden
              style={[s.boxText, s.boxSizer]}
            >
              {`${value} `}
            </Text>
            <RNTextInput
              nativeID="introduction-draft-editor"
              multiline
              editable={!disabled}
              maxLength={1000}
              autoFocus
              scrollEnabled={false}
              value={value}
              onChangeText={onChange}
              accessibilityLabel={label}
              style={[s.boxText, s.boxInput]}
            />
          </View>
        ) : (
          <Text nativeID={`introduction-draft-text-${fieldKey}`} style={s.boxText}>
            {value}
          </Text>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: semantic.surface.input },
  phone: { flex: 1, width: '100%', maxWidth: 440 },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: padding[24],
    paddingVertical: padding[12],
  },
  icon: { width: 24, height: 24 },
  navTitle: {
    ...typography.body[1].bold,
    textAlign: 'center',
    color: semantic.text.default.strong,
  },
  scroll: { paddingBottom: padding[12] },
  heroWrap: { paddingHorizontal: padding[24], paddingVertical: padding[12] },
  hero: {
    height: 104,
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap[8],
    paddingHorizontal: padding[12],
    paddingVertical: padding[16],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.default,
  },
  heroText: { flex: 1, gap: gap[4], justifyContent: 'center' },
  heroTitle: { ...typography.body[2].semiBold, color: semantic.text.default.neutral },
  heroSummary: { ...typography.body[5].medium, color: semantic.text.default.normal },
  divider: { height: 12, backgroundColor: semantic.surface.default },
  controls: {
    gap: gap[12],
    paddingHorizontal: padding[24],
    paddingVertical: padding[12],
  },
  inlineMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap[4],
    paddingHorizontal: padding[12],
    paddingVertical: padding[8],
    borderRadius: radius.small,
    backgroundColor: semantic.surface.default,
  },
  inlineIcon: { width: 16, height: 16 },
  inlineMessageText: {
    flexShrink: 1,
    ...typography.caption[1].medium,
    color: semantic.text.brand.assistive,
  },
  segmented: {
    flexDirection: 'row',
    gap: gap[4],
    padding: padding[4],
    borderRadius: radius.small,
    backgroundColor: semantic.surface.disabled,
  },
  segment: {
    flex: 1,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.small,
  },
  segmentSelected: { backgroundColor: semantic.surface.subtle },
  segmentText: { ...typography.body[3].medium, color: semantic.text.default.weak },
  segmentTextSelected: { ...typography.body[3].semiBold, color: semantic.text.default.normal },
  contents: {
    gap: gap[20],
    paddingHorizontal: padding[24],
    paddingVertical: padding[12],
  },
  fieldHeader: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: padding[8],
  },
  fieldTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: gap[12],
    paddingHorizontal: padding[8],
  },
  fieldLabel: { ...typography.body[4].semiBold, color: semantic.text.default.neutral },
  linkButton: {
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: padding[12],
  },
  linkButtonText: { ...typography.body[4].semiBold, color: semantic.action.default },
  box: {
    padding: padding[16],
    borderRadius: radius.small,
    borderWidth: lineWeight.regular,
    borderColor: semantic.border.default,
    backgroundColor: semantic.surface.subtle,
  },
  boxEditing: { borderColor: semantic.border.focused },
  boxText: {
    padding: 0,
    ...typography.body[5].medium,
    color: semantic.text.default.normal,
    // 웹 기본 포커스 테두리를 숨기고 상자 테두리로 포커스를 표시합니다.
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
  boxSizer: { opacity: 0 },
  boxInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    textAlignVertical: 'top',
  },
  footnote: {
    paddingHorizontal: padding[4],
    ...typography.caption[1].medium,
    color: semantic.text.default.weak,
  },
  cta: {
    gap: gap[8],
    paddingHorizontal: padding[24],
    paddingVertical: padding[20],
    backgroundColor: semantic.surface.input,
  },
  toastSlot: { height: 32, alignItems: 'center', justifyContent: 'center' },
  toast: {
    padding: padding[8],
    borderRadius: radius.full,
    backgroundColor: semantic.surface.default,
    boxShadow: `1px 1px 6.8px ${primitive.blue[100]}`,
  },
  toastText: {
    ...typography.caption[1].medium,
    color: semantic.text.brand.assistive,
    textAlign: 'center',
  },
  actions: {
    width: '100%',
    gap: gap[8],
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  action: { flex: 1 },
});
