<script setup>
import BackHeader from '../components/BackHeader.vue'
import licenses from '../data/licenses.json'
</script>

<template>
  <main class="page page--full">
    <BackHeader title="출처·라이선스" to="/settings" />

    <section class="block">
      <h2>한자 자료</h2>
      <ul class="plain">
        <li class="card">
          <strong>배정한자 목록과 훈·음</strong>
          <p class="small">급수별 한자 목록은 대한상공회의소가 공개한 「배정한자」, 9~6급 대표 훈·음은 「초급한자 지침서」의 배정한자 표를 따랐어요. 5급 훈·음은 이 앱이 정했어요.</p>
        </li>
        <li class="card">
          <strong>이 앱이 새로 쓴 것</strong>
          <p class="small">글자의 짜임 풀이, 외우기 쉽게(지어낸 이야기), 한자어·성어의 쉬운 뜻, 독해 문장과 지문은 모두 이 앱이 새로 썼어요. 기출문제나 교재의 문장을 옮기지 않았어요.</p>
        </li>
      </ul>
    </section>

    <section class="block">
      <h2>글꼴·자료·라이브러리</h2>
      <ul class="plain">
        <li v-for="item in licenses.items" :key="item.key" class="card">
          <details>
            <summary>
              <strong>{{ item.name }}</strong>
              <span class="small muted">{{ item.license }} · {{ item.use }}</span>
            </summary>
            <p v-if="item.version" class="small muted">{{ item.version }}</p>
            <p v-if="item.url" class="small muted url">{{ item.url }}</p>
            <p v-if="item.note" class="small muted">{{ item.note }}</p>
            <pre class="license">{{ item.text }}</pre>
          </details>
        </li>
      </ul>
      <p class="small muted">효과음은 앱 안에서 만들어 내므로 소리 파일을 쓰지 않아요.</p>
    </section>
  </main>
</template>

<style scoped>
.block { display:flex; flex-direction:column; gap:var(--space-2); }
.plain { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:var(--space-2); }
.plain .card { box-shadow:none; padding:var(--space-3) var(--space-4); }
.plain p { margin:var(--space-1) 0 0; }
summary { display:flex; flex-direction:column; gap:2px; min-height:var(--touch); justify-content:center; cursor:pointer; }
.url { overflow-wrap:anywhere; }
.license { white-space:pre-wrap; overflow-wrap:anywhere; font-size:12px; line-height:1.5; max-height:50vh; overflow:auto; background:var(--surface-2); padding:var(--space-3); border-radius:var(--radius-s); margin:var(--space-2) 0 0; }
</style>
