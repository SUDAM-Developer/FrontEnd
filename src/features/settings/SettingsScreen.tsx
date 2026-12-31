import { useRef, useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Toast } from '@/components/Toast';
import { InstallSheet } from '@/features/home/InstallSheet';
import { NotificationOffSheet } from '@/features/home/NotificationOffSheet';
import { TermsDocumentSheet } from '@/features/terms/TermsDocumentSheet';
import { termsDocuments } from '@/features/terms/documents';
import { documentTitle } from '@/features/terms/terms';
import type { DocumentId } from '@/features/terms/terms';
import { apiMessage } from '@/hooks/useApiResource';
import type { Resource } from '@/hooks/useApiResource';
import { primitive, semantic } from '@/styles/colors';
import { gap, grid, lineWeight, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import arrowBackImage from '../../../assets/images/arrow_back.svg';
import { SettingsDialog } from './SettingsDialog';
import type { AppGraphicName } from '@/components/AppGraphic';
import { SettingsRow, SettingsSection } from './SettingsRow';
import type { WithdrawalCheck, SettingsView } from './types';
import { WithdrawalSheet } from './WithdrawalSheet';

const introductionTag = {
  none: 'neutral',
  diagnosed: 'neutral',
  pending: 'warning',
  open: 'success',
  unknown: undefined,
} as const;
const introductionAction = {
  none: '만들기',
  diagnosed: '다시 보기',
  pending: '다시 보기',
  open: '다시 보기',
  unknown: '보기',
};
const introductionLabel = {
  none: '없음',
  diagnosed: '진단 결과',
  pending: '승인 대기',
  open: '열림',
  unknown: '-',
};

type SettingsScreenProps = {
  data: SettingsView;
  withdrawalCheck: Resource<WithdrawalCheck>;
  onBack: () => void;
  onEditProfile: () => void;
  onLogout: () => Promise<void>;
  onDelete: () => Promise<void>;
  onOpenSentRecords: () => void;
  onOpenPaymentHistory?: () => void;
  onOpenIntroduction?: () => void;
  /** 화면 이동 없이 이용권을 1개월 연장합니다. 실패하면 안내할 오류를 던집니다. */
  onExtendCurriculum: () => Promise<void>;
  /** 캘린더 구독 주소를 재발급합니다. 실패하면 reject 해 확인 창에 오류를 표시합니다. */
  onReissueCalendar: () => Promise<void>;
  /** 알림 등록이 연결되기 전에는 전달하지 않습니다. 없으면 시트가 준비 중 안내를 표시합니다. */
  onAllowNotification?: () => void;
  /** 알림 해제가 연결되기 전에는 전달하지 않습니다. */
  onTurnOffNotification?: () => void;
  toast?: string | null;
  onToastHide?: () => void;
};

const noop = () => {};

// 좁은 화면에서 "1"과 "회" 사이가 끊기지 않도록 붙여 둡니다.
const extendLabel = '1개월 연장 (1\u2060회)';

type Dialog = {
  title: string;
  body: string;
  graphic?: AppGraphicName;
  onConfirm?: () => Promise<void>;
};

export function SettingsScreen({
  data,
  withdrawalCheck,
  onBack,
  onEditProfile,
  onLogout,
  onDelete,
  onOpenSentRecords,
  onOpenPaymentHistory,
  onOpenIntroduction,
  onExtendCurriculum,
  onReissueCalendar,
  onAllowNotification,
  onTurnOffNotification,
  toast,
  onToastHide = noop,
}: SettingsScreenProps) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [notificationSheet, setNotificationSheet] = useState<'on' | 'off' | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);
  const [legalDocument, setLegalDocument] = useState<DocumentId | null>(null);
  const closeNotificationSheet = () => setNotificationSheet(null);
  const extending = useRef(false);
  async function extend() {
    if (extending.current) return;
    if (!data.canExtendCurriculum) {
      setDialog({
        title: '연장할 수 있는 이용권이 없어요',
        body: '사용하지 않은 이용권만 한 번 연장할 수 있어요.',
        graphic: 'nothingFound',
      });
      return;
    }
    extending.current = true;
    try {
      await onExtendCurriculum();
    } catch (error) {
      setDialog({ title: '1개월 연장', body: apiMessage(error) });
    } finally {
      extending.current = false;
    }
  }

  return (
    <SafeAreaView style={s.page}>
      <View style={s.phone}>
        <View style={s.header}>
          <Pressable
            role="button"
            accessibilityLabel="뒤로 가기"
            hitSlop={10}
            onPress={onBack}
            style={s.headerSide}
          >
            <Image source={arrowBackImage} style={s.headerSide} accessible={false} />
          </Pressable>
          <Text role="heading" style={s.headerTitle}>
            설정
          </Text>
          <View style={s.headerSide} />
        </View>
        <ScrollView style={s.scroll} contentContainerStyle={s.content}>
          <View style={s.profile}>
            <View style={s.profileText}>
              <Text style={s.profileName}>{data.name} 선생님</Text>
              <Text style={s.profileSubjects}>{data.subjects.join(' · ') || '과목 미설정'}</Text>
            </View>
            <Pressable
              role="button"
              accessibilityLabel="이름과 과목 수정"
              hitSlop={10}
              onPress={onEditProfile}
              style={s.edit}
            >
              <Text style={s.editText}>수정</Text>
            </Pressable>
          </View>

          <SettingsSection title="내 과외 소개서">
            <SettingsRow
              label="내 과외 소개서"
              value={introductionAction[data.introduction]}
              valueTone="neutral"
              onPress={onOpenIntroduction}
            />
          </SettingsSection>

          <SettingsSection title="결제 · 이용권">
            <SettingsRow
              label="소개서 전문"
              value={introductionLabel[data.introduction]}
              tag={introductionTag[data.introduction]}
            />
            <SettingsRow
              label="커리큘럼 이용권"
              value={data.curriculum.label}
              valueTone={data.curriculum.active ? 'brand' : 'weak'}
            />
            <SettingsRow
              label="학생 문의가 아직 없다면"
              value={extendLabel}
              valueTone="brand"
              onPress={() => void extend()}
            />
            <SettingsRow label="구독" value={data.subscriptionLabel} />
            <SettingsRow
              label="입금 내역"
              value={data.depositLabel ?? '-'}
              valueTone={data.depositLabel?.startsWith('승인 대기 ') ? 'warning' : 'weak'}
              onPress={onOpenPaymentHistory}
            />
          </SettingsSection>

          <SettingsSection title="알림">
            <SettingsRow
              label="홈 화면 알림"
              value={data.pushEnabled ? '켜짐' : '꺼짐'}
              onPress={() => setNotificationSheet(data.pushEnabled ? 'off' : 'on')}
            />
            <SettingsRow
              label="발송 기록"
              value={data.sentCount === undefined ? '보기' : `${data.sentCount}건`}
              valueTone="brand"
              onPress={onOpenSentRecords}
            />
          </SettingsSection>

          <SettingsSection title="캘린더">
            <SettingsRow
              label="구독 주소 재발급"
              onPress={() =>
                setDialog({
                  title: '구독 주소를 재발급해주세요',
                  graphic: 'link',
                  body: '이 주소로 구독한 캘린더에는 일정이 반영되지 않으니, 일정 탭에서 다시 추가해주세요.',
                  onConfirm: onReissueCalendar,
                })
              }
            />
          </SettingsSection>

          <SettingsSection title="계정">
            <SettingsRow label="서비스 이용약관" onPress={() => setLegalDocument('service')} />
            <SettingsRow label="개인정보처리방침" onPress={() => setLegalDocument('policy')} />
            <SettingsRow
              label="로그아웃"
              arrow={false}
              onPress={() =>
                setDialog({
                  title: '로그아웃',
                  body: '로그아웃하고 시작 화면으로 돌아갈까요?',
                  onConfirm: onLogout,
                })
              }
            />
            <SettingsRow label="회원 탈퇴" arrow={false} onPress={() => setWithdrawing(true)} />
          </SettingsSection>
          <Text style={s.footnote}>탈퇴하면 학부모 · 학생 연락처는 바로 삭제돼요.</Text>
        </ScrollView>
        {toast && <Toast message={toast} onHide={onToastHide} />}
      </View>
      {notificationSheet === 'on' && (
        <InstallSheet onClose={closeNotificationSheet} onAllow={onAllowNotification} />
      )}
      {notificationSheet === 'off' && (
        <NotificationOffSheet onClose={closeNotificationSheet} onTurnOff={onTurnOffNotification} />
      )}
      {withdrawing && (
        <WithdrawalSheet
          withdrawalCheck={withdrawalCheck}
          onClose={() => setWithdrawing(false)}
          onWithdraw={onDelete}
        />
      )}
      {legalDocument && (
        <TermsDocumentSheet
          title={documentTitle(legalDocument)}
          body={termsDocuments[legalDocument]}
          confirmLabel="닫기"
          onClose={() => setLegalDocument(null)}
        />
      )}
      {dialog && <SettingsDialog {...dialog} onClose={() => setDialog(null)} />}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', backgroundColor: semantic.surface.input },
  phone: { flex: 1, width: '100%', maxWidth: 440 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: grid.margin,
    paddingVertical: padding[12],
  },
  headerSide: { width: 24, height: 24 },
  headerTitle: { ...typography.body[1].bold, color: semantic.text.default.strong },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: grid.margin,
    paddingTop: padding[12],
    paddingBottom: padding[24],
    gap: gap[20],
  },
  profile: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    padding: padding[16],
    // 시안의 프로필 카드 아래 간격은 24입니다.
    marginBottom: gap[4],
    borderWidth: lineWeight.subtle,
    borderColor: primitive.blue[200],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.focused,
  },
  profileText: { flex: 1, gap: gap[8] },
  profileName: { ...typography.body[1].semiBold, color: semantic.text.default.neutral },
  profileSubjects: { ...typography.body[4].semiBold, color: semantic.text.default.neutral },
  edit: { height: 24, justifyContent: 'center', paddingHorizontal: padding[12] },
  editText: { ...typography.body[4].semiBold, color: semantic.action.default },
  footnote: {
    ...typography.caption[1].medium,
    lineHeight: 16,
    color: '#737373',
    paddingHorizontal: padding[4],
  },
});
