<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useGameStore } from '@knowledge-game/shared/stores/game'
import { AstrayGgbEngine } from '@knowledge-game/shared/engine/astrayBridge'
import type { Skill } from '@knowledge-game/shared/types/level'
import HudBar from '@/components/HudBar.vue'
import PuzzleDialog from '@/components/PuzzleDialog.vue'

const router = useRouter()
const route = useRoute()
const store = useGameStore()

const engineContainer = ref<HTMLDivElement | null>(null)
const showControls = ref(true)
let engine: AstrayGgbEngine | null = null
let levelCompleted = false

const activeGateNode = computed(() => store.activeGateNode)

onMounted(async () => {
  const levelId = route.params.levelId as string
  await store.loadLevel(levelId)

  if (!store.currentLevel || !engineContainer.value) return

  engine = new AstrayGgbEngine(engineContainer.value, {
    levelJson: store.currentLevel,
    onHitGate: (gateId: string) => {
      store.setActiveGate(gateId)
    },
    onCollectChest: (chestId: string, energy: number) => {
      store.collectChest(chestId, energy)
    },
    onReachExit: () => {
      if (levelCompleted) return
      levelCompleted = true
      store.completeLevel()
      setTimeout(() => {
        router.push(`/result/${levelId}`)
      }, 500)
    },
  })

  // 3秒后隐藏控制提示
  setTimeout(() => {
    showControls.value = false
  }, 5000)
})

onBeforeUnmount(() => {
  engine?.dispose()
  engine = null
})

// 解题成功
function handleGateUnlocked() {
  if (!engine || !activeGateNode.value) return
  const gateId = activeGateNode.value.gateId!

  // 解锁门
  engine.unlockGate(gateId)
  store.setActiveGate(null)

  // 如果是 BOSS 门，通关
  if (activeGateNode.value.nodeType === 'boss') {
    if (levelCompleted) return
    levelCompleted = true
    store.completeLevel()
    setTimeout(() => {
      router.push(`/result/${route.params.levelId}`)
    }, 800)
  }
}

// 撤退
function handleRetreat() {
  store.setActiveGate(null)
  engine?.retreatFromGate()
}

// 使用技能
function handleUseSkill(skill: Skill) {
  store.useSkillEnergy(skill.costEnergy)
}

// 暂停切换
function handleTogglePause() {
  if (activeGateNode.value) return // 解密中不可暂停
  store.togglePause()
  if (store.isPaused) {
    engine?.pause()
  } else {
    engine?.resume()
  }
}

// 退出到主菜单
function quitToMenu() {
  router.push('/')
}
</script>

<template>
  <div
    class="relative w-screen h-screen overflow-hidden select-none bg-sky-base"
  >
    <!-- 加载中 -->
    <div
      v-if="store.isLoadingLevel"
      class="absolute inset-0 flex items-center justify-center bg-sky-base z-50"
    >
      <div class="text-center">
        <div class="text-5xl animate-bounce-slow mb-4">🔮</div>
        <p class="font-display text-lg text-cyan-vivid">加载关卡中...</p>
      </div>
    </div>

    <!-- 3D 迷宫视口 -->
    <div ref="engineContainer" class="w-full h-full"></div>

    <!-- HUD 状态栏 -->
    <HudBar
      :hp="store.playerHp"
      :energy="store.playerEnergy"
      :max-energy="store.maxEnergy"
      :chapter-title="store.currentLevel?.chapterTitle || ''"
      :is-paused="store.isPaused"
      @toggle-pause="handleTogglePause"
    />

    <!-- 控制提示 -->
    <Transition name="fade">
      <div
        v-if="showControls && !activeGateNode && !store.isPaused"
        class="absolute bottom-6 left-1/2 -translate-x-1/2 z-10 glass-panel px-6 py-3 rounded-2xl flex items-center gap-4 flex-wrap justify-center"
      >
        <div class="flex items-center gap-2">
          <span class="font-display text-sm text-slate-600">滚球：</span>
          <div class="flex gap-1">
            <kbd class="px-2.5 py-1.5 bg-cyan-vivid/10 rounded-lg text-xs font-display text-cyan-vivid">W</kbd>
            <kbd class="px-2.5 py-1.5 bg-cyan-vivid/10 rounded-lg text-xs font-display text-cyan-vivid">A</kbd>
            <kbd class="px-2.5 py-1.5 bg-cyan-vivid/10 rounded-lg text-xs font-display text-cyan-vivid">S</kbd>
            <kbd class="px-2.5 py-1.5 bg-cyan-vivid/10 rounded-lg text-xs font-display text-cyan-vivid">D</kbd>
          </div>
          <span class="text-slate-400 text-xs">或方向键</span>
        </div>
      </div>
    </Transition>

    <!-- 解密弹窗 -->
    <PuzzleDialog
      v-if="activeGateNode"
      :gate-node="activeGateNode"
      :energy="store.playerEnergy"
      @win="handleGateUnlocked"
      @retreat="handleRetreat"
      @use-skill="handleUseSkill"
    />

    <!-- 暂停遮罩 -->
    <Transition name="fade">
      <div
        v-if="store.isPaused"
        class="absolute inset-0 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center z-40"
      >
        <div class="glass-panel rounded-3xl p-8 text-center max-w-sm">
          <div class="text-5xl mb-4">⏸️</div>
          <h3 class="font-display font-bold text-2xl text-slate-700 mb-6">
            游戏暂停
          </h3>
          <div class="flex flex-col gap-3">
            <button
              @click="handleTogglePause"
              class="px-8 py-3 bg-gradient-to-r from-cyan-vivid to-violet-vivid text-white rounded-2xl font-display font-bold hover:opacity-90 transition btn-glow"
            >
              ▶️ 继续游戏
            </button>
            <button
              @click="quitToMenu"
              class="px-8 py-3 bg-white/60 text-slate-600 rounded-2xl font-display font-bold hover:bg-white/80 transition"
            >
              🏠 返回菜单
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.4s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
