import { View } from 'react-native';
import { ChipSelectField, TextField, TOO_LONG_MESSAGE, isTooLong } from './FormFields';
import { textbookUnits } from './textbookForm';
import type { BookInput } from './textbookForm';
export function TutoringBookFields({
  book,
  onChange,
  readonly = false,
  first = false,
}: {
  book: BookInput;
  onChange: (book: BookInput) => void;
  readonly?: boolean;
  first?: boolean;
}) {
  const progressError =
    book.progress !== '' && (!/^\d+$/.test(book.progress) || Number(book.progress) > 2147483647);
  return (
    <View style={{ gap: 20 }}>
      <TextField
        label="교재명"
        value={book.name}
        onChangeText={(name) => onChange({ ...book, name })}
        editable={!readonly}
        errorMessage={isTooLong(book.name, 20) ? TOO_LONG_MESSAGE : undefined}
        placeholder="예: 수능특강"
        inset
      />
      <ChipSelectField
        label="진도 단위"
        single
        options={textbookUnits}
        isSelected={(unit) => unit === book.unit}
        onPress={(unit) => onChange({ ...book, unit })}
        disabled={readonly}
        other={{
          visible: book.unit === '기타',
          value: book.customUnit,
          onChangeText: (customUnit) => onChange({ ...book, customUnit }),
        }}
      />
      <TextField
        label={first ? '지금 진도' : '시작 진도'}
        required={false}
        value={book.progress}
        onChangeText={(value) => onChange({ ...book, progress: value.replace(/[^0-9]/g, '') })}
        editable={!readonly}
        keyboardType="number-pad"
        maxLength={10}
        errorMessage={
          progressError ? '진도를 확인해 주세요. 입력 가능한 범위를 벗어났어요.' : undefined
        }
        placeholder="진도를 숫자로 입력해 주세요"
        helperText="교재 내용은 저장하지 않고, 이름과 진도 단위만 써요."
        inset
      />
    </View>
  );
}
