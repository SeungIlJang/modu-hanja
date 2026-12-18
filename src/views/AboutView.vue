<script setup>
import BackHeader from '../components/BackHeader.vue'
import UnofficialNote from '../components/UnofficialNote.vue'
</script>

<template>
  <main class="page page--full">
    <BackHeader title="안내" to="/settings" />

    <section class="card block">
      <h2>비공식 연습 앱이에요</h2>
      <p>상공회의소 한자 시험 기준(9급~5급)에 맞춘 비공식 연습 앱이에요. 시험을 치르는 기관이 만들거나 확인한 앱이 아니에요. 시험 일정, 접수, 정확한 출제 기준은 시험 기관의 안내를 확인해 주세요.</p>
    </section>

    <section class="card block">
      <h2>실전 테스트에 대해</h2>
      <ul>
        <li>영역별 문항 수, 시간, 배점, 합격 점수는 공개된 시험 기준을 따랐어요. 유형별 문항 수는 공개된 검정기준(2014년) 값이라 지금 시험과 조금 다를 수 있어요.</li>
        <li>문제는 모두 이 앱이 만든 것이고 기출문제가 아니에요.</li>
        <li>5급 필순 2문항은 획수 문제로 바꿔 내요.</li>
        <li>실전 점수는 연습용이에요. 실제 합격을 뜻하지 않아요.</li>
      </ul>
    </section>

    <section class="card block">
      <h2>자료가 틀렸다면</h2>
      <p>훈·음, 풀이, 낱말 뜻은 여러 번 검사했지만 틀린 곳이 있을 수 있어요. "외우기 쉽게"는 기억을 돕기 위해 지어낸 이야기이고, 글자가 실제로 만들어진 내력은 "글자의 짜임"에 적었어요.</p>
    </section>

    <section class="card block">
      <h2>기록과 개인 정보</h2>
      <ul>
        <li>로그인이 없고, 학습 기록은 이 기기 안에만 저장돼요. 기록을 밖으로 보내지 않아요.</li>
        <li>앱을 지우거나 설정에서 기록을 지우면 되돌릴 수 없어요.</li>
        <li>앱은 실행할 때 새 화면 버전이 있는지 확인하려고 인터넷에 연결해요. 이때 기록이나 개인 정보는 보내지 않아요.</li>
      </ul>
    </section>

    <UnofficialNote />
  </main>
</template>

<style scoped>
.block { display:flex; flex-direction:column; gap:var(--space-2); box-shadow:none; }
.block h2 { font-size:calc(var(--text-body) + 1px); }
.block p, .block ul { margin:0; }
.block ul { padding-left:1.2em; display:flex; flex-direction:column; gap:var(--space-1); }
</style>
