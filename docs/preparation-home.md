# T-29 준비중 홈 및 공통 그래픽

## 화면

준비중 홈은 소개 문구, 소개서 진단 상태 카드, 첫 과외 준비 4단계로 구성한다. 기존 설치 안내 배너는 이 화면에서 표시하지 않는다. 준비 단계는 `LessonStepCard`로, 진단 상태는 `IntroductionDiagnosisCard`로 재사용한다.

진단 전에는 상태 카드가 없고, 저장 후·입금 확인 중·승인 후에는 각각 다른 문구와 그래픽을 표시한다. 진행률은 중복 없이 완료한 단계 수를 사용하며 강조 단계는 별도로 전달할 수 있다. 승인 여부만으로 학생·커리큘럼·과외 생성 단계를 완료 처리하지 않는다.

## 현재 연결 범위

GET /api/v1/onboarding으로 서버의 완료 수·추천 단계·설명·소개서 진단·가격·탭 잠금을 사용합니다. 준비 카드가 null이면 임의로 생성하지 않습니다. 숨길 수 있는 카드에만 닫기 버튼을 제공하고 PATCH /api/v1/onboarding의 성공 응답 후 다시 조회합니다. 실패하면 카드와 오류 안내를 유지합니다.

실제 MainNavigation에도 서버 tabsLocked를 연결했습니다. 준비 상태를 확인하는 중에는 홈 외 탭 선택을 잠시 막습니다. 리포트·청구가 없다는 이유로 잠금을 추정하지 않습니다. 아직 실제 데이터 화면이 없는 소개서·커리큘럼 대상은 연결 준비 안내를 유지하며 개발용 목데이터로 이동시키지 않습니다.

`LockedContent`는 결제 전 영역의 표시 컴포넌트다. 브라우저에서는 흐림 효과를 적용하고 접근성 트리에서 내부 내용을 제외한다. 실제 유료 전문을 숨기는 보안 기능은 아니며, 승인 전 전문은 서버가 제공하지 않아야 한다. 미리보기에는 실제 전문을 넣지 않는다.

## 미리보기

- `/dev/preparation-home?state=initial`: 진단 전, 0/4
- `state=saved`: 진단 저장 후, 1/4
- `state=pending`: 입금 확인 중, 1/4
- `state=approved`: 승인 후, 1/4
- `state=step2`: 2/4
- `state=step3`: 3/4
- `controls=1`: 상태 전환 버튼 표시

검토용 경로는 `CAN_PREVIEW`가 허용하는 개발·검토용 빌드에서만 열린다. 이름·과목·이용권 날짜·가격 등 시안 예시는 미리보기 확인용이며, API 연결 전 실제 사용자 상태로 저장하지 않는다. 각 버튼은 확인용 안내를 표시하고 결제·승인·단계 완료를 실행하지 않는다.

## 공통 썸네일과 그래픽

- `NotificationThumbnail`: dayoff, homework, invite, report
- `AppGraphic`: finished, check, caution, calendar, link, nothingFound, payment, variant2, waiting
- 전달 파일의 `calender`는 코드에서 `calendar`로 통일했다. `type=Variant2`는 `variant2`, `type=waiting`은 `waiting`으로 등록했다.
- 원본 SVG와 PNG 표시본을 함께 보관한다. PNG는 원본의 필터·블러가 플랫폼별로 깨지는 것을 피하기 위해 사용한다.
- 진단 저장·승인 대기·입금 승인 카드, 홈 빈 화면, 기존 IncomeGraphic에 적용했다.
- PushBanner와 알림 큐는 선택적인 thumbnail 속성을 전달한다. 지정하지 않으면 기존 기본 아이콘을 유지한다.
- `/dev/components`에서 전체 그래픽을 보고 썸네일을 눌러 알림 배너에 표시할 수 있다. 실제 알림 API는 연결하지 않았다.
