import { useEffect, useRef, useState } from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { CAN_PREVIEW } from '@/config/review';
import { ActionButton } from '@/components/ActionButton';
import { TextInput } from '@/components/TextInput';
import { SubscriptionSheet } from './SubscriptionSheet';
const sampleDraft = { studentName: '김수민', subject: '영어' };
export function SubscriptionPreview() {
  const params = useLocalSearchParams<{ controls?: string; scenario?: string; state?: string }>();
  return <Content key={`${params.scenario ?? 'normal'}-${params.state ?? 'normal'}`} {...params} />;
}
function Content({
  controls,
  scenario,
  state,
}: {
  controls?: string;
  scenario?: string;
  state?: string;
}) {
  const [open, setOpen] = useState(state !== 'requested');
  const [draft, setDraft] = useState(sampleDraft);
  const [saved, setSaved] = useState<typeof sampleDraft | null>(
    state === 'requested' ? sampleDraft : null,
  );
  const [toast, setToast] = useState(state === 'requested');
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attempt = useRef(0);
  useEffect(() => {
    if (state === 'requested') timeout.current = setTimeout(() => setToast(false), 3500);
    return () => {
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, [state]);
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  async function request(signal: AbortSignal) {
    const snapshot = { ...draft };
    const count = ++attempt.current;
    await new Promise<void>((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        reject(new Error('확인을 취소했어요'));
      };
      const timer = setTimeout(() => {
        signal.removeEventListener('abort', abort);
        if (scenario === 'error' && count === 1) reject(new Error('확인용 실패'));
        else resolve();
      }, 650);
      signal.addEventListener('abort', abort, { once: true });
    });
    if (!signal.aborted) setSaved(snapshot);
  }
  function requested() {
    setOpen(false);
    setToast(true);
    if (timeout.current) clearTimeout(timeout.current);
    timeout.current = setTimeout(() => setToast(false), 3500);
  }
  return (
    <View style={{ flex: 1, backgroundColor: '#F3F4F7', alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 440, backgroundColor: '#FFF' }}>
        <Text
          style={{
            fontSize: 10,
            lineHeight: 18,
            color: '#575A67',
            textAlign: 'center',
            backgroundColor: '#FFF8E9',
          }}
        >
          구독 시트 미리보기 · 실제 과외 저장·입금·구독이 아닙니다
        </Text>
        {controls === '1' && (
          <ScrollView contentContainerStyle={{ padding: 24, gap: 16 }}>
            <Text role="heading" style={{ fontSize: 20, fontWeight: '700' }}>
              과외 정보 유지 확인
            </Text>
            <Text style={{ fontSize: 13, lineHeight: 20 }}>
              확인용 입력입니다. 시트를 닫거나 요청에 실패해도 입력값이 유지되며, 성공 시 메모리에만
              보관합니다.
            </Text>
            <TextInput
              accessibilityLabel="학생 이름"
              value={draft.studentName}
              onChangeText={(studentName) => setDraft({ ...draft, studentName })}
            />
            <TextInput
              accessibilityLabel="과목"
              value={draft.subject}
              onChangeText={(subject) => setDraft({ ...draft, subject })}
            />
            <ActionButton label="구독 안내 열기" fullWidth onPress={() => setOpen(true)} />
            {saved && (
              <Text role="status">
                확인용 메모리 보관: {saved.studentName} · {saved.subject}
              </Text>
            )}
          </ScrollView>
        )}
        {open && (
          <SubscriptionSheet
            offer={{
              monthlyPrice: 4900,
              accountLabel: '카카오뱅크 3333-**-****** 수담(김나연)',
              payerName: '한서윤',
            }}
            onClose={() => setOpen(false)}
            onRequest={request}
            onRequested={requested}
          />
        )}
        {toast && (
          <View
            pointerEvents="none"
            style={{ position: 'absolute', left: 20, right: 20, bottom: 24, alignItems: 'center' }}
          >
            <View
              style={{
                borderRadius: 24,
                paddingHorizontal: 12,
                paddingVertical: 8,
                backgroundColor: '#F7FBFF',
                boxShadow: '0px 2px 12px rgba(33, 155, 255, 0.12)',
              }}
            >
              <Text
                role="status"
                style={{ color: '#0070EF', fontSize: 11, lineHeight: 16, textAlign: 'center' }}
              >
                미리보기 · 입금 확인을 요청했어요 · 입력한 과외 정보는 저장해 뒀어요
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}
