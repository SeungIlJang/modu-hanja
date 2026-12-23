# Android AAB 빌드 안내 (다른 PC의 빌드 에이전트용)

이 문서는 Android SDK가 있는 PC에서 Play 스토어용 AAB를 만드는 에이전트에게 주는 작업 지시서다. 위에서부터 순서대로 하고, 끝나면 맨 아래 "보고할 내용"대로 알려 준다.

## 앱 정보

| 항목 | 값 |
|---|---|
| 저장소 | https://github.com/SeungIlJang/modu-hanja (`main`) |
| 패키지(applicationId) | `com.moduseries.hanja` — **바꾸지 않는다** |
| 앱 이름 | 모두의 한자놀이 |
| 버전 | `versionCode 1`, `versionName "0.1.0"` (`android/app/build.gradle`) |
| SDK | minSdk 24, compileSdk 36, targetSdk 36 |
| 구성 | Vue 3 + Vite 웹 화면을 Capacitor 8로 감싼 앱. 플러그인은 `@capgo/capacitor-updater` 하나(라이브 업데이트) |
| 웹 버전 | https://seungiljang.github.io/modu-hanja/ |
| 개인정보처리방침 | https://seungiljang.github.io/modu-hanja/privacy.html |

## 지켜야 할 것

- 이 저장소 밖의 다른 프로젝트 폴더는 읽기만 하고 고치지 않는다.
- 서명 키(`*.jks`)와 `android/keystore.properties`는 **절대 커밋하거나 어디에도 올리지 않는다**(이미 .gitignore에 있음). 비밀번호를 채팅·로그·파일에 남기지 않는다.
- 키 비밀번호는 사용자가 직접 정해서 입력한다. 에이전트가 정하거나 대신 입력하지 않는다.
- Play Console 업로드와 출시는 사용자가 직접 한다. 에이전트는 AAB 파일까지만 만든다.
- `applicationId`, 앱 이름, 웹 소스(`src/`)는 바꾸지 않는다. 빌드를 위해 고쳐야 하는 것이 생기면 고치기 전에 사용자에게 무엇을 왜 고치는지 알린다.
- 확인하지 못한 것은 숨기지 말고 보고한다.

## 1. 준비물

| 도구 | 버전 | 확인 |
|---|---|---|
| Node.js | 22.12 이상 (또는 20.19 이상) | `node -v` |
| JDK | 21 | `java -version` (Android Studio에 든 JBR 21도 됨) |
| Android SDK | Platform 36, Build-Tools 36.x | Android Studio → SDK Manager |
| Git | 아무 버전 | `git --version` |

`ANDROID_HOME`(또는 `android/local.properties`의 `sdk.dir`)이 SDK 폴더를 가리켜야 한다. Android Studio로 `android/` 폴더를 한 번 열면 `local.properties`가 자동으로 생긴다.

## 2. 받기와 검사

```
git clone https://github.com/SeungIlJang/modu-hanja.git
cd modu-hanja
npm ci
npm test
```

이미 받은 적이 있으면 `git clone` 대신 그 폴더에서 `git pull`을 하고 `npm ci`부터 다시 한다.

`npm test`는 모두 통과해야 한다(2026-12-23 기준 81개. 그 뒤 테스트가 늘면 수가 더 많을 수 있다). 하나라도 실패하면 빌드하지 말고 실패 내용을 보고한다.

## 3. 웹 화면을 앱에 넣기

```
npm run app:sync
```

`vite build`로 `dist/`를 만들고 `npx cap sync`로 `android/app/src/main/assets/public/`에 복사한다. 이 폴더와 `assets/capacitor.config.json`은 저장소에 없고 이 명령으로 생긴다. **소스를 새로 받을 때마다 다시 실행한다.**

## 4. 서명 키 (처음 한 번)

Play에 올리는 AAB는 업로드 키로 서명해야 한다. 키가 이미 있으면 그 키를 쓴다(사용자에게 위치를 묻는다). 없으면 사용자와 함께 새로 만든다.

```
mkdir android/keys
keytool -genkeypair -v -keystore android/keys/modu-hanja-release.jks -alias modu-hanja -keyalg RSA -keysize 2048 -validity 10000
```

- 비밀번호와 이름(CN 등) 질문은 **사용자가 직접 입력**한다.
- 그다음 `android/keystore.properties.example`을 `android/keystore.properties`로 복사하고, 사용자가 비밀번호 두 칸을 채운다.
- 키 파일과 비밀번호는 저장소 밖(외장 저장소, 비밀번호 관리자 등)에 따로 백업하라고 사용자에게 알린다. 잃으면 업로드 키 재설정 절차를 밟아야 한다.
- Play Console의 "Play 앱 서명"을 쓰면 이 키는 업로드 키가 되고, 실제 배포 서명은 Google이 한다(권장).

`keystore.properties`가 없으면 `bundleRelease`는 일부러 오류를 내고 멈춘다("android/keystore.properties가 없습니다").

## 5. AAB 만들기

Windows:
```
cd android
gradlew.bat bundleRelease
```

macOS/Linux:
```
cd android
./gradlew bundleRelease
```

결과: `android/app/build/outputs/bundle/release/app-release.aab`

서명 확인:
```
keytool -printcert -jarfile app/build/outputs/bundle/release/app-release.aab
```
인증서 소유자와 SHA-256 지문이 나오면 서명된 것이다(지문은 보고에 적는다. 비밀이 아니다).

Android Studio를 쓰면 Build → Generate Signed App Bundle로 같은 결과를 낼 수 있다.

## 6. 기기에서 확인 (가능하면)

AAB는 바로 설치할 수 없으므로 같은 코드로 디버그 APK를 만들어 실제 기기나 에뮬레이터에서 본다.

```
cd android
gradlew.bat assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

확인할 것:

| # | 확인 | 기대 |
|---|---|---|
| 1 | 앱 아이콘·이름 | 한지색 바탕에 먹색 字, 오른쪽 아래 붉은 級 도장. 이름 "모두의 한자놀이" |
| 2 | 실행 화면 | 스플래시 후 "급수놀이" 첫 화면, 아래 탭 4개(놀이·완전암기·실전·기록) |
| 3 | 한자 글꼴 | 한자가 네모(□)나 다른 글꼴로 깨지지 않음 |
| 4 | 한자 놀이 한 판 | 문제·정답 표시·결과 화면까지 진행 |
| 5 | 실전 테스트 9급 | 시작 → 몇 문제 풀기 → 제출 → 채점 결과 |
| 6 | 기록 | 방금 푼 기록이 보임. 앱을 완전히 껐다 켜도 남아 있음 |
| 7 | 뒤로 가기 버튼 | 하위 화면에서 누르면 앞 화면으로, 첫 화면에서 누르면 앱이 닫힘(이상하면 보고) |
| 8 | 비행기 모드 | 인터넷 없이도 놀이·시험이 됨 |
| 9 | 라이브 업데이트 | 인터넷 연결 상태에서 설정 화면 맨 아래 버전 줄을 확인. "최신 버전이에요", "새 버전 받는 중", "다음에 열 때 새 버전으로 바뀌어요" 중 하나면 정상. "업데이트 실패"나 "~하지 못했어요" 같은 문구면 그대로 보고 |
| 10 | 한자 놀이의 완전암기 버튼 | 문제 화면 오른쪽 위 도장 "완전암기" 버튼을 누르면 도장 알림이 뜨고 2초 뒤 다음 문제로 넘어감. 그 안에 "되돌리기"를 누르면 취소됨 |
| 11 | 어휘 놀이의 완전암기 버튼 | 같은 버튼이 있고, 보낸 낱말은 어휘 놀이 설정 화면 맨 아래 "완전암기한 낱말"에서 꺼낼 수 있음 |
| 12 | 게임 6종 | 첫 화면 아래 "게임" 칸에 여섯 개(글자 조립, 짝 맞추기, 닮은 글자 찾기, 낱말 잇기, 반대말 짝짓기, 사자성어 빈칸)가 보임. 각각 급수를 고르고(8급 권장. 9급만 고르면 글자 조립과 사자성어는 시작할 수 없는 것이 정상) 한 판을 끝까지 해서 결과 화면이 나오는지 확인 |
| 13 | 게임의 한자 조각 | 글자 조립의 조각 패에 네모(□)로 깨진 글자가 없음 |

## 7. 다음 출시 때 (버전 올리기)

- Play에 새 AAB를 올릴 때마다 `android/app/build.gradle`의 `versionCode`를 1 올리고 `versionName`도 바꾼다(예: 2 / "0.1.1"). 같은 versionCode는 Play가 거부한다.
- 화면(웹)만 바뀐 경우는 스토어 출시 없이 `main`에 올리면 라이브 업데이트로 앱에 전달된다.
- 네이티브 플러그인을 더하거나 빼면 `package.json`의 `liveUpdate.nativeApi`를 1 올리고 새 AAB를 낸다(`docs/RELEASE.md` 참고).

## 사용자에게 넘길 Play Console 정보

| 항목 | 내용 |
|---|---|
| 개인정보처리방침 URL | https://seungiljang.github.io/modu-hanja/privacy.html |
| 데이터 보안 | 수집하는 데이터 없음, 공유하는 데이터 없음 (학습 기록은 기기에만 저장) |
| 광고 | 없음 |
| 앱 액세스 | 로그인 없음, 모든 기능 바로 사용 가능 |
| 카테고리 | 교육 |
| 대상 연령 | **사용자가 정한다.** 13세 미만을 대상에 넣으면 Google Play 가족 정책 요건이 추가된다 |
| 비공식 표시 | 스토어 설명에 "상공회의소 한자 시험 기준에 맞춘 비공식 연습 앱"이라고 적고, 대한상공회의소 로고·공식처럼 보이는 표현을 쓰지 않는다 |

## 보고할 내용

1. 빌드한 커밋 해시(`git rev-parse HEAD`)와 사용한 도구 버전(Node, JDK, SDK Platform/Build-Tools, Gradle, AGP)
2. `npm test` 결과(통과/실패 개수)
3. `bundleRelease` 성공 여부, AAB 경로와 크기, 서명 인증서 SHA-256 지문
4. 빌드 중 경고나 오류, 고친 것이 있으면 무엇을 왜 고쳤는지(커밋했다면 커밋 해시)
5. 6번 기기 확인 표의 결과(기기 모델·Android 버전과 함께). 못 한 항목은 못 했다고 적는다
6. 사용자가 해야 할 남은 일(키 백업, Play Console 등록 등)
