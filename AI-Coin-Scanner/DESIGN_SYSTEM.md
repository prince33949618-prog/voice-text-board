# 디자인 시스템

금융 자산 관리 서비스의 신뢰감 + 보물찾기의 즐거움. 모바일 한 손 조작 우선.

## 컬러 토큰 (`src/app/globals.css` `@theme`)
| 토큰 | 값 | 용도 |
|------|----|------|
| `navy` | `#101C2E` | 기본 텍스트, 주 버튼, 희귀 결과 카드 배경 |
| `gold` | `#D4AF37` | 희귀 동전, 핵심 CTA, 금액 강조 |
| `ivory` | `#F7F5EF` | 페이지 배경 |
| `emerald` | `#16865B` | 긍정 상태, B 등급 배지 |
| `danger` | `#E45454` | 경고, 판독 실패, 가상 데이터 표시 |

희귀도 배지: S 골드+광채 · A 골드 · B 에메랄드 · C 블루 · D 실버 (`RARITY_TONE`).

## 타이포그래피
- Pretendard Variable (CDN), 숫자는 `tnum`.
- 예상 금액 34px ExtraBold. 금액이 화면에서 가장 큰 요소.

## 컴포넌트 클래스
`card`, `btn-primary`, `btn-gold`, `btn-ghost`, `chip`(aria-pressed 로 선택 상태), `label`.
터치 영역 최소 48px(`min-h-12`), 하단 내비 중앙 감정 버튼 64px.

## 모션 (PRD 8장)
| 상황 | 클래스 | 효과음 (`sound.client.ts`) |
|------|--------|---------|
| 분석 | `anim-scan`, `anim-spin` | scan |
| 희귀 발견 | `anim-ring`, `anim-shine` (신뢰도 ≥ 0.92일 때만) | rare / special(S) |
| 금액 표시 | `CountUp` | – |
| 판독 실패 | 빨간 테두리 | fail |
| 보관함 저장 | 토스트 | save |

`prefers-reduced-motion` 및 앱 설정 "모션 최소화"/"효과음" 토글 지원. 효과음은 음원 확보 전까지 WebAudio 합성.

## 이미지 원칙
감정·도감용 동전 이미지는 **실물 사진만** 사용. 현재 `CoinArt`는 임시 일러스트이며 화면에 "실물 사진 등록 전" 표기.
