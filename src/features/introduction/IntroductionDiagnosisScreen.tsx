import { Fragment, useRef } from 'react';
import type { ComponentRef } from 'react';
import { Image } from 'expo-image';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { AppGraphic } from '@/components/AppGraphic';
import arrowBackImage from '../../../assets/images/arrow_back.svg';
import aiStarImage from '../../../assets/images/ai-star.svg';
import inlineInfoImage from '../../../assets/images/inline_info.svg';
import lockImage from '../../../assets/images/lock_20.svg';
import unlockImage from '../../../assets/images/unlock.svg';
import type { DiagnosisResource, DiagnosisSectionId, IntroductionPaymentStatus } from './types';
import { DiagnosisLoading } from './DiagnosisLoading';
import { s } from './styles';
type Props = {
  resource: DiagnosisResource;
  paymentStatus?: IntroductionPaymentStatus;
  onBack: () => void;
  onRetry: () => void;
  onPurchase: () => void;
  onPaymentStatus: () => void;
  onLater: () => void;
  notice?: string;
  onEditInput?: () => void;
  /** 생성에 실패했을 때만 넘깁니다. */
  onGenerate?: () => void;
};
export function IntroductionDiagnosisScreen({
  resource,
  paymentStatus = 'unpaid',
  onBack,
  onRetry,
  onPurchase,
  onPaymentStatus,
  onLater,
  notice,
  onEditInput,
  onGenerate,
}: Props) {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef<Partial<Record<DiagnosisSectionId, number>>>({});
  const sectionsTop = useRef(0);
  const data = resource.status === 'ready' ? resource.data : null;
  const publicSections = data?.sections.filter((section) => section.previewText) ?? [];
  const ordered = data
    ? [...publicSections, ...data.sections.filter((section) => !section.previewText)]
    : [];
  const pending = paymentStatus === 'pending';
  return (
    <SafeAreaView edges={['top']} style={s.safe}>
      <View style={s.header}>
        <Pressable role="button" accessibilityLabel="뒤로 가기" onPress={onBack} hitSlop={8}>
          <Image source={arrowBackImage} style={s.icon} />
        </Pressable>
        <Text role="heading" style={s.headerTitle}>
          소개서 진단
        </Text>
        <View style={s.icon} />
      </View>
      {resource.status === 'loading' ? (
        <DiagnosisLoading />
      ) : resource.status === 'error' ? (
        <View style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={s.error}>
            <AppGraphic name="nothingFound" size={100} />
            <Text role="heading" style={s.errorTitle}>
              소개서를 만들지 못했어요
            </Text>
            <Text role="alert" style={s.errorMessage}>
              {resource.message ?? '다시 시도해 주세요'}
            </Text>
          </ScrollView>
        </View>
      ) : data ? (
        <ScrollView ref={scroll} style={s.scroll} contentContainerStyle={s.content}>
          <View style={s.intro}>
            <View style={s.profile}>
              <Text style={s.profileText}>{data.profileLabel}</Text>
            </View>
            <View style={s.introCopy}>
              <Text role="heading" style={s.heading}>
                {data.comparisonLabel}
              </Text>
              <Text style={s.description}>
                소개서에 들어가는 {data.sections.length}칸 중 {data.inputCount}칸은 입력하신 내용을
                AI가 수정 버전으로 채웠고, 나머지{' '}
                {Math.max(0, data.sections.length - data.inputCount)}칸은 수담이 사례를 바탕으로
                채워드려요.
              </Text>
              {notice && (
                <Text role="status" style={s.description}>
                  {notice}
                </Text>
              )}
              {onGenerate && <ActionButton label="다시 시도" onPress={onGenerate} />}
            </View>
          </View>
          <View style={s.table}>
            {data.sections.map((section, index) => {
              const written = section.status === 'written';
              const optional = section.status === 'optional';
              return (
                <Fragment key={section.id}>
                  {index > 0 && <View style={s.line} />}
                  <View style={s.row}>
                    <View style={s.rowCopy}>
                      <Text style={[s.rowTitle, written && s.weak]}>{section.title}</Text>
                      {section.usageLabel ? (
                        <Text style={s.usage}>{section.usageLabel}</Text>
                      ) : null}
                    </View>
                    <View style={s.rowBadges}>
                      <View
                        style={[s.badge, written && s.badgeWritten, optional && s.badgeOptional]}
                      >
                        <Text
                          style={[s.badgeText, written && s.badgeWrittenText, optional && s.weak]}
                        >
                          {written ? '작성됨' : optional ? '쓰면 더 좋아요' : '수담이 채워요'}
                        </Text>
                      </View>
                      {section.previewText ? (
                        <Pressable
                          role="button"
                          accessibilityLabel={`${section.title} 미리 보기`}
                          style={s.previewLink}
                          hitSlop={8}
                          onPress={() =>
                            scroll.current?.scrollTo({
                              y: sectionsTop.current + (positions.current[section.id] ?? 0),
                              animated: true,
                            })
                          }
                        >
                          <Image source={unlockImage} style={s.unlock} accessible={false} />
                          <Text style={s.previewLinkText}>미리 보기</Text>
                        </Pressable>
                      ) : (
                        <View style={s.lockBox}>
                          <Image source={lockImage} style={s.lock} accessible={false} />
                        </View>
                      )}
                    </View>
                  </View>
                </Fragment>
              );
            })}
          </View>
          {onEditInput && (
            <View style={s.editInput}>
              <ActionButton label="입력 정보 수정" variant="text" onPress={onEditInput} />
            </View>
          )}
          <View style={s.divider} />
          <View style={s.previewHeader}>
            <Text role="heading" style={s.previewTitle}>
              소개서 미리보기
            </Text>
            <View style={s.estimate}>
              <Image source={inlineInfoImage} style={s.estimateIcon} accessible={false} />
              <View style={s.estimateCopy}>
                <Text style={s.estimateTitle}>
                  약 {data.estimatedCharacters.toLocaleString('ko-KR')}자
                </Text>
                <Text style={s.estimateBody}>
                  <Text style={s.estimateStrong}>
                    {data.sections.length}칸 중 {publicSections.length}칸
                  </Text>
                  이 공개됐어요
                </Text>
              </View>
            </View>
          </View>
          <View
            style={s.sections}
            onLayout={(event) => {
              sectionsTop.current = event.nativeEvent.layout.y;
            }}
          >
            {ordered.map((section) => (
              <View
                key={section.id}
                onLayout={(event) => {
                  positions.current[section.id] = event.nativeEvent.layout.y;
                }}
              >
                <View style={s.sectionHead}>
                  <View style={s.sectionHeader}>
                    <Text role="heading" style={s.sectionTitle}>
                      {section.title}
                    </Text>
                    {!!section.previewText && section.isAiDraft !== false && (
                      <View style={s.draft}>
                        <Image source={aiStarImage} style={s.draftStar} accessible={false} />
                        <Text style={s.draftText}>AI 초안</Text>
                      </View>
                    )}
                  </View>
                  {section.previewText && section.previewNote ? (
                    <Text style={s.previewNote}>
                      <HighlightedText
                        text={section.previewNote}
                        highlight={section.previewHighlight}
                      />
                    </Text>
                  ) : null}
                </View>
                {section.previewText ? (
                  <Text selectable style={s.paragraph}>
                    {section.previewText}
                  </Text>
                ) : (
                  <LockedPreview />
                )}
              </View>
            ))}
          </View>
        </ScrollView>
      ) : null}
      <View style={[s.footer, { paddingBottom: Math.max(20, insets.bottom) }]}>
        {resource.status === 'error' ? (
          <ActionButton label="다시 시도하기" fullWidth onPress={onRetry} />
        ) : (
          <>
            {data && <Text style={s.benefit}>{data.benefit}</Text>}
            <ActionButton
              fullWidth
              disabled={resource.status !== 'ready'}
              label={
                pending
                  ? '입금 확인 중 · 상태보기'
                  : `소개서 전문 받기${data ? ` · ${data.price.toLocaleString('ko-KR')}원` : ''}`
              }
              onPress={pending ? onPaymentStatus : onPurchase}
            />
            <ActionButton
              label="나중에 할게요"
              variant="secondary"
              fullWidth
              disabled={resource.status !== 'ready'}
              onPress={onLater}
            />
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

function HighlightedText({ text, highlight }: { text: string; highlight?: string }) {
  const start = highlight ? text.indexOf(highlight) : -1;
  if (!highlight || start < 0) return text;
  return (
    <>
      {text.slice(0, start)}
      <Text style={s.previewNoteStrong}>{highlight}</Text>
      {text.slice(start + highlight.length)}
    </>
  );
}

/** 잠긴 칸은 고정된 채움 글을 흐리게 보여 줍니다. 실제 전문은 승인 전에 받지 않습니다. */
function LockedPreview() {
  return (
    <View style={s.locked}>
      <View
        accessibilityElementsHidden
        aria-hidden
        importantForAccessibility="no-hide-descendants"
        style={s.lockedBox}
      >
        <Text
          numberOfLines={5}
          style={[s.lockedText, Platform.OS === 'web' ? s.blurWeb : s.blurNative]}
        >
          {LOCKED_FILLER}
        </Text>
      </View>
      <View style={s.lockedFade} />
      <View style={s.lockedCover}>
        <Text style={s.lockedLabel}>결제하면 열려요</Text>
      </View>
    </View>
  );
}

const LOCKED_FILLER =
  '결제하면 이 칸에 들어갈 소개 글을 확인할 수 있어요. 수업을 어떻게 시작하고 이어 가는지, 어떤 점을 꼼꼼히 챙기는지 차근차근 적어 드려요. 학생과 학부모님이 읽기 편한 문장으로 정리해 드리며, 입력하신 내용은 자연스럽게 다듬어 담아요. 필요한 부분은 직접 고칠 수도 있어요.';
