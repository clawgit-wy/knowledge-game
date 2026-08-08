<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, computed, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useGameStore } from '@knowledge-game/shared/stores/game'
import { AstrayGgbEngine } from '@knowledge-game/shared/engine/astrayBridge'
import type { Skill } from '@knowledge-game/shared/types/level'
import MobileHudBar from '@/components/MobileHudBar.vue'
import MobilePuzzleDialog from '@/components/MobilePuzzleDialog.vue'
import VirtualJoystick from '@/components/VirtualJoystick.vue'

const router = useRouter()
const route = useRoute()
const store = useGameStore()

const engineContainer = ref<HTMLDivElement | null>(null)
let engine: AstrayGgbEngine | null = null
let levelCompleted = false

const activeGateNode = computed(() => store.activeGateNode)

onMounted(async () => {
  const levelId = route.params.levelId as string
  await store.loadLevel(levelId)

  if (!store.currentLevel || !engineContainer.value) return

  // 等待 DOM 更新完成，确保容器有正确尺寸
  await nextTick()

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
      setTimeout(() => router.push(`/result/${levelId}`), 500)
    },
  })
})

onBeforeUnmount(() => {
  engine?.dispose()
  engine = null
})

function handleJoystickMove(x: number, z: number) {
  engine?.setJoystickInput(x, z)
}

function handleJoystickEnd() {
  engine?.releaseJoystick()
}

function handleGateUnlocked() {
  if (!engine || !activeGateNode.value) return
  const gateId = activeGateNode.value.gateId!
  engine.unlockGate(gateId)
  store.setActiveGate(null)

  if (activeGateNode.value.nodeType === 'boss') {
    if (levelCompleted) return
    levelCompleted = true
    store.completeLevel()
    setTimeout(() => router.push(`/result/${route.params.levelId}`), 800)
  }
}

function handleRetreat() {
  store.setActiveGate(null)
  engine?.retreatFromGate()
}

function handleUseSkill(skill: Skill) {
  store.useSkillEnergy(skill.costEnergy)
}

function handleTogglePause() {
  if (activeGateNode.value) return
  store.togglePause()
  if (store.isPaused) engine?.pause()
  else engine?.resume()
}

function quitToMenu() {
  router.push('/')
}
</script>

<template>
  <div
    class="relative w-screen overflow-hidden select-none bg-sky-base"
    style="height: 100vh; height: 100dvh"
  >
    <!-- 加载中 -->
    <div
      v-if="store.isLoadingLevel"
      class="absolute inset-0 flex items-center justify-center bg-sky-base z-50"
    >
      <div class="text-center">
        <div class="text-5xl animate-bounce-slow mb-3">🔮</div>
        <p class="font-display text-cyan-vivid text-sm">加载关卡中...</p>
      </div>
    </div>

    <!-- 3D 视口 -->
    <div ref="engineContainer" class="w-full" style="height: 100%"></div>

    <!-- HUD -->
    <MobileHudBar
      :hp="store.playerHp"
      :energy="store.playerEnergy"
      :max-energy="store.maxEnergy"
      :chapter-title="store.currentLevel?.chapterTitle || ''"
      @toggle-pause="handleTogglePause"
    />

    <!-- 虚拟摇杆（安全区域底部左侧） -->
    <div
      v-if="!activeGateNode && !store.isPaused"
      class="absolute bottom-safe left-3 z-10"
    >
      <VirtualJoystick @move="handleJoystickMove" @end="handleJoystickEnd" />
    </div>

    <!-- 解密弹窗 -->
    <MobilePuzzleDialog
      v-if="activeGateNode"
      :gate-node="activeGateNode"
      :energy="store.playerEnergy"
      @win="handleGateUnlocked"
      @retreat="handleRetreat"
      @use-skill="handleUseSkill"
    />

    <!-- 暂停 -->
    <Transition name="fade">
      <div
        v-if="store.isPaused"
        class="absolute inset-0 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center z-40 px-6"
      >
        <div class="glass-panel rounded-3xl p-6 text-center w-full max-w-xs">
          <div class="text-4xl mb-3">⏸️</div>
          <h3 class="font-display font-bold text-xl text-slate-700 mb-5">游戏暂停</h3>
          <div class="flex flex-col gap-3">
            <button
              @click="handleTogglePause"
              class="min-h-[48px] px-6 bg-gradient-to-r from-cyan-vivid to-violet-vivid text-white rounded-2xl font-display font-bold active:scale-95 transition"
            >
              ▶️ 继续游戏
            </button>
            <button
              @click="quitToMenu"
              class="min-h-[48px] px-6 bg-white/60 text-slate-600 rounded-2xl font-display font-bold active:scale-95 transition"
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
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
