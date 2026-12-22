# 포트폴리오 경력 Q&A

`npm ci` 후 `npm run build`, `npm start`로 실행합니다. 기본 주소는 `http://127.0.0.1:3100/#portfolio-qa`입니다.

공개 포트폴리오 문단은 [portfolio-documents.ts](src/portfolio-documents.ts)에서 관리합니다. 공개 승인된 문단만 추가하고 `href`에는 페이지 내 출처 앵커를 지정합니다.

- 기본 설정에서는 키워드로 관련 공개 자료를 표시합니다.
- `OPENAI_API_KEY`가 있으면 검색한 문단을 바탕으로 답변을 생성합니다. `PORTFOLIO_OPENAI_MODEL`로 답변 모델을 지정할 수 있습니다.
- 벡터 검색을 사용하려면 pgvector를 사용할 수 있는 PostgreSQL을 준비하고, 서버 환경에 `PORTFOLIO_DATABASE_URL`과 `OPENAI_API_KEY`를 설정합니다. 빌드 후 `npm run rag:index`를 실행하고 앱을 시작합니다. 색인 계정은 스키마에 테이블을 만들고 색인 테이블을 읽고 쓸 권한이 필요합니다. `vector` 확장은 색인 계정에서 설치하거나 데이터베이스 관리자가 미리 설치할 수 있습니다. 앱 계정에는 색인 테이블 읽기 권한을 부여합니다.
- 공개 자료 변경 시 다시 빌드한 뒤 `npm run rag:index`를 실행합니다. 앱은 실행 중인 문서 버전과 일치하는 벡터만 조회합니다. 벡터 검색 장애 시 키워드 결과를 사용합니다.

`npm run rag:eval`로 검색, 출처 검증, 생성 오류 시 동작을 검사합니다. 임시 pgvector 데이터베이스 주소를 `PORTFOLIO_TEST_DATABASE_URL`로 전달하면 실제 색인과 검색도 검사합니다. 테스트의 임베딩과 생성 응답에는 고정 데이터를 사용합니다.
