<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  hp: number
  energy: number
  maxEnergy: number
  chapterTitle: string
}>()

const emit = defineEmits<{
  togglePause: []
}>()

const hpColor = computed(() => {
  if (props.hp > 60) return 'bg-green-400'
  if (props.hp > 30) return 'bg-lemon'
  return 'bg-coral'
})
</script>

<template>
  <div
    class="absolute top-safe left-2 right-2 z-10 flex items-center justify-between gap-2 pointer-events-none"
  >
    <!-- 左侧状态 -->
    <div
      class="glass-panel px-3 py-2 rounded-2xl flex items-center gap-2.5 pointer-events-auto min-h-[40px]"
    >
      <!-- HP -->
      <div class="flex items-center gap-1.5">
        <span class="text-sm leading-none">❤️</span>
        <div class="w-20 h-2.5 bg-slate-200 rounded-full overflow-hidden">
          <div
            :class="['h-full rounded-full transition-all duration-300', hpColor]"
            :style="{ width: Math.max(0, hp) + '%' }"
          ></div>
        </div>
      </div>
      <!-- 分隔线 -->
      <div class="w-px h-4 bg-slate-300/50"></div>
      <!-- 灵感 -->
      <div class="flex items-center gap-1">
        <span class="text-sm leading-none">⚡</span>
        <span class="font-display text-violet-vivid font-bold text-xs">{{ energy }}/{{ maxEnergy }}</span>
      </div>
    </div>

    <!-- 暂停按钮（≥44px 触控热区） -->
    <button
      @click="emit('togglePause')"
      class="glass-panel w-11 h-11 rounded-2xl flex items-center justify-center text-lg pointer-events-auto active:scale-90 transition flex-shrink-0"
      aria-label="暂停"
    >
      ⏸️
    </button>
  </div>
</template>
