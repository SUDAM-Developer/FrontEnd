/** 예시 데이터와 개발 화면은 로컬 개발 빌드에서만 허용합니다. */
export const IS_TEAM_REVIEW = process.env.EXPO_PUBLIC_TEAM_REVIEW === 'true';
export const CAN_PREVIEW = __DEV__;
