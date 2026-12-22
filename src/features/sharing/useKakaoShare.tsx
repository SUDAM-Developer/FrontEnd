import { semantic } from '@/styles/colors';
import { padding, gap, radius } from '@/styles/measurement';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { ActionButton } from '@/components/ActionButton';
import { createShare, confirmShareDelivery } from '@/apis/shares';
import type { ShareKind } from '@/apis/shares';
import type { ApiShareResponse } from '@/apis/models';
import { prepareKakaoShare, openKakaoShare } from '@/utils/kakaoShare';
import { loadShareRecipients, recipientLabel } from './recipients';
import type { ShareRecipient } from './recipients';
import { shareMessage } from './message';
type Options = {
  kind: ShareKind;
  sourceId?: number;
  tutoringId?: number;
  recipients?: ShareRecipient[];
};
type Dialog = {
  options: Options;
  recipients: ShareRecipient[];
  selected: number | null;
  payload?: ApiShareResponse;
  busy: boolean;
  error?: string;
  opened?: boolean;
  confirmed?: boolean;
  confirmationBlocked?: boolean;
};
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
          options.recipients ??
          (options.tutoringId
            ? await loadShareRecipients(
                options.tutoringId,
                controller.signal,
                options.kind === 'HOMEWORK',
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
      const payload = await createShare(
        snapshot.options.kind,
        snapshot.options.sourceId,
        snapshot.selected!,
        current.controller.signal,
      );
      const message = shareMessage(
        payload,
        snapshot.options.kind,
        process.env.EXPO_PUBLIC_SHARE_ORIGIN || 'https://sudam.app',
      );
      const image = await fetch(message.content.imageUrl, {
        method: 'HEAD',
        credentials: 'omit',
        signal: current.controller.signal,
      });
      if (!image.ok || !image.headers.get('content-type')?.startsWith('image/'))
        throw new Error(
          '공유 이미지를 아직 열 수 없어요. 최신 배포가 완료된 뒤 다시 시도해 주세요.',
        );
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
      openKakaoShare(dialog.payload, dialog.options.kind);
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
      setDialog({ ...snapshot, busy: false, confirmed: true, error: undefined });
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
  const sheet = dialog && (
    <Modal transparent visible animationType="fade" onRequestClose={close}>
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: semantic.surface.scrim,
          padding: padding[24],
        }}
      >
        <ScrollView
          style={{
            width: '100%',
            maxWidth: 440,
            maxHeight: '80%',
            backgroundColor: semantic.surface.input,
            borderRadius: radius.large,
          }}
          contentContainerStyle={{ padding: padding[24], gap: gap[16] }}
        >
          <Text role="heading" style={{ fontSize: 20, fontWeight: '700' }}>
            카카오톡 공유
          </Text>
          {dialog.opened ? (
            <>
              <Text>
                {dialog.confirmed
                  ? dialog.options.kind === 'TIME_CHANGE'
                    ? '수업 시간 변경을 반영했어요.'
                    : '보냈어요 확인을 처리했어요.'
                  : '카카오톡에서 실제로 보냈다면 아래 버튼을 눌러 주세요. 공유 창을 여는 것만으로는 보냄 처리하지 않습니다.'}
              </Text>
              {dialog.error && <Text role="alert">{dialog.error}</Text>}
              {!dialog.confirmed && !dialog.confirmationBlocked && (
                <ActionButton
                  label="보냈어요"
                  loading={dialog.busy}
                  onPress={() => void confirmSent()}
                />
              )}
            </>
          ) : (
            <>
              <Text>
                받는 분마다 연결되는 링크가 달라요. 아래에서 대상 링크를 고른 뒤 카카오톡에서 같은
                받는 사람을 선택해 주세요.
              </Text>
              {dialog.recipients.map((v, i) => (
                <Pressable
                  key={v.participantId}
                  role="radio"
                  aria-checked={dialog.selected === v.participantId}
                  accessibilityLabel={recipientLabel(v, i)}
                  disabled={dialog.busy}
                  onPress={() =>
                    setDialog({
                      ...dialog,
                      selected: v.participantId,
                      payload: undefined,
                      error: undefined,
                    })
                  }
                  style={{
                    padding: padding[12],
                    borderWidth: 1,
                    borderColor:
                      dialog.selected === v.participantId
                        ? semantic.border.focused
                        : semantic.border.default,
                    borderRadius: radius.medium,
                  }}
                >
                  <Text>{recipientLabel(v, i)}</Text>
                </Pressable>
              ))}
              {dialog.payload && (
                <>
                  <Text style={{ fontWeight: '700' }}>{dialog.payload.title}</Text>
                  <Text>{dialog.payload.description}</Text>
                </>
              )}
              {dialog.error && <Text role="alert">{dialog.error}</Text>}
              {dialog.payload ? (
                <ActionButton label="카카오톡 공유 창 열기" onPress={open} />
              ) : (
                <ActionButton
                  label="공유 내용 준비하기"
                  disabled={!dialog.selected}
                  loading={dialog.busy}
                  onPress={prepare}
                />
              )}
            </>
          )}
          <ActionButton
            label={dialog.opened ? '닫기' : '공유 취소'}
            disabled={dialog.opened && dialog.busy}
            variant="secondary"
            onPress={close}
          />
        </ScrollView>
      </View>
    </Modal>
  );
  return { share, dialog: sheet };
}
