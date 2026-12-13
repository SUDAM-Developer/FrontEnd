import arrowBackImage from '../../../assets/images/arrow_back.svg';
import aiStarImage from '../../../assets/images/ai_star.svg';
import inlineInfoImage from '../../../assets/images/inline_info.svg';
import { useEffect, useRef, useState } from 'react';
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
  onRegenerate: RegenerateDraft;
  onCopy: (text: string) => void;
  /** 아래 값은 화면 비교용 미리보기에서 시작 상태를 정할 때만 사용합니다. */
  initialMode?: DraftMode;
  initialEditingKey?: DraftSectionKey;
  initialToast?: boolean;
};

export function DraftScreen({
  initialDraft,
  summary,
  onBack,
  onRegenerate,
  onCopy,
  initialMode = 'normal',
  initialEditingKey,
  initialToast = false,
}: Props) {
  const [draft, setDraft] = useState(initialDraft);
  const [mode, setMode] = useState<DraftMode>(initialMode);
  const [editingKey, setEditingKey] = useState<DraftSectionKey | null>(initialEditingKey ?? null);
  const [regenerating, setRegenerating] = useState(false);
  const [regenerated, setRegenerated] = useState(initialToast);
  const [toast, setToast] = useState<string | null>(initialToast ? TOAST_DONE : null);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => () => controller.current?.abort(), []);

  async function regenerate() {
    if (regenerating) return;
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setEditingKey(null);
    setToast(null);
    setRegenerating(true);
    try {
      const next = await onRegenerate(request.signal);
      if (request.signal.aborted) return;
      setDraft(next);
      setRegenerated(true);
      setToast(TOAST_DONE);
    } catch {
      if (!request.signal.aborted) setToast(TOAST_FAILED);
    } finally {
      if (!request.signal.aborted) setRegenerating(false);
    }
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={s.safe}>
      <View style={s.phone}>
        <View style={s.navBar}>
          <Pressable role="button" accessibilityLabel="뒤로 가기" onPress={onBack} hitSlop={8}>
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
                <Text style={s.heroTitle}>
                  {regenerated ? '소개서를 작성할까요?' : '작성해 둔 소개서를 다시 확인해요'}
                </Text>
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
                지금 {countDraftChars(draft)}자 · 인기 선생님 소개서는 보통 900~2,300자예요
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
                    onPress={() => {
                      setMode(item.mode);
                      setEditingKey(null);
                    }}
                    style={[s.segment, selected && s.segmentSelected]}
                  >
                    <Text style={[s.segmentText, selected && s.segmentTextSelected]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={s.contents}>
            {sectionsFor(mode).map(({ key, label }) => (
              <DraftField
                key={key}
                label={label}
                value={draft[key]}
                editing={editingKey === key}
                onToggle={() => setEditingKey(editingKey === key ? null : key)}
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
          {toast ? (
            <View pointerEvents="none" style={s.toastSlot}>
              <View role="alert" accessibilityLiveRegion="assertive" style={s.toast}>
                <Text style={s.toastText}>{toast}</Text>
              </View>
            </View>
          ) : null}
          <View style={s.actions}>
            <View style={s.action}>
              <ActionButton
                variant="secondary"
                fullWidth
                label="다시 만들기"
                loading={regenerating}
                onPress={regenerate}
              />
            </View>
            <View style={s.action}>
              <ActionButton
                fullWidth
                label="복사하기"
                disabled={regenerating}
                onPress={() => onCopy(draftToText(draft, mode))}
              />
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

function DraftField({
  label,
  value,
  editing,
  onToggle,
  onChange,
}: {
  label: string;
  value: string;
  editing: boolean;
  onToggle: () => void;
  onChange: (value: string) => void;
}) {
  return (
    <View>
      <View style={s.fieldHeader}>
        <View style={s.fieldTitle}>
          <Text style={s.fieldLabel}>{label}</Text>
          <View style={s.aiTag}>
            <Image source={aiStarImage} style={s.aiStar} />
            <Text style={s.aiTagText}>AI 초안</Text>
          </View>
        </View>
        <Pressable
          role="button"
          accessibilityLabel={`${label} ${editing ? '수정 완료' : '직접 수정'}`}
          onPress={onToggle}
          hitSlop={{ top: 10, bottom: 10 }}
          style={s.linkButton}
        >
          <Text style={s.linkButtonText}>{editing ? '완료' : '직접 수정'}</Text>
        </Pressable>
      </View>
      <View style={[s.box, editing && s.boxEditing]}>
        {editing ? (
          <RNTextInput
            multiline
            autoFocus
            scrollEnabled={false}
            value={value}
            onChangeText={onChange}
            accessibilityLabel={label}
            style={s.boxText}
          />
        ) : (
          <Text style={s.boxText}>{value}</Text>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, alignItems: 'center', backgroundColor: semantic.surface.input },
  phone: { flex: 1, width: '100%', maxWidth: 390 },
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
  divider: { height: 16, backgroundColor: semantic.surface.default },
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
  aiTag: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: gap[2],
    paddingHorizontal: padding[8],
    paddingVertical: padding[4],
    borderRadius: radius.large,
    // 그라데이션을 지원하지 않는 환경에서는 시작 색으로 보입니다.
    backgroundColor: '#7072FF',
    experimental_backgroundImage: 'linear-gradient(to bottom, #7072FF, #8CA6FF)',
  },
  aiStar: { width: 10.36, height: 10.36, margin: 0.82 },
  aiTagText: { ...typography.caption[1].medium, color: semantic.text.default.inverse },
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
    width: 334,
    alignSelf: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  action: { width: 164 },
});
