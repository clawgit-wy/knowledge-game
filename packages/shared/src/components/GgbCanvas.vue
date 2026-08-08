<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import type { GgbConfig } from '../types/level'
import type { GgbAppletAPI } from '../types/geogebra'

const props = defineProps<{
  config: GgbConfig
  standardAnswer: string
}>()

const emit = defineEmits<{
  win: []
  ggbReady: [api: GgbAppletAPI]
}>()

const containerId = `ggb-${Math.random().toString(36).slice(2, 9)}`
const wrapperRef = ref<HTMLDivElement | null>(null)
const ggbApplet = ref<GgbAppletAPI | null>(null)
const isLoaded = ref(false)
const loadError = ref(false)
const userAnswer = ref('')
const showFeedback = ref(false)
const isCorrect = ref(false)

let appletInstance: { inject: (id: string) => void; setWidth?: (w: number) => void } | null = null

function loadGeoGebraScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.GGBApplet) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = 'https://www.geogebra.org/apps/deployggb.js'
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('GeoGebra 加载失败'))
    document.head.appendChild(script)
  })
}

function initApplet() {
  // 根据容器宽度计算 GeoGebra 画布尺寸（响应式）
  const containerWidth = wrapperRef.value?.clientWidth || window.innerWidth - 32
  const ggbWidth = Math.min(containerWidth, 760)
  const ggbHeight = Math.min(Math.round(ggbWidth * 0.56), 420)

  const params: Record<string, unknown> = {
    appName: 'geometry',
    width: ggbWidth,
    height: ggbHeight,
    showToolBar: true,
    showAlgebraInput: true,
    showMenuBar: false,
    enableShiftDragZoom: true,
    enableRightClick: true,
    showResetIcon: true,
    appletOnLoad: () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const api = (window as any)[containerId] as GgbAppletAPI
      if (api) {
        ggbApplet.value = api
        if (props.config.initCommands) {
          props.config.initCommands.forEach((cmd) => api.evalCommand(cmd))
        }
        isLoaded.value = true
        emit('ggbReady', api)
      }
    },
  }

  appletInstance = new window.GGBApplet(params, true)
  appletInstance.inject(containerId)
}

onMounted(async () => {
  try {
    await loadGeoGebraScript()
    initApplet()
  } catch {
    loadError.value = true
  }
})

onBeforeUnmount(() => {
  ggbApplet.value = null
})

// 暴露给父组件：执行 GeoGebra 命令（技能卡使用）
function evalCommand(cmd: string) {
  ggbApplet.value?.evalCommand(cmd)
}

defineExpose({ evalCommand, ggbApplet })

// 检查答案
function checkAnswer() {
  const answer = userAnswer.value.trim()
  if (answer === props.standardAnswer) {
    isCorrect.value = true
    showFeedback.value = true
    setTimeout(() => emit('win'), 1000)
  } else {
    isCorrect.value = false
    showFeedback.value = true
    setTimeout(() => (showFeedback.value = false), 2000)
  }
}

// 自动检测 GeoGebra 变量
function tryAutoCheck() {
  if (!ggbApplet.value) return
  const { ggbTargetVar, expectedValue, tolerance } = props.config.winCondition
  try {
    if (ggbApplet.value.existsObject(ggbTargetVar)) {
      const val = ggbApplet.value.getValue(ggbTargetVar)
      if (Math.abs(val - expectedValue) <= (tolerance || 1)) {
        isCorrect.value = true
        showFeedback.value = true
        setTimeout(() => emit('win'), 1000)
        return
      }
    }
  } catch {
    // 变量不存在
  }
  // 自动检测失败，提示手动输入
  isCorrect.value = false
  showFeedback.value = true
  setTimeout(() => (showFeedback.value = false), 2000)
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <!-- GeoGebra 画布 -->
    <div ref="wrapperRef" class="ggb-container bg-white rounded-xl">
      <div
        v-if="loadError"
        class="flex items-center justify-center h-[400px] text-slate-500"
      >
        <div class="text-center">
          <p class="text-lg font-display mb-2">📡 GeoGebra 连接中...</p>
          <p class="text-sm">
            请检查网络连接，也可直接在下方输入答案解题
          </p>
        </div>
      </div>
      <div :id="containerId" class="w-full"></div>
    </div>

    <!-- 答案输入与提交 -->
    <div class="flex items-center gap-2 sm:gap-3">
      <div class="flex-1 relative">
        <input
          v-model="userAnswer"
          type="text"
          inputmode="numeric"
          placeholder="输入答案"
          class="w-full min-h-[44px] px-4 py-2.5 rounded-xl border-2 border-cyan-200 focus:border-cyan-vivid focus:outline-none text-base sm:text-lg font-body bg-white/80"
          style="font-size: 16px"
          @keyup.enter="checkAnswer"
        />
        <span class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">°</span>
      </div>
      <button
        @click="checkAnswer"
        class="min-h-[44px] px-4 sm:px-5 py-2.5 bg-gradient-to-r from-cyan-vivid to-violet-vivid text-white rounded-xl font-display text-sm hover:opacity-90 transition btn-glow active:scale-95 flex-shrink-0"
      >
        提交
      </button>
      <button
        @click="tryAutoCheck"
        class="min-h-[44px] min-w-[44px] px-3 sm:px-4 py-2.5 bg-violet-vivid/10 text-violet-vivid rounded-xl font-display text-sm hover:bg-violet-vivid/20 transition active:scale-95 flex-shrink-0"
        title="尝试从 GeoGebra 画布自动读取角度值"
      >
        🔍
      </button>
    </div>

    <!-- 反馈提示 -->
    <Transition name="slide">
      <div
        v-if="showFeedback"
        :class="[
          'px-4 py-2.5 rounded-xl text-center font-display text-sm',
          isCorrect
            ? 'bg-green-100 text-green-700 border-2 border-green-300'
            : 'bg-coral/10 text-coral border-2 border-coral/30',
        ]"
      >
        {{
          isCorrect
            ? '🎉 回答正确！封印即将解除...'
            : '💡 答案不对哦，再想想看！'
        }}
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.slide-enter-active,
.slide-leave-active {
  transition: all 0.3s ease;
}
.slide-enter-from,
.slide-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}
</style>
