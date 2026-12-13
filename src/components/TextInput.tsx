import './inputAutofill';
import { useState } from 'react';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { TextInput as RNTextInput, StyleSheet, Text, View } from 'react-native';
import type { TextInputProps as RNTextInputProps } from 'react-native';
import { semantic } from '@/styles/colors';
import { gap, lineWeight, padding, radius } from '@/styles/measurement';
import { fontSize, fontWeight, letterSpacing, lineHeight } from '@/styles/typography';

export type TextInputProps = Omit<RNTextInputProps, 'style' | 'placeholderTextColor'> & {
  ref?: Ref<ComponentRef<typeof RNTextInput>>;
  /** 입력 아래에 표시하는 보조 문구 */
  helperText?: string;
  /** 값이 있으면 오류 상태로 표시하고 helperText 대신 보여 줍니다. */
  errorMessage?: string;
  /** 입력 오른쪽에 붙는 요소 (타이머, 지우기 버튼 등) */
  trailing?: ReactNode;
  /** 글자와 보조 문구의 좌우 여백을 최신 시안(16·8)에 맞춥니다. */
  inset?: boolean;
};

export function TextInput({
  helperText,
  errorMessage,
  trailing,
  inset = false,
  value,
  onFocus,
  onBlur,
  onContentSizeChange,
  ...props
}: TextInputProps) {
  const [focused, setFocused] = useState(false);
  // 여러 줄 입력은 내용 높이만큼 늘어납니다. (웹 textarea는 기본 2줄로 잘립니다)
  const [contentHeight, setContentHeight] = useState<number>();
  const error = Boolean(errorMessage);
  const filled = Boolean(value);
  const message = errorMessage ?? helperText;

  return (
    <View style={s.root}>
      <View
        style={[
          s.box,
          inset && s.boxInset,
          filled && !focused && s.boxFilled,
          focused && s.boxFocused,
          error && s.boxError,
        ]}
      >
        <RNTextInput
          {...props}
          value={value}
          aria-invalid={error}
          placeholderTextColor={semantic.text.default.weak}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          onContentSizeChange={(e) => {
            if (props.multiline) setContentHeight(e.nativeEvent.contentSize.height);
            onContentSizeChange?.(e);
          }}
          style={[
            s.input,
            props.multiline && contentHeight !== undefined && { height: contentHeight },
            error && s.inputError,
          ]}
        />
        {trailing}
      </View>
      {message ? (
        <Text style={[s.message, inset && s.messageInset, error && s.messageError]}>{message}</Text>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  root: { width: '100%', gap: gap[4] },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: padding[16],
    paddingHorizontal: padding[12],
    borderRadius: radius.small,
    borderWidth: lineWeight.regular,
    borderColor: semantic.border.default,
    backgroundColor: semantic.surface.input,
  },
  boxInset: { paddingHorizontal: padding[16] },
  boxFilled: { backgroundColor: semantic.surface.subtle },
  boxFocused: { borderColor: semantic.border.focused },
  boxError: { borderColor: semantic.border.warning, backgroundColor: semantic.surface.input },
  input: {
    flex: 1,
    padding: 0,
    fontSize: fontSize[13],
    lineHeight: lineHeight[13],
    fontWeight: fontWeight.medium,
    letterSpacing: letterSpacing.none,
    color: semantic.text.default.normal,
    // 웹 기본 포커스 테두리를 숨기고 상자 테두리로 포커스를 표시합니다.
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
  inputError: { color: semantic.text.feedback.warning },
  message: {
    fontSize: fontSize[12],
    lineHeight: lineHeight[12],
    fontWeight: fontWeight.regular,
    letterSpacing: letterSpacing.none,
    color: semantic.text.default.weak,
  },
  messageInset: { paddingHorizontal: padding[8] },
  messageError: { color: semantic.text.feedback.warning },
});
