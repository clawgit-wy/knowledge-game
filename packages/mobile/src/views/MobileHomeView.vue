<script setup lang="ts">
import { useRouter } from 'vue-router'
import { useGameStore } from '@knowledge-game/shared/stores/game'

const router = useRouter()
const store = useGameStore()

function startLevel(levelId: string) {
  router.push(`/game/${levelId}`)
}
</script>

<template>
  <div
    class="min-h-dvh w-full bg-gradient-to-b from-sky-light to-violet-vivid/20 overflow-y-auto"
    style="-webkit-overflow-scrolling: touch"
  >
    <div class="pt-safe pb-safe px-4 py-6 max-w-md mx-auto">
      <!-- 标题 -->
      <div class="text-center mb-6">
        <div class="text-5xl mb-2 animate-bounce-slow">🔮</div>
        <h1 class="font-display font-bold text-2xl gradient-text mb-0.5">智识迷宫</h1>
        <p class="font-display text-xs text-violet-vivid">GeoGebra 3D 解密版</p>
      </div>

      <!-- 关卡列表 -->
      <div class="space-y-3 mb-5">
        <div
          v-for="level in store.allLevelInfos"
          :key="level.levelId"
          :class="[
            'rounded-2xl p-4 transition-all border-2 min-h-[72px]',
            level.isUnlocked
              ? 'glass-panel border-cyan-vivid/30 active:scale-[0.98] cursor-pointer'
              : 'bg-slate-200/50 border-slate-300 opacity-60',
          ]"
          @click="level.isUnlocked && startLevel(level.levelId)"
        >
          <div class="flex items-center justify-between mb-1.5">
            <span
              class="text-[10px] font-display font-bold text-cyan-vivid bg-cyan-vivid/10 px-2 py-1 rounded-full"
            >
              第{{ level.chapter }}章
            </span>
            <span class="text-xl">{{ level.isUnlocked ? (level.record ? '🏆' : '🌟') : '🔒' }}</span>
          </div>
          <h3 class="font-display font-bold text-sm text-slate-800 mb-1 leading-snug">
            {{ level.chapterTitle }}
          </h3>
          <div v-if="level.isUnlocked" class="flex items-center gap-0.5">
            <span
              v-for="i in 3"
              :key="i"
              :class="[
                'text-sm',
                level.record && i <= level.record.stars ? 'text-lemon' : 'text-slate-300',
              ]"
            >⭐</span>
            <span v-if="!level.record" class="text-[10px] text-violet-vivid ml-1">未挑战</span>
          </div>
        </div>
      </div>

      <!-- 说明 -->
      <div class="glass-panel rounded-2xl p-4">
        <h2 class="font-display font-bold text-sm text-slate-700 mb-3 flex items-center gap-1">
          📖 游戏说明
        </h2>
        <div class="space-y-2.5 text-[13px] text-slate-600 font-body leading-relaxed">
          <p>🎮 拖动左下角摇杆控制滚球移动</p>
          <p>🔓 撞击封印门时解题通关</p>
          <p>⚡ 拾取水晶获得灵感，使用技能卡辅助</p>
        </div>
      </div>
    </div>
  </div>
</template>
