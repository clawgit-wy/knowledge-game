<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'

const emit = defineEmits<{
  move: [x: number, z: number]
  end: []
}>()

const touchAreaRef = ref<HTMLDivElement | null>(null)
const isActive = ref(false)
const knobX = ref(0)
const knobY = ref(0)

// 视觉摇杆半径 48px，触控区域扩展到 72px
const VISUAL_RADIUS = 48
const TOUCH_RADIUS = 72

let centerX = 0
let centerY = 0

function handleStart(e: TouchEvent) {
  e.preventDefault()
  isActive.value = true
  const rect = touchAreaRef.value?.getBoundingClientRect()
  if (!rect) return
  centerX = rect.left + rect.width / 2
  centerY = rect.top + rect.height / 2
  updateKnob(e.touches[0].clientX, e.touches[0].clientY)
}

function handleMove(e: TouchEvent) {
  if (!isActive.value) return
  e.preventDefault()
  updateKnob(e.touches[0].clientX, e.touches[0].clientY)
}

function handleEnd() {
  isActive.value = false
  knobX.value = 0
  knobY.value = 0
  emit('end')
}

function updateKnob(cx: number, cy: number) {
  let dx = cx - centerX
  let dy = cy - centerY
  const dist = Math.sqrt(dx * dx + dy * dy)
  // 触控判定用 TOUCH_RADIUS，视觉移动限制在 VISUAL_RADIUS
  const moveRadius = Math.min(dist, VISUAL_RADIUS)
  if (dist > 0) {
    dx = (dx / dist) * moveRadius
    dy = (dy / dist) * moveRadius
  }
  knobX.value = dx
  knobY.value = dy
  // 归一化基于 TOUCH_RADIUS，让小幅移动也有响应
  const nx = Math.max(-1, Math.min(1, (cx - centerX) / TOUCH_RADIUS))
  const nz = Math.max(-1, Math.min(1, (cy - centerY) / TOUCH_RADIUS))
  emit('move', nx, nz)
}

onMounted(() => {
  const el = touchAreaRef.value
  if (!el) return
  el.addEventListener('touchstart', handleStart, { passive: false })
  el.addEventListener('touchmove', handleMove, { passive: false })
  el.addEventListener('touchend', handleEnd)
  el.addEventListener('touchcancel', handleEnd)
})

onBeforeUnmount(() => {
  const el = touchAreaRef.value
  if (!el) return
  el.removeEventListener('touchstart', handleStart)
  el.removeEventListener('touchmove', handleMove)
  el.removeEventListener('touchend', handleEnd)
  el.removeEventListener('touchcancel', handleEnd)
})
</script>

<template>
  <!-- 外层透明触控区域（大于视觉摇杆，提升操作手感） -->
  <div
    ref="touchAreaRef"
    class="relative w-[144px] h-[144px] flex items-center justify-center touch-none select-none"
  >
    <!-- 视觉摇杆底盘 -->
    <div
      class="absolute inset-0 m-auto w-28 h-28 rounded-full bg-white/25 backdrop-blur-md border-2 border-cyan-vivid/40 pointer-events-none"
      :class="{ 'border-cyan-vivid/70 bg-white/35': isActive }"
    >
      <!-- 内圈装饰 -->
      <div class="absolute inset-0 flex items-center justify-center">
        <div class="w-14 h-14 rounded-full border border-cyan-vivid/15"></div>
      </div>
      <!-- 方向指示 -->
      <div class="absolute top-1 left-1/2 -translate-x-1/2 text-cyan-vivid/30 text-[10px]">▲</div>
      <div class="absolute bottom-1 left-1/2 -translate-x-1/2 text-cyan-vivid/30 text-[10px]">▼</div>
      <div class="absolute left-1 top-1/2 -translate-y-1/2 text-cyan-vivid/30 text-[10px]">◀</div>
      <div class="absolute right-1 top-1/2 -translate-y-1/2 text-cyan-vivid/30 text-[10px]">▶</div>
    </div>
    <!-- 摇杆球 -->
    <div
      class="absolute w-12 h-12 rounded-full bg-gradient-to-br from-cyan-vivid to-violet-vivid shadow-lg border-2 border-white/50 pointer-events-none transition-transform duration-75"
      :class="{ 'scale-110': isActive }"
      :style="{ transform: `translate(${knobX}px, ${knobY}px)` }"
    ></div>
  </div>
</template>
