<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '@knowledge-game/shared/stores/game'

const router = useRouter()
const store = useGameStore()

const record = computed(() => store.levelRecords[store.currentLevelId])
const nextLevelId = computed(() => store.getNextLevelId())

function goNext() {
  if (nextLevelId.value) router.push(`/game/${nextLevelId.value}`)
  else router.push('/')
}

function goHome() {
  router.push('/')
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}
</script>

<template>
  <div
    class="min-h-dvh w-full flex items-center justify-center bg-gradient-to-b from-sky-light to-violet-vivid/20 px-4"
  >
    <div class="glass-panel rounded-3xl p-6 max-w-sm w-full text-center">
      <div class="text-5xl mb-3 animate-bounce-slow">🎉</div>
      <h1 class="font-display font-bold text-2xl gradient-text mb-1">通关成功！</h1>
      <p class="font-body text-slate-500 text-xs mb-5 leading-snug">
        {{ store.currentLevel?.chapterTitle }}
      </p>

      <!-- 星级 -->
      <div class="flex justify-center gap-2 mb-5">
        <span
          v-for="i in 3"
          :key="i"
          :class="[
            'text-3xl transition-all',
            record && i <= record.stars ? 'text-lemon animate-pulse-glow' : 'text-slate-300',
          ]"
          :style="{ animationDelay: i * 0.2 + 's' }"
        >⭐</span>
      </div>

      <!-- 数据 -->
      <div class="grid grid-cols-3 gap-2 mb-5">
        <div class="bg-white/50 rounded-2xl p-3">
          <div class="text-xl mb-1">⏱️</div>
          <div class="font-display font-bold text-sm text-slate-700">
            {{ record ? formatTime(record.timeUsed) : '--' }}
          </div>
          <div class="text-[10px] text-slate-400 mt-0.5">用时</div>
        </div>
        <div class="bg-white/50 rounded-2xl p-3">
          <div class="text-xl mb-1">❤️</div>
          <div class="font-display font-bold text-sm text-slate-700">
            {{ record?.hpRemaining ?? '--' }}
          </div>
          <div class="text-[10px] text-slate-400 mt-0.5">剩余HP</div>
        </div>
        <div class="bg-white/50 rounded-2xl p-3">
          <div class="text-xl mb-1">💎</div>
          <div class="font-display font-bold text-sm text-slate-700">
            {{ store.collectedChestIds.length }}
          </div>
          <div class="text-[10px] text-slate-400 mt-0.5">宝箱</div>
        </div>
      </div>

      <!-- 按钮 -->
      <div class="flex flex-col gap-3">
        <button
          v-if="nextLevelId"
          @click="goNext"
          class="min-h-[48px] px-6 bg-gradient-to-r from-cyan-vivid to-violet-vivid text-white rounded-2xl font-display font-bold active:scale-95 transition btn-glow"
        >
          下一关 ->
        </button>
        <button
          @click="goHome"
          class="min-h-[48px] px-6 bg-white/60 text-slate-600 rounded-2xl font-display font-bold active:scale-95 transition"
        >
          🏠 返回菜单
        </button>
      </div>
    </div>
  </div>
</template>
