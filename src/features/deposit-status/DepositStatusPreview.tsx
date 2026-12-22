import { padding, gap, unit } from '@/styles/measurement';
import { primitive, semantic } from '@/styles/colors';
import { useCallback, useState } from 'react';
import { Redirect, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { CAN_PREVIEW } from '@/config/review';
import { ActionButton } from '@/components/ActionButton';
import { usePushBanner } from '@/features/notifications/PushBannerProvider';
import {
  depositApprovedNotification,
  subscriptionStartedNotification,
} from '@/features/notifications/templates';
import { DepositStatusScreen } from './DepositStatusScreen';
import { depositStatusPreviewData } from './previewData';
import type { DepositApprovalState } from './types';
export function DepositStatusPreview() {
  const { state, controls, banner } = useLocalSearchParams<{
    state?: string;
    controls?: string;
    banner?: string;
  }>();
  const status: DepositApprovalState =
    state === 'approved' || state === 'rejected' ? state : 'pending';
  const router = useRouter();
  const { show, dismiss } = usePushBanner();
  const [notice, setNotice] = useState(false);
  function home() {
    router.replace({
      pathname: '/dev/preparation-home',
      params: {
        state: status === 'approved' ? 'approved' : status === 'pending' ? 'pending' : 'saved',
      },
    });
  }
  useFocusEffect(
    useCallback(() => {
      if (!CAN_PREVIEW || (banner !== 'approved' && banner !== 'subscription')) return;
      const notification =
        banner === 'approved'
          ? depositApprovedNotification(() =>
              router.replace({ pathname: '/dev/deposit-status', params: { state: 'approved' } }),
            )
          : subscriptionStartedNotification('OO', () =>
              router.replace({ pathname: '/dev/preparation-home', params: { state: 'step3' } }),
            );
      const id = show({ ...notification, id: `preview-deposit-${banner}`, durationMs: 5000 });
      return () => dismiss(id);
    }, [banner, show, dismiss, router]),
  );
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: primitive.gray[50] }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 440 }}>
        <Text
          style={{
            fontSize: 10,
            lineHeight: 18,
            textAlign: 'center',
            backgroundColor: semantic.surface.warning,
            color: primitive.gray[450],
          }}
        >
          입금 확인 미리보기 · 실제 입금·승인·알림 수신이 아닙니다
        </Text>
        {controls === '1' && (
          <ScrollView
            horizontal
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ gap: gap[12] + unit[2], padding: unit[10] }}
          >
            {(['pending', 'approved', 'rejected'] as const).map((value) => (
              <Pressable
                key={value}
                role="link"
                onPress={() =>
                  router.replace({
                    pathname: '/dev/deposit-status',
                    params: { state: value, controls: '1' },
                  })
                }
              >
                <Text>
                  {value === 'pending'
                    ? '승인 대기'
                    : value === 'approved'
                      ? '승인 후'
                      : '확인 못함'}
                </Text>
              </Pressable>
            ))}
            <Pressable
              role="link"
              onPress={() =>
                router.replace({
                  pathname: '/dev/deposit-status',
                  params: { state: status, controls: '1', banner: 'approved' },
                })
              }
            >
              <Text>승인 배너</Text>
            </Pressable>
            <Pressable
              role="link"
              onPress={() =>
                router.replace({
                  pathname: '/dev/deposit-status',
                  params: { state: status, controls: '1', banner: 'subscription' },
                })
              }
            >
              <Text>구독 배너</Text>
            </Pressable>
          </ScrollView>
        )}
        <DepositStatusScreen
          data={{ ...depositStatusPreviewData, state: status }}
          onBack={() =>
            status === 'approved'
              ? home()
              : router.replace({
                  pathname: '/dev/introduction-diagnosis',
                  params: { payment: status === 'rejected' ? 'unpaid' : 'pending' },
                })
          }
          onHome={home}
          onRequestAgain={() => router.push('/dev/payment-guide')}
          onOpenIntroduction={() => setNotice(true)}
        />
        <Modal
          visible={notice}
          transparent
          animationType="fade"
          onRequestClose={() => setNotice(false)}
        >
          <View
            style={{
              flex: 1,
              padding: padding[24],
              backgroundColor: '#0006',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <View
              style={{
                width: '100%',
                maxWidth: 342,
                backgroundColor: primitive.white[0],
                borderRadius: 12,
                padding: padding[24],
                gap: gap[16],
              }}
            >
              <Text role="heading" style={{ fontSize: 18, lineHeight: 26, fontWeight: '700' }}>
                소개서 전문
              </Text>
              <Text style={{ fontSize: 14, lineHeight: 22 }}>
                소개서 전문 화면 연결을 준비 중이에요. 승인 후 화면의 표시 확인용이며 실제 결제·승인
                정보가 아닙니다.
              </Text>
              <ActionButton label="확인" onPress={() => setNotice(false)} />
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );
}
