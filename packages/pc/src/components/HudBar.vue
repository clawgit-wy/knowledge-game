<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  hp: number
  energy: number
  maxEnergy: number
  chapterTitle: string
  isPaused: boolean
}>()

const emit = defineEmits<{
  togglePause: []
}>()

const hpColor = computed(() => {
  if (props.hp > 60) return 'bg-green-400'
  if (props.hp > 30) return 'bg-lemon'
  return 'bg-coral'
})

const hpWidth = computed(() => `${Math.max(0, props.hp)}%`)
</script>

<template>
  <div
    class="absolute top-4 left-4 right-4 z-10 flex justify-between items-center pointer-events-none"
  >
    <!-- 左侧：章节与状态 -->
    <div
      class="glass-panel px-5 py-3 rounded-2xl flex items-center gap-5 pointer-events-auto"
    >
      <span class="font-display font-bold text-cyan-vivid text-base">
        🏰 {{ chapterTitle }}
      </span>

      <div class="flex items-center gap-2">
        <span class="text-sm">❤️</span>
        <div class="w-24 h-3 bg-slate-200 rounded-full overflow-hidden">
          <div
            :class="['h-full rounded-full transition-all duration-300', hpColor]"
            :style="{ width: hpWidth }"
          ></div>
        </div>
        <span class="text-xs font-display text-slate-600 w-8">{{ hp }}</span>
      </div>

      <div class="flex items-center gap-1">
        <span class="text-sm">⚡</span>
        <span class="font-display text-violet-vivid font-bold text-sm">
          {{ energy }}/{{ maxEnergy }}
        </span>
      </div>
    </div>

    <!-- 右侧：暂停按钮 -->
    <button
      @click="emit('togglePause')"
      class="glass-panel px-4 py-2.5 rounded-xl font-display text-cyan-vivid hover:bg-cyan-vivid hover:text-white transition pointer-events-auto flex items-center gap-2"
    >
      <span v-if="isPaused">▶️ 继续</span>
      <span v-else>⏸️ 暂停</span>
    </button>
  </div>
</template>
