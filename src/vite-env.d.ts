interface ImportMetaEnv {
  /** 'true'이면 실제 서버 대신 가짜 데이터를 쓴다. */
  readonly VITE_USE_MOCK?: string
  /** 백엔드 주소. 비워 두면 화면과 같은 주소로 요청한다. */
  readonly VITE_API_BASE_URL?: string
}
