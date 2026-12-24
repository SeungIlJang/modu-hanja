# 배포와 라이브 업데이트

## 구성

| 무엇 | 어디 | 비고 |
|---|---|---|
| 웹 앱 | GitHub Pages `https://seungiljang.github.io/modu-hanja/` | `package.json`의 `homepage`. 저장소 이름이나 주소가 다르면 이 값을 고친다(또는 빌드 때 `SITE_URL`) |
| 스토어 앱 | Capacitor 8 (`android/`, `ios/`), App ID `com.moduseries.hanja`, 이름 "모두의 한자놀이" | 화면(웹 번들)을 앱 안에 담는다 |
| 라이브 업데이트 | `@capgo/capacitor-updater`(자동 업데이트 끔) + Pages의 `ota/latest.json` | 서버 비용 없음 |

### 라이브 업데이트가 도는 방식

1. `main`에 올리면 `.github/workflows/deploy.yml`이 검사(`npm test`) → 빌드 → `scripts/ota-publish.mjs`로 번들 압축 파일과 `ota/latest.json`(버전, SHA-256)을 만들어 Pages에 함께 올린다.
2. 빌드마다 `ota-version.json`이 생긴다. 버전은 앱에 들어가는 파일 전체의 해시라서, 소스가 같으면 버전도 같다.
3. 스토어 앱은 실행할 때 `latest.json`을 읽고(`src/services/liveUpdate.js`), 버전이 다르고 `nativeApi`가 같으면 받는다.
   - 탭 첫 화면에 있고 풀고 있는 시험이 없으면 바로 바꾼다. 놀이·시험 중이면 다음 실행 때 바꾼다.
   - 받거나 바꾸는 동안 첫 화면 위쪽에 "업데이트 중입니다"와 버전(지금 버전 → 새 버전, 앞 8자)이 나온다.
   - 결과는 설정 화면 아래 버전 줄에 나온다(최신 / 받는 중 / 다음 실행 때 / 안 된 이유).
4. **네이티브 기능을 바꿀 때**(플러그인 추가·제거 등)는 `package.json`의 `liveUpdate.nativeApi`를 1 올리고 스토어에 새 앱을 낸다. 옛 앱은 새 번들을 받지 않는다(`native-mismatch`).

### 자주 쓰는 명령

```
npm run app:sync          # 빌드하고 android/ios에 복사
npx cap open android      # Android Studio로 열기
npx cap open ios          # Xcode로 열기(Mac)
npm run ota:local         # 라이브 업데이트 파일을 dist/ota에 만들어 보기(올리지 않음)
python scripts/make-app-icons.py && npx capacitor-assets generate --iconBackgroundColor "#F7F1E6" --iconBackgroundColorDark "#1C1916" --splashBackgroundColor "#F7F1E6" --splashBackgroundColorDark "#1C1916"
node scripts/build-licenses.mjs   # 라이브러리를 바꾼 뒤 라이선스 화면 갱신
```

`capacitor-assets`가 만드는 웹 아이콘은 `icons/`에 생기므로 쓰는 크기(192·512)만 `public/icons/`로 옮긴다.

## 직접 하셔야 하는 것

| 할 일 | 내용 |
|---|---|
| GitHub 저장소 | 완료(2026-12-18): `SeungIlJang/modu-hanja`, Pages Source = GitHub Actions |
| Android 서명 키·AAB | `docs/ANDROID_BUILD.md`대로 SDK가 있는 PC에서 만든다. 키(`*.jks`)와 `android/keystore.properties`(예시: `keystore.properties.example`)는 저장소에 올리지 않는다. 키를 잃으면 업로드 키 재설정이 필요하니 따로 보관 |
| Play Console | 앱 만들기(패키지 `com.moduseries.hanja`), 개인정보처리방침 주소(`https://seungiljang.github.io/modu-hanja/privacy.html`, 파일은 `public/privacy.html`), 데이터 보안 양식(수집하는 데이터 없음), 콘텐츠 등급, 출시 서명 |
| App Store Connect | 번들 ID `com.moduseries.hanja` 등록, 앱 만들기, 개인정보 "데이터 수집 안 함", Mac의 Xcode에서 서명·업로드 |
| 대한상의 문의 | 배정한자·훈·음 자료 사용 가능 여부(스토어 공개 전) |

## 확인하지 못한 것

- 이 PC에는 Android SDK가 없어 APK를 빌드하지 못했다. Xcode가 없어 iOS도 빌드하지 못했다. `cap add`, `cap sync`까지만 확인했다.
- 라이브 업데이트의 실제 받기·바꾸기는 기기와 올라간 Pages가 있어야 확인할 수 있다. 판단 로직은 `tests/liveUpdate.test.js`, 번들 만들기는 `npm run ota:local`로 확인했다.
