# 웹 게임 3종 통합 앱 설계서

## 1. 목표

`Echo Drift`, `Signal Garden`, `Orbit Salvage` 세 게임을 **하나의 웹 애플리케이션** 안에서 선택·플레이할 수 있도록 구현한다.

- 하나의 공통 앱 셸(메뉴, 설정, 저장, 결과 화면)을 사용한다.
- 각 게임은 독립 모듈로 분리한다.
- 2D 게임은 Phaser, 3D 게임은 three.js를 사용한다.
- `game-dev-agent-skills`의 엔진/장르/디시플린 스킬 조합을 활용한다.

---

## 2. 게임 개요

### 2.1 Echo Drift
- **장르**: 2D 플랫포머 + 시간 잔상 퍼즐
- **핵심 루프**: 플레이어의 이전 움직임이 잔상 캐릭터로 남아 스위치/발판/문을 조작
- **엔진**: Phaser 4
- **주요 스킬**: `phaser-core`, `platformer`, `game-feel`, `camera-systems`, `procedural-gen`, `level-design`

### 2.2 Signal Garden
- **장르**: 오디오/비주얼 퍼즐
- **핵심 루프**: 주파수와 리듬을 배치해 식물 성장을 조절하고 퍼즐을 해결
- **엔진**: Phaser 4 또는 PixiJS 8 + Web Audio API
- **주요 스킬**: `phaser-core` 또는 `pixijs-rendering`, `audio-design`, `shader-programming`, `game-ui-ux`

### 2.3 Orbit Salvage
- **장르**: 3D 우주 인양 시뮬레이션
- **핵심 루프**: 무중력에서 파편을 인양하고 회전/관성/충돌을 관리해 스테이션으로 운반
- **엔진**: three.js r187
- **주요 스킬**: `threejs-scene-setup`, `threejs-gltf-loading`, `threejs-materials-lighting`, `physics-tuning`, `game-ui-ux`, `performance-optimization`

---

## 3. 기술 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 프레임워크 | Vite + TypeScript | 빠른 개발, 정적 배포 용이 |
| 2D 렌더링 | Phaser 4 | 씬/스프라이트/입력 관리 |
| 3D 렌더링 | three.js r187 | WebGL/WebGPU 씬 구성 |
| 오디오 | Web Audio API | 주파수/리듬 기반 인터랙션 |
| 상태 관리 | Zustand 또는 자체 Store | 게임 간 전환과 설정 관리 |
| 저장 | localStorage / IndexedDB | 설정, 진행도, 최고 기록 |
| 테스트 | Vitest + Playwright | 규칙/렌더링/E2E 검증 |

---

## 4. 전체 아키텍처

```text
src/
  main.ts
  app/
    AppShell.ts
    Router.ts
    SettingsStore.ts
    SaveStore.ts
  scenes/
    MainMenuScene.ts
    SettingsScene.ts
    ResultScene.ts
  games/
    echo-drift/
      EchoDriftScene.ts
      EchoDriftRules.ts
      EchoDriftAI.ts
      EchoDriftLevelGenerator.ts
    signal-garden/
      SignalGardenScene.ts
      SignalGardenAudio.ts
      SignalGardenPuzzle.ts
    orbit-salvage/
      OrbitSalvageScene.ts
      OrbitSalvagePhysics.ts
      OrbitSalvageControls.ts
  shared/
    BoardRenderer2D.ts
    HUD.ts
    Button.ts
    Modal.ts
  assets/
    echo-drift/
    signal-garden/
    orbit-salvage/
```

### 4.1 공통 앱 셸
- 게임 선택 메뉴
- 설정(음량, 그래픽, 조작)
- 저장/불러오기
- 결과 화면
- 일시정지/재시작/메뉴 복귀

### 4.2 게임 모듈 인터페이스
```ts
export interface GameModule {
  readonly id: 'echo-drift' | 'signal-garden' | 'orbit-salvage';
  readonly title: string;
  createScene(context: GameContext): Phaser.Scene | ThreeSceneWrapper;
  dispose(): void;
}
```

---

## 5. 게임별 설계

### 5.1 Echo Drift

#### 핵심 메커니즘
- 플레이어 이동 기록을 저장한다.
- 일정 시간 후 이전 움직임이 “잔상 캐릭터”로 재생된다.
- 잔상은 스위치, 발판, 문을 조작할 수 있다.
- 플레이어와 잔상이 협력해야 퍼즐을 해결한다.

#### 보드/레벨
- 2D 타일 기반 레벨
- 절차 생성 또는 수작업 레벨
- 체크포인트와 되돌리기 지원

#### AI
- 기본은 퍼즐 게임이므로 복잡한 AI 불필요
- 선택적으로 힌트 시스템: 가능한 경로/잔상 타이밍 제안

#### 활용 스킬
- `phaser-core`: 씬, 스프라이트, 입력
- `platformer`: 점프 감각, coyote time, jump buffer
- `game-feel`: 화면 흔들림, 착지 효과
- `camera-systems`: 부드러운 카메라 추적
- `procedural-gen`: 레벨 변형/시드 기반 스테이지

---

### 5.2 Signal Garden

#### 핵심 메커니즘
- 플레이어는 주파수 노드를 배치한다.
- 각 노드는 특정 음높이/리듬을 발생시킨다.
- 식물은 특정 주파수 조합에 반응해 성장한다.
- 목표 패턴을 만들면 퍼즐 클리어.

#### 오디오 설계
- Web Audio API `OscillatorNode`, `GainNode`, `AnalyserNode` 사용
- 주파수/리듬/볼륨을 조절 가능
- 시각적으로 파형과 성장 상태 표시

#### 퍼즐 설계
- 목표: 특정 식물 높이/색상/개수 달성
- 제한: 노드 개수, 에너지, 시간
- 힌트: 정답 주파수 범위 시각화

#### 활용 스킬
- `phaser-core` 또는 `pixijs-rendering`: UI/노드 배치
- `audio-design`: 주파수, 리듬, 믹싱
- `shader-programming`: 파형/성장 이펙트
- `game-ui-ux`: 노드 패널, 슬라이더, 피드백

---

### 5.3 Orbit Salvage

#### 핵심 메커니즘
- 플레이어는 우주선/로봇 팔을 조작한다.
- 파편에 접근해 포획한다.
- 무중력 관성과 회전을 관리해야 한다.
- 파편을 스테이션 도킹 포인트로 운반한다.

#### 물리 설계
- 간단한 커스텀 물리 또는 `cannon-es`/`rapier` 사용
- 선형/각속도, 감쇠, 충돌 처리
- 파편 질량과 관성 차이 반영

#### 카메라/조작
- 3인칭 또는 자유 카메라
- 마우스/키보드/게임패드 지원
- 가까운 파편 하이라이트

#### 활용 스킬
- `threejs-scene-setup`: 씬, 카메라, 렌더러
- `threejs-gltf-loading`: 우주선/파편/스테이션 모델
- `threejs-materials-lighting`: 금속/우주 환경/조명
- `physics-tuning`: 관성, 충돌, 감쇠
- `performance-optimization`: 파편 수가 많을 때 최적화

---

## 6. UI/UX 설계

### 6.1 메인 메뉴
- 게임 선택 카드 3개
- 각 게임별 난이도/모드 선택
- 설정 버튼
- 진행도/최고 기록 표시

### 6.2 공통 HUD
- 현재 게임명
- 점수/시간/목표
- 일시정지 버튼
- 설정/메뉴 버튼

### 6.3 결과 화면
- 클리어/실패
- 점수, 시간, 시도 횟수
- 다시하기 / 메뉴로

### 6.4 반응형
- 2D 게임: 보드/레벨을 화면 중앙에 맞춤
- 3D 게임: 캔버스를 전체 화면에 맞춤
- 모바일에서는 가상 조이스틱/버튼 제공

---

## 7. 저장 설계

localStorage / IndexedDB 키:
- `trio.settings`: 음량, 그래픽, 조작 방식
- `trio.progress.echoDrift`: 클리어 스테이지, 최고 시간
- `trio.progress.signalGarden`: 클리어 퍼즐, 최고 점수
- `trio.progress.orbitSalvage`: 인양 기록, 최고 점수
- `trio.lastGame`: 마지막 플레이 게임

---

## 8. 테스트 계획

### 단위 테스트
- Echo Drift: 잔상 재생 타이밍, 스위치 활성화
- Signal Garden: 주파수-성장 매핑, 퍼즐 클리어 조건
- Orbit Salvage: 포획/도킹/충돌 처리

### 렌더링 테스트
- Phaser 씬 전환
- three.js 씬 로딩
- 오디오 노드 연결

### E2E 테스트
- 메뉴 -> 게임 선택 -> 플레이 -> 결과 -> 재시작
- 모바일 화면에서 조작 가능

---

## 9. 구현 순서

1. Vite + TypeScript 프로젝트 생성
2. 공통 AppShell, Router, SettingsStore 구현
3. Echo Drift MVP
   - 플레이어 이동
   - 잔상 재생
   - 스위치/문 퍼즐
4. Signal Garden MVP
   - 주파수 노드 배치
   - 식물 성장
   - 퍼즐 클리어
5. Orbit Salvage MVP
   - 3D 씬 구성
   - 파편 포획/도킹
   - 카메라/조작
6. 공통 HUD, 결과 화면, 저장 기능 연결
7. 난이도/콘텐츠 확장
8. 성능 최적화 및 버그 수정

---

## 10. 확장 계획

- Echo Drift: 절차 생성 레벨, 타임어택 모드
- Signal Garden: 사용자 생성 퍼즐, 사운드 팩
- Orbit Salvage: 업그레이드, 랜덤 파편 필드, 리더보드
- 공통: 온라인 리더보드, 계정 연동, 공유 기능

---

## 11. 리스크 및 대응

| 리스크 | 대응 |
|---|---|
| 3D 성능 저하 | 파편 수 제한, LOD, 인스턴싱 |
| 오디오 브라우저 호환성 | Web Audio fallback, 음소거 옵션 |
| 게임 간 UX 불일치 | 공통 HUD/버튼/결과 화면 사용 |
| 잔상 메커니즘 복잡도 | 초기 레벨은 단일 잔상부터 시작 |

---

## 12. 완료 기준

- 3개 게임 모두 메뉴에서 선택 가능
- 각 게임 MVP 플레이 가능
- 공통 설정/저장/결과 화면 동작
- 모바일/데스크톱 레이아웃 정상
- 핵심 규칙 단위 테스트 통과