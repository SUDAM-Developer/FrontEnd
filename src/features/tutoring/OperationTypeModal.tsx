import { Image } from 'expo-image';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BottomDim } from '@/components/BottomDim';
import { ActionButton } from '@/components/ActionButton';
import { semantic } from '@/styles/colors';
import { gap, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import simple from '../../../assets/images/tutoring-type-simple.svg';
import detailed from '../../../assets/images/tutoring-type-detailed.svg';
import minimal from '../../../assets/images/tutoring-type-minimal.svg';
import { operationTypes, reportLabels, settlementLabel } from './operation';
import type { OperationPreferences } from './operation';
const graphics = { simple, detailed, minimal };
export function OperationTypeModal({
  value,
  teacherName,
  onClose,
  onConfirm,
}: {
  value: OperationPreferences;
  teacherName: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const type = operationTypes[value.reportFrequency];
  const description =
    value.reportFrequency === 'EVERY_LESSON' && !value.homeworkReminder
      ? '매 수업 근황을 꼼꼼하게 보내요'
      : value.reportFrequency === 'NONE' && value.homeworkReminder
        ? '정산 리포트와 교육비 안내, 숙제 알림을 보내요'
        : type.description;
  const summary = [
    ['학부모 근황', reportLabels[value.reportFrequency]],
    ['정산', settlementLabel(value)],
    ['학생 숙제 알림', value.homeworkReminder ? '보내기' : '안 보내기'],
  ];
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={s.overlay}>
        <Pressable
          role="button"
          accessibilityLabel="유형 모달 닫기"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View
          role="dialog"
          accessibilityLabel="운영 유형 확인"
          accessibilityViewIsModal
          style={s.dialog}
        >
          <ScrollView contentContainerStyle={s.content}>
            <Image
              source={graphics[type.key]}
              style={s.graphic}
              contentFit="contain"
              accessible={false}
            />
            <Text style={s.complete}>진단 완료!</Text>
            <Text role="heading" style={s.title}>
              {teacherName ? `${teacherName} ` : ''}선생님은 {type.name}
            </Text>
            <Text style={s.description}>{description}</Text>
            <View style={s.summary}>
              {summary.map(([label, text], index) => (
                <View key={label} style={[s.row, index > 0 && s.divider]}>
                  <Text style={s.label}>{label}</Text>
                  <Text style={s.value}>{text}</Text>
                </View>
              ))}
            </View>
            <Text style={s.hint}>과외마다 언제든 바꿀 수 있어요</Text>
          </ScrollView>
          <View style={s.footer}>
            <BottomDim color={semantic.surface.subtle} />
            <ActionButton label="이대로 시작하기" onPress={onConfirm} />
          </View>
        </View>
      </View>
    </Modal>
  );
}
const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#2d303d80',
    alignItems: 'center',
    justifyContent: 'center',
    padding: padding[24],
  },
  dialog: {
    width: '100%',
    maxWidth: 342,
    maxHeight: '90%',
    backgroundColor: semantic.surface.subtle,
    borderRadius: radius.large,
    overflow: 'hidden',
  },
  content: { paddingHorizontal: padding[24], paddingTop: padding[24], alignItems: 'center' },
  graphic: { width: 100, height: 100, marginBottom: gap[28] },
  complete: {
    ...typography.body[4].semiBold,
    lineHeight: 18,
    color: semantic.text.default.normal,
    marginBottom: gap[12],
  },
  title: {
    ...typography.title[2].bold,
    lineHeight: 32,
    color: semantic.text.brand.assistive,
    textAlign: 'center',
  },
  description: {
    ...typography.caption[1].semiBold,
    lineHeight: 16,
    color: semantic.text.default.weak,
    textAlign: 'center',
    marginTop: gap[12],
  },
  summary: {
    width: '100%',
    borderWidth: 0.5,
    borderColor: semantic.border.default,
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.subtle,
    marginTop: gap[28],
    paddingHorizontal: padding[16],
    paddingVertical: padding[12],
    gap: gap[12],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: gap[12],
  },
  divider: { borderTopWidth: 0.5, borderTopColor: semantic.border.default, paddingTop: gap[12] },
  label: { ...typography.body[4].semiBold, lineHeight: 18, color: semantic.text.default.neutral },
  value: {
    ...typography.body[4].medium,
    lineHeight: 18,
    color: semantic.text.default.weak,
    flexShrink: 1,
    textAlign: 'right',
  },
  hint: {
    ...typography.caption[1].medium,
    lineHeight: 16,
    color: semantic.text.default.weak,
    marginTop: gap[28],
    marginBottom: gap[12],
  },
  footer: { paddingHorizontal: padding[24], paddingBottom: padding[24] },
});
