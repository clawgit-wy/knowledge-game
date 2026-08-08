<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useGameStore } from '@knowledge-game/shared/stores/game'

const router = useRouter()
const store = useGameStore()

const record = computed(() => store.levelRecords[store.currentLevelId])
const nextLevelId = computed(() => store.getNextLevelId())

function goNext() {
  if (nextLevelId.value) {
    router.push(`/game/${nextLevelId.value}`)
  } else {
    router.push('/')
  }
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
    class="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-sky-light via-sky-base to-violet-vivid/20 relative overflow-hidden"
  >
    <!-- 装饰元素 -->
    <div class="absolute top-10 left-10 w-40 h-40 bg-cyan-glow/20 rounded-full blur-3xl"></div>
    <div class="absolute bottom-10 right-10 w-52 h-52 bg-violet-glow/20 rounded-full blur-3xl"></div>
    <div class="absolute top-1/2 left-1/4 w-20 h-20 bg-lemon/20 rounded-full blur-2xl animate-float"></div>

    <div class="relative z-10 glass-panel rounded-3xl p-10 max-w-lg w-full mx-6 text-center">
      <!-- 通关标题 -->
      <div class="text-6xl mb-4 animate-bounce-slow">🎉</div>
      <h1 class="font-display font-bold text-4xl gradient-text mb-2">
        通关成功！
      </h1>
      <p class="font-body text-slate-600 mb-8">
        {{ store.currentLevel?.chapterTitle }}
      </p>

      <!-- 星级展示 -->
      <div class="flex justify-center gap-3 mb-8">
        <span
          v-for="i in 3"
          :key="i"
          :class="[
            'text-5xl transition-all duration-500',
            record && i <= record.stars
              ? 'text-lemon animate-pulse-glow'
              : 'text-slate-300',
          ]"
          :style="{ animationDelay: `${i * 0.2}s` }"
        >
          ⭐
        </span>
      </div>

      <!-- 统计数据 -->
      <div class="grid grid-cols-3 gap-4 mb-8">
        <div class="bg-white/50 rounded-2xl p-4">
          <div class="text-2xl mb-1">⏱️</div>
          <div class="font-display font-bold text-lg text-slate-700">
            {{ record ? formatTime(record.timeUsed) : '--' }}
          </div>
          <div class="text-xs text-slate-500 font-body">用时</div>
        </div>
        <div class="bg-white/50 rounded-2xl p-4">
          <div class="text-2xl mb-1">❤️</div>
          <div class="font-display font-bold text-lg text-slate-700">
            {{ record?.hpRemaining ?? '--' }}
          </div>
          <div class="text-xs text-slate-500 font-body">剩余 HP</div>
        </div>
        <div class="bg-white/50 rounded-2xl p-4">
          <div class="text-2xl mb-1">💎</div>
          <div class="font-display font-bold text-lg text-slate-700">
            {{ store.collectedChestIds.length }}
          </div>
          <div class="text-xs text-slate-500 font-body">宝箱</div>
        </div>
      </div>

      <!-- 按钮 -->
      <div class="flex gap-4 justify-center">
        <button
          v-if="nextLevelId"
          @click="goNext"
          class="px-8 py-3 bg-gradient-to-r from-cyan-vivid to-violet-vivid text-white rounded-2xl font-display font-bold text-lg hover:opacity-90 transition btn-glow"
        >
          下一关 →
        </button>
        <button
          @click="goHome"
          class="px-8 py-3 bg-white/60 text-slate-600 rounded-2xl font-display font-bold text-lg hover:bg-white/80 transition"
        >
          返回菜单
        </button>
      </div>
    </div>
  </div>
</template>
