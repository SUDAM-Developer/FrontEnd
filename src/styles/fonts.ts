import { useFonts } from 'expo-font';
import { nativeFontFamily } from './fontNames';
import regularFont from '../../assets/fonts/Pretendard-Regular.otf';
import mediumFont from '../../assets/fonts/Pretendard-Medium.otf';
import semiBoldFont from '../../assets/fonts/Pretendard-SemiBold.otf';
import boldFont from '../../assets/fonts/Pretendard-Bold.otf';

/** 폰트를 불러왔거나 실패했으면 true입니다. 실패하면 기기 기본 폰트로 계속 진행합니다. */
export function useAppFonts() {
  const [loaded, error] = useFonts({
    [nativeFontFamily.regular]: regularFont,
    [nativeFontFamily.medium]: mediumFont,
    [nativeFontFamily.semiBold]: semiBoldFont,
    [nativeFontFamily.bold]: boldFont,
  });
  return loaded || error !== null;
}
