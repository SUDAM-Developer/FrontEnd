import { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  agreeGuardianConsent,
  revokeGuardianConsent,
  getParentTutoring,
} from '@/apis/parentTutoring';
import { semantic } from '@/styles/colors';
import { gap, lineWeight, radius } from '@/styles/measurement';
import checkboxCheckedImage from '../../../assets/images/checkbox-checked.svg';
import { publicStyles } from './PublicSections';
import type { ParentTutoring } from './publicModel';

/** 학부모가 자녀의 숙제 알림에 동의하는 카드. 동의와 철회를 서버에 저장합니다. */
export function HomeworkConsentCard({
  token,
  consent,
}: {
  token: string;
  consent: ParentTutoring['homeworkConsent'];
}) {
  const [latest, setLatest] = useState<{ source: typeof consent; value: boolean } | null>(null);
  const done = latest?.source === consent ? latest.value : consent.agreed;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);

  async function toggle() {
    if (controller.current) return;
    const current = new AbortController();
    controller.current = current;
    setBusy(true);
    setError('');
    try {
      if (done) await revokeGuardianConsent(token, current.signal);
      else await agreeGuardianConsent(token, current.signal);
      if (!current.signal.aborted) setLatest({ source: consent, value: !done });
    } catch (e) {
      // 응답이 유실돼도 화면의 체크 상태는 서버의 실제 값에 맞춥니다.
      try {
        const latest = await getParentTutoring(token, current.signal);
        if (!current.signal.aborted) {
          setLatest({ source: consent, value: latest.homeworkConsent.agreed });
          if (latest.homeworkConsent.agreed !== done) return;
        }
      } catch {
        // 조회도 실패하면 기존 상태를 유지하고 원래 오류를 안내합니다.
      }
      if (!current.signal.aborted)
        setError(
          e instanceof Error ? e.message : '동의 설정을 저장하지 못했어요. 다시 시도해 주세요.',
        );
    } finally {
      controller.current = null;
      if (!current.signal.aborted) setBusy(false);
    }
  }

  return (
    <View style={publicStyles.card}>
      <Text style={publicStyles.heading}>숙제 알림 수신 동의</Text>
      <Pressable
        role="checkbox"
        accessibilityLabel="자녀에게 숙제 알림을 보내는 데 동의해요"
        aria-checked={done}
        accessibilityState={{ checked: done, disabled: busy, busy }}
        disabled={busy}
        onPress={() => void toggle()}
        style={s.row}
      >
        <View aria-hidden style={s.slot}>
          {done ? <Image source={checkboxCheckedImage} style={s.image} /> : <View style={s.box} />}
        </View>
        <Text style={publicStyles.text}>자녀에게 숙제 알림을 보내는 데 동의해요</Text>
      </Pressable>
      <Text style={publicStyles.note}>
        {busy
          ? '동의 설정을 저장하고 있어요'
          : done
            ? '동의했어요. 체크를 해제하면 숙제 알림 동의를 철회할 수 있어요.'
            : '동의하기 전에는 학생에게 숙제 알림을 보내지 않아요.'}
      </Text>
      {!!error && (
        <Text role="alert" style={publicStyles.note}>
          {error}
        </Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: gap[4], minHeight: 44 },
  slot: { width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  image: { width: 16, height: 16 },
  box: {
    width: 16,
    height: 16,
    borderRadius: radius.small,
    borderWidth: lineWeight.regular,
    borderColor: semantic.icon.disabled,
  },
});
