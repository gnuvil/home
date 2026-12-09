# 그누빌 홈페이지

동아리 그누빌의 공식 홈페이지입니다.

함께 만들고 함께 배우는 동아리 — 소개, 활동, 서버 상태, 가입 안내를 한 페이지에 담았습니다.

👉 [gnuvil.org](https://gnuvil.org)

## 수정할 때

- AI 결과물(LLM 화면, 생성 이미지, 3D 모델)과 동아리방 사진은 `assets/showcase.json`만 고치면 됩니다.
- `style.css`, `script.js`, `model.js`를 고쳤다면 커밋 전에 `python scripts/stamp-assets.py`를 실행하세요. `index.html`의 파일 주소에 내용 기준 버전(`?v=...`)이 붙어서, Cloudflare나 브라우저에 남은 예전 파일 대신 새 파일을 받아 갑니다.
- 배포는 서버의 웹 폴더에서 `git pull --ff-only` 입니다.
