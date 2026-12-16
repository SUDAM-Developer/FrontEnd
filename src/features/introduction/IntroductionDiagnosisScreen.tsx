import { useRef } from 'react';
import type { ComponentRef } from 'react';
import { Image } from 'expo-image';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { AppGraphic } from '@/components/AppGraphic';
import { LockedContent } from '@/components/LockedContent';
import lock from '../../../assets/images/icons/lock.svg';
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
  description?: string;
  notice?: string;
  onEditInput?: () => void;
  onRegenerate?: () => void;
  regenerating?: boolean;
};
export function IntroductionDiagnosisScreen({
  resource,
  paymentStatus = 'unpaid',
  onBack,
  onRetry,
  onPurchase,
  onPaymentStatus,
  onLater,
  description,
  notice,
  onEditInput,
  onRegenerate,
  regenerating = false,
}: Props) {
  const insets = useSafeAreaInsets();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const positions = useRef<Partial<Record<DiagnosisSectionId, number>>>({});
  const data = resource.status === 'ready' ? resource.data : null;
  const publicSections = data?.sections.filter((section) => section.previewText) ?? [];
  const ordered = data
    ? [...publicSections, ...data.sections.filter((section) => !section.previewText)]
    : [];
  const pending = paymentStatus === 'pending';
  return (
    <SafeAreaView edges={['top']} style={s.safe}>
      <View style={s.header}>
        <Pressable role="button" accessibilityLabel="뒤로 가기" onPress={onBack} style={s.back}>
          <Text accessible={false} style={s.backText}>
            ←
          </Text>
        </Pressable>
        <Text role="heading" style={s.headerTitle}>
          소개서 진단
        </Text>
        <View style={s.headerSpacer} />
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
            <Text role="heading" style={s.heading}>
              {data.comparisonLabel}
            </Text>
            <Text style={s.description}>
              {description ?? (
                <>
                  소개서에 들어가는 {data.sections.length}칸 중 {data.inputCount}칸은 입력하신
                  내용을 AI가 수천 버전으로 채웠고, 나머지{' '}
                  {Math.max(0, data.sections.length - data.inputCount)}칸은 수담이 사례를 바탕으로
                  채워드려요.
                </>
              )}
            </Text>
            {notice && (
              <Text role="status" style={s.description}>
                {notice}
              </Text>
            )}
            {onRegenerate && (
              <ActionButton
                label="진단 다시 만들기"
                variant="secondary"
                loading={regenerating}
                onPress={onRegenerate}
              />
            )}
            {onEditInput && (
              <ActionButton label="입력 정보 수정" variant="secondary" onPress={onEditInput} />
            )}
            <View style={s.table}>
              {data.sections.map((section, index) => {
                const written = section.status === 'written';
                const optional = section.status === 'optional';
                return (
                  <View key={section.id} style={[s.row, index > 0 && s.rowBorder]}>
                    <View style={s.rowCopy}>
                      <Text style={[s.rowTitle, written && s.muted]}>{section.title}</Text>
                      <Text style={s.usage}>{section.usageLabel}</Text>
                    </View>
                    <View style={s.rowBadges}>
                      <View
                        style={[s.badge, written && s.badgeWritten, optional && s.badgeOptional]}
                      >
                        <Text
                          style={[
                            s.badgeText,
                            written && s.badgeWrittenText,
                            optional && s.badgeOptionalText,
                          ]}
                        >
                          {written ? '작성됨' : optional ? '쓰면 더 좋아요' : '수담이 채워요'}
                        </Text>
                      </View>
                      {section.previewText ? (
                        <Pressable
                          role="button"
                          accessibilityLabel={`${section.title} 미리 보기`}
                          style={s.previewLink}
                          onPress={() =>
                            scroll.current?.scrollTo({
                              y: positions.current[section.id] ?? 0,
                              animated: true,
                            })
                          }
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                            <Image
                              source={lock}
                              tintColor="#05BEA7"
                              style={{ width: 10, height: 12 }}
                              accessible={false}
                            />
                            <Text style={s.previewLinkText}>미리 보기</Text>
                          </View>
                        </Pressable>
                      ) : (
                        <Image source={lock} style={s.lock} accessible={false} />
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
          <View style={s.divider} />
          <View style={s.previewHeader}>
            <Text role="heading" style={s.sectionTitle}>
              소개서 미리보기
            </Text>
            <View style={s.estimate}>
              <Text accessible={false} style={s.sparkle}>
                ☼
              </Text>
              <View>
                <Text style={s.estimateTitle}>
                  약 {data.estimatedCharacters.toLocaleString('ko-KR')}자
                </Text>
                <Text style={s.estimateBody}>
                  {data.sections.length}칸 중 {publicSections.length}칸이 공개됐어요
                </Text>
              </View>
            </View>
          </View>
          {ordered.map((section) => (
            <View
              key={section.id}
              onLayout={(event) => {
                positions.current[section.id] = event.nativeEvent.layout.y;
              }}
              style={s.section}
            >
              <View style={s.sectionHeader}>
                <Text role="heading" style={s.sectionTitle}>
                  {section.title}
                </Text>
                {section.previewText && section.isAiDraft !== false && (
                  <View style={s.draft}>
                    <Text style={s.draftText}>✦ AI 초안</Text>
                  </View>
                )}
              </View>
              {section.previewText ? (
                <>
                  {section.previewNote && <Text style={s.previewNote}>{section.previewNote}</Text>}
                  <Text selectable style={s.paragraph}>
                    {section.previewText}
                  </Text>
                </>
              ) : (
                <View style={s.locked}>
                  <LockedContent>
                    <View accessible={false}>
                      {[100, 92, 96, 78].map((width, index) => (
                        <View key={index} style={[s.placeholderLine, { width: `${width}%` }]} />
                      ))}
                    </View>
                  </LockedContent>
                </View>
              )}
            </View>
          ))}
        </ScrollView>
      ) : null}
      <View style={[s.footer, { paddingBottom: Math.max(16, insets.bottom) }]}>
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
              variant="text"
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
