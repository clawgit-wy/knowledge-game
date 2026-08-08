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
    class="min-h-screen w-full overflow-y-auto bg-gradient-to-br from-sky-light via-sky-base to-violet-vivid/20 relative"
  >
    <!-- 装饰性浮动球体 -->
    <div class="absolute top-20 left-10 w-32 h-32 bg-cyan-glow/20 rounded-full blur-2xl animate-float"></div>
    <div class="absolute top-40 right-20 w-40 h-40 bg-violet-glow/20 rounded-full blur-2xl animate-float" style="animation-delay: 1s"></div>
    <div class="absolute bottom-20 left-1/3 w-24 h-24 bg-orange-glow/20 rounded-full blur-2xl animate-float" style="animation-delay: 2s"></div>

    <div class="relative z-10 max-w-5xl mx-auto px-6 py-12">
      <!-- 标题区 -->
      <div class="text-center mb-12">
        <div class="inline-block animate-bounce-slow mb-4">
          <span class="text-7xl">🔮</span>
        </div>
        <h1 class="font-display font-bold text-5xl md:text-6xl gradient-text mb-3">
          智识迷宫
        </h1>
        <p class="font-display text-xl text-violet-vivid mb-1">
          GeoGebra 3D 解密版
        </p>
        <p class="font-body text-slate-600 text-base">
          滚动真理之球，破解几何封印，探索数学的奇妙世界！
        </p>
      </div>

      <!-- 关卡选择 -->
      <div class="mb-12">
        <h2 class="font-display font-bold text-2xl text-slate-700 mb-6 flex items-center gap-2">
          <span>🗺️</span> 选择关卡
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div
            v-for="level in store.allLevelInfos"
            :key="level.levelId"
            :class="[
              'rounded-3xl p-6 transition-all duration-300 cursor-pointer border-2',
              level.isUnlocked
                ? 'glass-panel border-cyan-vivid/30 hover:border-cyan-vivid hover:scale-105 btn-glow'
                : 'bg-slate-200/50 border-slate-300 cursor-not-allowed opacity-60',
            ]"
            @click="level.isUnlocked && startLevel(level.levelId)"
          >
            <div class="flex items-start justify-between mb-4">
              <div>
                <span class="inline-block px-3 py-1 bg-cyan-vivid/10 text-cyan-vivid rounded-full text-xs font-display font-bold mb-2">
                  第 {{ level.chapter }} 章
                </span>
                <h3 class="font-display font-bold text-xl text-slate-800">
                  {{ level.chapterTitle }}
                </h3>
              </div>
              <span class="text-4xl">
                {{ level.isUnlocked ? (level.record ? '🏆' : '🌟') : '🔒' }}
              </span>
            </div>

            <!-- 星级评价 -->
            <div v-if="level.isUnlocked" class="flex items-center gap-2">
              <div class="flex gap-1">
                <span
                  v-for="i in 3"
                  :key="i"
                  :class="[
                    'text-2xl transition-all',
                    level.record && i <= level.record.stars
                      ? 'text-lemon animate-pulse-glow'
                      : 'text-slate-300',
                  ]"
                >
                  ⭐
                </span>
              </div>
              <span v-if="level.record" class="text-xs text-slate-500 font-body ml-2">
                用时 {{ level.record.timeUsed }}s · 剩余 HP {{ level.record.hpRemaining }}
              </span>
              <span v-else class="text-xs text-violet-vivid font-body ml-2">
                未挑战
              </span>
            </div>
            <div v-else class="text-sm text-slate-400 font-body">
              完成前一关卡解锁
            </div>
          </div>
        </div>
      </div>

      <!-- 操作说明 -->
      <div class="glass-panel rounded-3xl p-8">
        <h2 class="font-display font-bold text-2xl text-slate-700 mb-6 flex items-center gap-2">
          <span>📖</span> 游戏说明
        </h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div class="text-center">
            <div class="text-4xl mb-3">🎮</div>
            <h4 class="font-display font-bold text-cyan-vivid mb-2">控制滚球</h4>
            <p class="text-sm text-slate-600 font-body leading-relaxed">
              使用 <kbd class="px-2 py-0.5 bg-cyan-vivid/10 rounded text-xs">W A S D</kbd>
              或 <kbd class="px-2 py-0.5 bg-cyan-vivid/10 rounded text-xs">方向键</kbd>
              控制真理之球在迷宫中滚动
            </p>
          </div>
          <div class="text-center">
            <div class="text-4xl mb-3">🔓</div>
            <h4 class="font-display font-bold text-violet-vivid mb-2">解封知识门</h4>
            <p class="text-sm text-slate-600 font-body leading-relaxed">
              撞击封印门时弹出 GeoGebra 画布，拖动图形观察规律，输入正确答案解封
            </p>
          </div>
          <div class="text-center">
            <div class="text-4xl mb-3">⚡</div>
            <h4 class="font-display font-bold text-orange-warm mb-2">灵感技能</h4>
            <p class="text-sm text-slate-600 font-body leading-relaxed">
              拾取灵感水晶获得灵感点，使用技能卡在 GeoGebra 中画出辅助线
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
