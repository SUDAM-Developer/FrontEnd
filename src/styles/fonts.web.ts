import { useEffect, useState } from 'react';
import { Asset } from 'expo-asset';
import regularFont from '../../assets/fonts/Pretendard-Regular.otf';
import mediumFont from '../../assets/fonts/Pretendard-Medium.otf';
import semiBoldFont from '../../assets/fonts/Pretendard-SemiBold.otf';
import boldFont from '../../assets/fonts/Pretendard-Bold.otf';

const faces = [
  { weight: 400, source: regularFont },
  { weight: 500, source: mediumFont },
  { weight: 600, source: semiBoldFont },
  { weight: 700, source: boldFont },
];

/** 폰트가 늦어도 화면을 막지 않도록 기다리는 최대 시간입니다. */
const WAIT_MS = 3000;

let injected = false;

/**
 * 웹은 한 이름(Pretendard)에 굵기 네 개를 묶어 등록해 fontWeight가 그대로 동작하게 합니다.
 * react-native-web의 Text·TextInput이 기본 글꼴을 직접 지정하므로 !important로 덮어씁니다.
 */
function injectFonts() {
  if (injected || typeof document === 'undefined') return;
  injected = true;
  const css = faces
    .map(
      ({ weight, source }) =>
        `@font-face{font-family:'Pretendard';font-style:normal;font-weight:${weight};font-display:swap;src:url('${Asset.fromModule(source).uri}') format('opentype');}`,
    )
    .join('');
  const style = document.createElement('style');
  style.textContent = `${css}body *,body input,body textarea{font-family:'Pretendard',-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Noto Sans KR',sans-serif !important;}`;
  document.head.appendChild(style);
}

/** 폰트를 불러왔거나 3초가 지났으면 true입니다. 실패해도 기기 기본 폰트로 진행합니다. */
export function useAppFonts() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    injectFonts();
    let done = false;
    const finish = () => {
      if (!done) setReady(true);
      done = true;
    };
    const timer = setTimeout(finish, WAIT_MS);
    Promise.all(faces.map(({ weight }) => document.fonts.load(`${weight} 16px Pretendard`)))
      .catch(() => undefined)
      .finally(() => {
        clearTimeout(timer);
        finish();
      });
    return () => clearTimeout(timer);
  }, []);
  return ready;
}
