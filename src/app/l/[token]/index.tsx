import { Text, View } from 'react-native';
/** 근황·숙제는 메시지 본문으로 전달되며 이 화면에서 개인정보를 조회하지 않습니다. */
export default function LinkMessageHome() {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        gap: 16,
        backgroundColor: '#fff',
      }}
    >
      <Text role="heading" style={{ fontSize: 22, fontWeight: '700' }}>
        수담 수업 안내
      </Text>
      <Text>오늘 근황과 다음 숙제는 받은 카카오톡 메시지에서 확인해 주세요.</Text>
      <Text>수업 계획서와 초대 수락 화면은 준비 중입니다.</Text>
    </View>
  );
}
