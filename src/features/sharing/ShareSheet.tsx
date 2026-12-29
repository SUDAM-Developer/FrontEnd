import { Image } from 'expo-image';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionButton } from '@/components/ActionButton';
import { BottomSheet, useBottomSheet } from '@/components/BottomSheet';
import type { ShareKind } from '@/apis/shares';
import type { ApiShareResponse } from '@/apis/models';
import { primitive, semantic } from '@/styles/colors';
import { gap, lineWeight, padding, radius } from '@/styles/measurement';
import { typography } from '@/styles/typography';
import checkImage from '../../../assets/images/check_24.svg';
import { recipientLabel } from './recipients';
import type { ReportShareSummary } from './message';
import { ReportShareCardPreview } from './ReportShareCardPreview';
import { PaymentKakaoPreview } from '@/features/income/PaymentKakaoPreview';
import type { IncomeInvoice } from '@/features/income/types';
import type { ShareRecipient } from './recipients';

export type ShareOptions = {
  kind: ShareKind;
  reportSummary?: ReportShareSummary;
  paymentPreview?: IncomeInvoice;
  sourceId?: number;
  tutoringId?: number;
  recipients?: ShareRecipient[];
  /** 받는 사람별로 미리 만든 공유 기록. 있으면 새로 만들지 않아 기록이 겹치지 않습니다. */
  payloads?: Record<number, ApiShareResponse>;
};
export type ShareDialog = {
  options: ShareOptions;
  recipients: ShareRecipient[];
  selected: number | null;
  payload?: ApiShareResponse;
  busy: boolean;
  error?: string;
  opened?: boolean;
  confirmationBlocked?: boolean;
};

type ShareSheetProps = {
  dialog: ShareDialog;
  onSelect: (participantId: number) => void;
  onPrepare: () => void;
  onOpen: () => void;
  /** 보냄 확인을 저장하는 중에는 닫을 수 없습니다. */
  canClose: () => boolean;
  onClose: () => void;
};

/** 링크 선택 바텀시트. 받는 사람을 고른 뒤 카톡 미리보기에서 공유 창을 엽니다. */
export function ShareSheet({
  dialog,
  onSelect,
  onPrepare,
  onOpen,
  canClose,
  onClose,
}: ShareSheetProps) {
  const insets = useSafeAreaInsets();
  const sheet = useBottomSheet();
  const { kind } = dialog.options;
  const invite = kind === 'INVITE' || kind === 'INVITE_RESEND';
  const preview = dialog.payload;
  const close = () => {
    if (canClose()) sheet.close(onClose);
  };

  return (
    <BottomSheet
      sheet={sheet}
      accessibilityLabel="카카오톡 공유"
      dismissLabel="카카오톡 공유 닫기"
      onDismiss={close}
      busy={dialog.busy}
      style={s.sheet}
    >
      <View style={s.handleArea}>
        <View style={s.handle} />
      </View>
      <ScrollView bounces={false} style={s.scroll} contentContainerStyle={s.content}>
        <View style={s.text}>
          <Text role="heading" style={s.title}>
            {!preview
              ? '링크를 공유할 사람을 선택해주세요'
              : invite
                ? '카톡으로 과외를 초대할까요?'
                : '카톡으로 보낼까요?'}
          </Text>
          {!preview && (
            <Text style={s.description}>
              {
                '받는 분마다 연결되는 링크가 달라요. 아래에서 대상 링크를\n고른 뒤 카카오톡에서 같은 받는 사람을 선택해주세요.'
              }
            </Text>
          )}
        </View>
        {!preview && dialog.recipients.length > 0 && (
          <View role="radiogroup" accessibilityLabel="받는 사람" style={s.list}>
            {dialog.recipients.map((recipient, index) => {
              const selected = dialog.selected === recipient.participantId;
              const label = recipientLabel(recipient, index);
              return (
                <Pressable
                  key={recipient.participantId}
                  role="radio"
                  aria-checked={selected}
                  accessibilityLabel={label}
                  disabled={dialog.busy}
                  onPress={() => onSelect(recipient.participantId)}
                  style={[s.item, index === 0 && s.itemFirst, selected && s.itemSelected]}
                >
                  <Text style={[s.itemLabel, selected && s.itemLabelSelected]}>{label}</Text>
                  {selected ? <Image source={checkImage} style={s.check} /> : null}
                </Pressable>
              );
            })}
          </View>
        )}
        {preview && (
          <View style={s.preview}>
            <Text style={s.previewLabel}>카톡 미리보기</Text>
            {kind === 'SETTLEMENT_REPORT' && dialog.options.reportSummary ? (
              <ReportShareCardPreview
                summary={dialog.options.reportSummary}
                buttonLabel={preview.buttonTitle}
              />
            ) : kind === 'PAYMENT_RESEND' && dialog.options.paymentPreview ? (
              <PaymentKakaoPreview
                invoice={dialog.options.paymentPreview}
                buttonLabel={preview.buttonTitle}
              />
            ) : (
              <View style={s.previewBox}>
                <Text style={s.previewText}>{`${preview.title}\n${preview.description}`}</Text>
              </View>
            )}
          </View>
        )}
        {dialog.error ? (
          <Text role="alert" style={s.error}>
            {dialog.error}
          </Text>
        ) : null}
      </ScrollView>
      <View style={[s.cta, { paddingBottom: Math.max(insets.bottom, 24) + gap[8] + padding[20] }]}>
        {preview ? (
          <ActionButton label="카카오톡 공유창 열기" onPress={onOpen} />
        ) : (
          <ActionButton
            label={kind === 'INVITE_RESEND' ? '선택 완료' : '공유 내용 준비하기'}
            disabled={!dialog.selected}
            loading={dialog.busy}
            onPress={onPrepare}
          />
        )}
        <ActionButton label="취소하기" variant="subtle" onPress={close} />
      </View>
    </BottomSheet>
  );
}

// 시트 색에서 흰색으로 넘어가는 하단 버튼 영역의 배경입니다.
const gradient = 'linear-gradient(to bottom, #FFFFFF00, #FFFFFF 10%)';

const s = StyleSheet.create({
  sheet: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '90%',
    gap: gap[12],
    backgroundColor: semantic.surface.subtle,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
    overflow: 'hidden',
  },
  handleArea: { alignItems: 'center', paddingVertical: padding[12] },
  handle: {
    width: 56,
    height: 4,
    borderRadius: radius.full,
    backgroundColor: semantic.border.default,
  },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: gap[16], paddingHorizontal: padding[24] },
  text: { gap: gap[8] },
  title: { ...typography.heading[1].bold, color: semantic.text.default.strong },
  description: { ...typography.body[4].medium, color: semantic.text.default.weak },
  list: { gap: gap[8] },
  item: {
    height: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: padding[12],
    borderRadius: radius.medium,
    backgroundColor: semantic.surface.subtle,
  },
  // 시안에서는 첫 번째 대상만 선택 전에도 옅은 회색입니다.
  itemFirst: { backgroundColor: semantic.surface.default },
  itemSelected: {
    borderWidth: lineWeight.regular,
    borderColor: primitive.blue[500],
    backgroundColor: semantic.surface.focused,
  },
  itemLabel: { ...typography.body[3].medium, color: semantic.text.default.neutral },
  itemLabelSelected: { ...typography.body[3].bold, color: semantic.text.brand.assistive },
  check: { width: 24, height: 24 },
  preview: { gap: gap[8] },
  previewLabel: {
    ...typography.body[5].semiBold,
    paddingHorizontal: padding[8],
    color: semantic.text.default.neutral,
  },
  previewBox: {
    padding: padding[16],
    borderWidth: lineWeight.regular,
    borderColor: semantic.border.default,
    borderRadius: radius.small,
    backgroundColor: semantic.surface.subtle,
  },
  previewText: { ...typography.body[5].medium, color: semantic.text.default.normal },
  error: { ...typography.caption[1].medium, color: semantic.text.feedback.alert },
  cta: {
    gap: gap[8],
    paddingHorizontal: padding[24],
    paddingTop: padding[20],
    ...Platform.select({
      web: { backgroundImage: gradient },
      default: { experimental_backgroundImage: gradient },
    }),
  },
});
