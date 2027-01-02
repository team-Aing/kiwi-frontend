# Kiwi-frontend

교내 AI API 중계 서버 [Kiwi-backend](https://github.com/team-Aing/Kiwi-backend)의 관리자(교사) 화면입니다.

## 실행 방법

[Node.js](https://nodejs.org) 22.22 이상이 필요합니다.

```bash
npm install
npm run dev
```

http://localhost:5173 을 엽니다. 처음에는 백엔드 없이 **가짜 데이터**로 동작합니다. 연습용 계정은 `teacher` / `kiwi`입니다.

| 명령 | 설명 |
| --- | --- |
| `npm test` | 테스트 |
| `npm run lint` | 코드 검사 |
| `npm run build` | 배포용 파일을 `dist/`에 생성 (가짜 데이터는 빠짐) |

## 실제 백엔드에 연결하기

`.env.development.local` 파일을 만들고 `npm run dev`를 다시 실행합니다.

```bash
VITE_USE_MOCK=false
BACKEND_URL=http://127.0.0.1:8000
```

개발 중에는 Vite가 `/admin`, `/v1` 요청을 `BACKEND_URL`로 넘기므로 CORS 설정이 필요 없습니다.

배포할 때 화면과 백엔드의 주소가 다르면 빌드할 때 `VITE_API_BASE_URL`에 백엔드 주소를 넣고, 백엔드에 CORS 설정을 추가해야 합니다. 웹 서버는 없는 경로에 `index.html`을 돌려주도록 설정합니다.

`VITE_`로 시작하는 값은 누구나 볼 수 있는 파일에 들어가므로 비밀 값을 넣지 않습니다.

## 진행 상황

- [x] 관리자 로그인
- [x] 가상 키 목록·발급·수정·회수
- [ ] 회사별 크레딧 현황·충전
- [ ] 키별·일별 사용량
- [ ] 모델 단가
- [ ] 학생용 사용량 페이지 (선택)

## 폴더 구조

| 위치 | 내용 |
| --- | --- |
| `src/api/` | 백엔드 호출. 형식은 `types.ts`, 가짜 서버는 `mock.ts` |
| `src/auth/` | 로그인 토큰 보관과 만료 처리 |
| `src/components/` | 여러 화면이 함께 쓰는 부품 |
| `src/pages/` | 화면 |

지원 모델이 늘어나면 `src/pages/keys/keyForm.ts`의 `MODELS`에 추가합니다.
