import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getCurriculumPasses, extendCurriculumPass } from '@/apis/curriculum';
import { useApiResource, apiMessage } from '@/hooks/useApiResource';
import { useSubmission } from '@/features/session-record/useSubmission';
import { ApiState } from '@/components/ApiState';
import { ActionButton } from '@/components/ActionButton';
import { BackButton } from '@/components/BackButton';
import { publicStyles as s } from '@/features/parent-links/PublicSections';
export default function CurriculumScreen() {
  const router = useRouter();
  const { state, retry } = useApiResource(getCurriculumPasses, { keepData: true });
  const submission = useSubmission();
  const [confirm, setConfirm] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [uncertain, setUncertain] = useState(false);
  if (state.status !== 'ready')
    return (
      <ApiState
        message={state.status === 'error' ? state.message : undefined}
        onRetry={state.status === 'error' ? retry : undefined}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
      />
    );
  const data = state.data;
  return (
    <SafeAreaView style={s.safe}>
      <ScrollView contentContainerStyle={s.content}>
        <BackButton
          disabled={submission.pending}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
        />
        <Text role="heading" style={s.title}>
          커리큘럼 이용권
        </Text>
        <Text style={s.text}>사용 가능 {data.availableCount}개</Text>
        <Text style={s.note}>
          학생 정보를 입력해 커리큘럼을 받고, 보유 이용권의 상태와 연장 가능 여부를 확인할 수
          있어요.
        </Text>
        <ActionButton
          label="학생 정보로 커리큘럼 받기"
          onPress={() => router.push('/curriculum/input')}
        />
        {data.hasPendingRequest && (
          <>
            <Text style={s.note}>입금 확인을 기다리는 이용권 요청이 있어요.</Text>
            <ActionButton
              label="입금 내역 보기"
              variant="secondary"
              disabled={submission.pending}
              onPress={() => router.push('/payment/history')}
            />
          </>
        )}
        {!!message && (
          <Text role={submission.error ? 'alert' : 'status'} style={s.note}>
            {message}
          </Text>
        )}
        <ActionButton
          label="이용권 다시 불러오기"
          variant="secondary"
          disabled={submission.pending}
          onPress={() => {
            setConfirm(null);
            setUncertain(false);
            retry();
          }}
        />
        {!data.items.length && <Text style={s.text}>보유한 커리큘럼 이용권이 없어요.</Text>}
        {data.items.map((p) => (
          <View key={p.passId} style={s.card}>
            <Text role="heading" style={s.heading}>
              {{ AVAILABLE: '사용 전', USED: '사용 완료', EXPIRED: '만료' }[p.status]}
            </Text>
            <Text style={s.text}>만료일 {p.expiresAt.replace('T', ' ').slice(0, 16)}</Text>
            {p.usedStudentName && <Text style={s.text}>사용 학생: {p.usedStudentName}</Text>}
            {p.extended && <Text style={s.note}>1회 연장을 사용했어요.</Text>}
            {p.extendable &&
              (confirm === p.passId ? (
                <>
                  <Text style={s.text}>
                    이용권 기한을 1개월 연장할까요? 연장은 한 번만 사용할 수 있어요.
                  </Text>
                  <ActionButton
                    label="1개월 연장 확정"
                    disabled={submission.pending || uncertain}
                    loading={submission.pending}
                    onPress={() => {
                      setMessage('');
                      void submission.run(
                        async (signal) => {
                          try {
                            return await extendCurriculumPass(String(p.passId), signal);
                          } catch (e) {
                            if (!signal.aborted) {
                              setMessage(
                                `${apiMessage(e)} 자동으로 다시 연장하지 않습니다. 최신 상태를 확인해 주세요.`,
                              );
                              setUncertain(true);
                            }
                            throw e;
                          }
                        },
                        () => {
                          setConfirm(null);
                          setMessage('이용권을 1개월 연장했어요.');
                          retry();
                        },
                      );
                    }}
                  />
                  <ActionButton
                    label="연장 취소"
                    variant="secondary"
                    disabled={submission.pending}
                    onPress={() => setConfirm(null)}
                  />
                </>
              ) : (
                <ActionButton
                  label="1개월 연장 안내 보기"
                  variant="secondary"
                  disabled={submission.pending || uncertain}
                  onPress={() => setConfirm(p.passId)}
                />
              ))}
          </View>
        ))}
        <ActionButton
          label="커리큘럼 이용권 구매"
          disabled={submission.pending}
          onPress={() => router.push('/payment?product=CURRICULUM_PASS')}
        />
      </ScrollView>
    </SafeAreaView>
  );
}
