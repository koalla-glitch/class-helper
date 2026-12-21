# 영어유치원 교사 도우미 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** 6개 교실 도구를 담은 개인용 오프라인 PWA.
**Architecture:** 순수 로직은 `logic.js`(브라우저 전역 `Logic` + Node `module.exports`), 화면은 `app.js`, 마크업·스타일은 `index.html`. 저장은 localStorage 키 `kteach.v1` 하나.
**Tech Stack:** 바닐라 HTML/CSS/JS, Web Speech API, Service Worker, 테스트는 `node --test`.
**Spec:** `docs/design.md`

## Global Constraints
- 외부 네트워크 요청 없음 (폰트·CDN 포함). 데이터는 localStorage에만.
- 버튼 최소 높이 64px, 본문 글씨 최소 20px (TV에서 보이도록).
- 화면 문구: 교사용 메뉴는 한국어, 아이들이 보는 화면은 영어.

## Review Focus
- 명단이 비어 있을 때 Who's Next / Sticker Board → 안내 문구, 오류 없음.
- 명단 1명일 때 뽑기 → 매번 그 아이, 무한 루프 없음.
- 명단에서 아이를 지운 뒤 스티커 데이터 → 남은 아이만 표시.
- localStorage 값이 깨졌을 때 → 기본값으로 시작.
- 알림장에 아이 이름이 없을 때 → "Your child"/"아이"로 대체.

---

### Task 1: 로직 (logic.js) + 테스트
**Files:** Create `logic.js`, `tests/logic.test.js`
**Produces:**
- `loadState(raw: string|null) -> State` (깨진 JSON → `defaultState()`)
- `defaultState() -> {roster: string[], picked: string[], stickers: {[name]: number}, goal: 10, words: string[]}`
- `pickNext(roster, picked, rand=Math.random) -> {name: string|null, picked: string[]}` — 남은 아이 중 무작위, 다 뽑히면 picked 초기화 후 뽑음
- `addSticker(stickers, name, goal) -> {stickers, reachedGoal: boolean}`
- `pruneStickers(stickers, roster) -> stickers`
- `circleSentence(date: Date, weather: string, feeling: string) -> string` 예: `"Today is Monday, December 21. It is sunny. I feel happy."`
- `makeNote({name, activities: string[], moods: string[]}) -> {ko: string, en: string}`
- `formatTime(sec: number) -> "M:SS"`

- [ ] 테스트 작성(위 Review Focus 5개 포함), `node --test tests` FAIL 확인
- [ ] 구현, `node --test tests` PASS 확인

### Task 2: 화면 (index.html, app.js)
**Consumes:** Task 1 전부. 홈 6버튼 그리드 → 각 화면, 상단 "← Home". 설정(⚙️)에서 명단·단어·목표 편집.
- [ ] 구현 후 브라우저에서 6개 화면 + 설정을 실제로 눌러 확인, 콘솔 오류 0

### Task 3: PWA (manifest.json, sw.js, icon.svg)
- [ ] 캐시 우선 service worker, 등록 확인
