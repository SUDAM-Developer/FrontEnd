# Pretendard 폰트

- 파일: `assets/fonts/Pretendard-{Regular,Medium,SemiBold,Bold}.otf` (v1.3.9, SIL OFL, 라이선스는 같은 폴더의 `LICENSE.txt`)
- 웹: `src/styles/fonts.web.ts`가 `Pretendard` 한 이름에 굵기 400·500·600·700을 묶어 등록하고, react-native-web이 기본 글꼴을 직접 지정하므로 `body *`에 `!important`로 적용합니다. `fontWeight`는 그대로 쓰면 됩니다.
- 앱(iOS·Android): `src/styles/fonts.ts`가 `expo-font`로 굵기별 이름(`Pretendard-Bold` 등)을 등록합니다. `typography` 토큰은 앱에서 `fontWeight` 대신 `fontFamily`를 사용합니다. 토큰을 거치지 않고 `fontWeight: '700'`을 직접 쓴 곳은 앱에서 기기 기본 폰트로 나옵니다. 새 스타일은 `typography` 토큰을 사용합니다.
- 루트 레이아웃(`src/app/_layout.tsx`)은 폰트를 불러오기 전에는 화면을 그리지 않습니다. 웹은 3초가 지나면 기기 기본 폰트로 진행하고, 앱은 로딩에 실패해도 진행합니다.
