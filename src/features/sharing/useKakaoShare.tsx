import { useEffect, useRef, useState } from 'react';
import { createShare, confirmShareDelivery } from '@/apis/shares';
import { prepareKakaoShare, openKakaoShare } from '@/utils/kakaoShare';
import { loadShareRecipients } from './recipients';
import { shareMessage } from './message';
import { remainingAmount } from '@/features/income/types';
import { prepareShareImage } from './prepareImage';
import { ShareSheet } from './ShareSheet';
import { ShareConfirmModal } from './ShareConfirmModal';
import { showShareToast } from './ShareToast';
import type { ShareDialog as Dialog, ShareOptions as Options } from './ShareSheet';
function paymentSummary(options: Options) {
  const invoice = options.paymentPreview;
  if (!invoice || String(options.sourceId) !== invoice.id) return undefined;
  return {
    studentName: invoice.studentName,
    billedAmount: invoice.billedAmount,
    remainingAmount: remainingAmount(invoice),
  };
}

export function useKakaoShare() {
  const [dialog, setDialog] = useState<Dialog | null>(null);

  const pending = useRef<{
    resolve: () => void;
    reject: (e: Error) => void;
    controller: AbortController;
    preparing?: boolean;
    opened?: boolean;
    confirming?: boolean;
  } | null>(null);
  useEffect(
    () => () => {
      pending.current?.controller.abort();
      pending.current?.reject(new Error('공유 화면을 닫았어요.'));
      pending.current = null;
    },
    [],
  );
  function close() {
    const p = pending.current;
    if (p?.confirming) return;
    pending.current = null;
    p?.controller.abort();
    p?.reject(
      new Error(
        p.opened
          ? '발송 확인을 저장하지 않았어요. 실제 전송 여부는 카카오톡에서 확인해 주세요.'
          : '공유를 취소했어요.',
      ),
    );
    setDialog(null);
  }
  function share(options: Options): Promise<void> {
    if (pending.current) return Promise.reject(new Error('진행 중인 공유를 먼저 확인해 주세요.'));
    return new Promise((resolve, reject) => {
      const controller = new AbortController();
      const current = { resolve, reject, controller };
      pending.current = current;
      setDialog({ options, recipients: [], selected: null, busy: true });
      (async () => {
        const recipients =
          (options.kind === 'INVITE_RESEND' ? undefined : options.recipients) ??
          (options.tutoringId
            ? await loadShareRecipients(
                options.tutoringId,
                controller.signal,
                ['HOMEWORK', 'INVITE', 'INVITE_RESEND'].includes(options.kind),
                options.kind === 'INVITE_RESEND',
              )
            : []);
        if (
          !recipients.length ||
          recipients.some((v) => !Number.isSafeInteger(v.participantId) || v.participantId <= 0)
        )
          throw new Error('공유할 대상이 연결되어 있지 않아요.');
        if (pending.current === current)
          setDialog({
            options,
            recipients,
            selected: recipients.length === 1 ? recipients[0].participantId : null,
            busy: false,
          });
      })().catch((error) => {
        if (pending.current === current)
          setDialog({
            options,
            recipients: [],
            selected: null,
            busy: false,
            error: error instanceof Error ? error.message : '공유를 준비하지 못했어요.',
          });
      });
    });
  }
  async function prepare() {
    if (!dialog?.selected || dialog.busy || !pending.current || pending.current.preparing) return;
    const current = pending.current;
    current.preparing = true;
    const snapshot = dialog;
    setDialog({ ...snapshot, busy: true, error: undefined });
    try {
      if (process.env.EXPO_PUBLIC_PARENT_LINKS_READY === 'false')
        throw new Error('학부모 링크를 준비 중이에요. 아직 공유하지 않았습니다.');
      await prepareKakaoShare();
      if (current.controller.signal.aborted) return;
      const payload =
        snapshot.options.payloads?.[snapshot.selected!] ??
        (await createShare(
          snapshot.options.kind,
          snapshot.options.sourceId,
          snapshot.selected!,
          current.controller.signal,
        ));
      const message = shareMessage(
        payload,
        snapshot.options.kind,
        process.env.EXPO_PUBLIC_SHARE_ORIGIN || 'https://sudam.app',
        snapshot.options.reportSummary,
        paymentSummary(snapshot.options),
      );
      await prepareShareImage(message.content.imageUrl, current.controller.signal);
      if (pending.current === current)
        setDialog({ ...snapshot, payload, busy: false, error: undefined });
    } catch (error) {
      if (pending.current === current)
        setDialog({
          ...snapshot,
          busy: false,
          error: error instanceof Error ? error.message : '공유를 준비하지 못했어요.',
        });
    } finally {
      current.preparing = false;
    }
  }
  function open() {
    if (!dialog?.payload || !pending.current || pending.current.opened) return;
    try {
      // 비동기 조회를 마친 뒤 사용자가 다시 누른 클릭에서 SDK를 동기 호출합니다.
      openKakaoShare(
        dialog.payload,
        dialog.options.kind,
        dialog.options.reportSummary,
        paymentSummary(dialog.options),
      );
      const p = pending.current;
      p.opened = true;
      setDialog({ ...dialog, opened: true, error: undefined });
    } catch (error) {
      setDialog({
        ...dialog,
        error: error instanceof Error ? error.message : '카카오톡 공유 창을 열지 못했어요.',
      });
    }
  }
  async function confirmSent() {
    const current = pending.current;
    if (!dialog?.payload || !current?.opened || current.confirming || dialog.confirmationBlocked)
      return;
    current.confirming = true;
    const snapshot = dialog;
    setDialog({ ...snapshot, busy: true, error: undefined });
    try {
      await confirmShareDelivery(
        snapshot.options.kind,
        snapshot.payload!.shareId,
        snapshot.options.sourceId,
        current.controller.signal,
      );
      if (pending.current !== current) return;
      pending.current = null;
      setDialog(null);
      // 수업 시간 변경은 화면에서 반영 결과를 따로 알려 줍니다.
      if (snapshot.options.kind !== 'TIME_CHANGE')
        showShareToast('카카오톡 공유 ‘보냈어요’ 확인을 처리했어요');
      current.resolve();
    } catch (error) {
      if (pending.current === current)
        setDialog({
          ...snapshot,
          busy: false,
          error:
            snapshot.options.kind === 'TIME_CHANGE'
              ? `${error instanceof Error ? error.message : '시간 반영 결과를 확인하지 못했어요.'} 다시 전송하거나 반영하지 말고 창을 닫아 일정을 확인해 주세요.`
              : error instanceof Error
                ? error.message
                : '발송 확인을 저장하지 못했어요.',
          confirmationBlocked: snapshot.options.kind === 'TIME_CHANGE',
        });
    } finally {
      current.confirming = false;
    }
  }
  const sheet =
    dialog &&
    (dialog.opened ? (
      <ShareConfirmModal dialog={dialog} onConfirm={() => void confirmSent()} onClose={close} />
    ) : (
      <ShareSheet
        dialog={dialog}
        onSelect={(selected) =>
          setDialog({ ...dialog, selected, payload: undefined, error: undefined })
        }
        onPrepare={() => void prepare()}
        onOpen={open}
        canClose={() => !pending.current?.confirming}
        onClose={close}
      />
    ));
  return { share, dialog: sheet };
}
