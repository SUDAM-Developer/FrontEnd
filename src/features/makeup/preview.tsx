import { CAN_PREVIEW } from '@/config/review';
import { useState } from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { MakeupSheet } from './MakeupSheet';
import { createPreviewActions } from './previewActions';
import { s } from './styles';
import { nextDate } from './dateTime';
import { todayInSeoul } from '@/features/schedule/dates';
export function MakeupPreview() {
  const params = useLocalSearchParams<{
    step?: string;
    count?: string;
    scenario?: string;
    consent?: string;
    reselect?: string;
  }>();
  const [visible, setVisible] = useState(true);
  const [actions] = useState(() => createPreviewActions(params.scenario));
  if (!CAN_PREVIEW) return <Redirect href="/home" />;
  const count = Math.min(3, Math.max(1, Number(params.count) || 1));
  const dates = Array.from({ length: count }).reduce<string[]>(
    (acc) => [...acc, nextDate(acc.at(-1) ?? todayInSeoul())],
    [],
  );
  return (
    <SafeAreaView style={s.preview}>
      <View style={s.previewButton}>
        <ActionButton label="휴강·보강 조율 열기" onPress={() => setVisible(true)} />
      </View>
      {visible && (
        <MakeupSheet
          lesson={{
            id: 'preview-makeup-lesson',
            studentName: '윤서아',
            dateLabel: '10월 21일 (화)',
            date: '2026-10-21',
            time: '20:00',
            parentConsented: params.consent !== 'no',
            alreadyCancelled: params.step === 'candidates',
          }}
          actions={actions}
          reselect={params.reselect === '1'}
          initialStep={params.step === 'candidates' ? 'candidates' : 'action'}
          initialCandidates={
            params.count || params.scenario === 'invalid-time'
              ? Array.from({ length: count }, (_, i) => ({
                  id: `candidate-${i + 1}`,
                  date: dates[i].replaceAll('-', '.'),
                  time: params.scenario === 'invalid-time' && i === 0 ? '20:15' : '20:00',
                }))
              : undefined
          }
          onClose={() => setVisible(false)}
        />
      )}
    </SafeAreaView>
  );
}
