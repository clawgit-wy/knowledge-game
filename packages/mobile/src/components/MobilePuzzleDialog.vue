<script setup lang="ts">
import { ref } from 'vue'
import type { MazeNode, Skill } from '@knowledge-game/shared/types/level'
import GgbCanvas from '@knowledge-game/shared/components/GgbCanvas.vue'

const props = defineProps<{
  gateNode: MazeNode
  energy: number
}>()

const emit = defineEmits<{
  win: []
  retreat: []
  useSkill: [skill: Skill]
}>()

const ggbRef = ref<InstanceType<typeof GgbCanvas> | null>(null)

function handleSkill(skill: Skill) {
  if (props.energy >= skill.costEnergy) {
    skill.ggbCommands.forEach((cmd) => ggbRef.value?.evalCommand(cmd))
    emit('useSkill', skill)
  }
}
</script>

<template>
  <Transition name="slide-up">
    <div class="absolute inset-0 z-50 flex flex-col bg-sky-base/95 backdrop-blur-md">
      <!-- 头部（安全区域顶部） -->
      <div class="pt-safe flex-shrink-0">
        <div class="px-4 py-3 flex items-center justify-between gap-3">
          <h3 class="font-display font-bold text-cyan-vivid text-sm flex-1 min-w-0 truncate">
            🔒 {{ gateNode.question?.title }}
          </h3>
          <button
            @click="emit('retreat')"
            class="flex-shrink-0 min-h-[44px] min-w-[60px] text-slate-500 text-xs px-3 bg-slate-200/70 rounded-xl active:scale-95 transition font-display"
          >
            撤退
          </button>
        </div>
      </div>

      <!-- 题干 -->
      <div class="px-4 pb-2 flex-shrink-0">
        <p class="text-slate-700 text-[13px] leading-relaxed font-body bg-white/60 rounded-2xl p-3">
          {{ gateNode.question?.stem }}
        </p>
      </div>

      <!-- GeoGebra 画布（弹性填充） -->
      <div class="flex-1 overflow-y-auto px-4 pb-2 min-h-0">
        <GgbCanvas
          v-if="gateNode.ggbConfig"
          ref="ggbRef"
          :config="gateNode.ggbConfig"
          :standard-answer="gateNode.question?.standardAnswer || ''"
          @win="emit('win')"
        />
      </div>

      <!-- 技能卡（安全区域底部） -->
      <div
        v-if="gateNode.skills?.length"
        class="pb-safe px-4 pt-2 pb-3 flex gap-2 flex-shrink-0 bg-white/30"
      >
        <button
          v-for="skill in gateNode.skills"
          :key="skill.id"
          @click="handleSkill(skill)"
          :disabled="energy < skill.costEnergy"
          :class="[
            'flex-1 min-h-[48px] rounded-2xl font-display text-xs transition active:scale-95 flex flex-col items-center justify-center gap-0.5',
            energy >= skill.costEnergy
              ? 'bg-gradient-to-r from-violet-vivid to-cyan-vivid text-white shadow-md'
              : 'bg-slate-200 text-slate-400',
          ]"
        >
          <span>🪄 {{ skill.name }}</span>
          <span class="text-[10px] opacity-80">⚡{{ skill.costEnergy }}</span>
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.slide-up-enter-active {
  transition: transform 0.3s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.3s ease;
}
.slide-up-leave-active {
  transition: transform 0.2s ease, opacity 0.2s ease;
}
.slide-up-enter-from {
  transform: translateY(100%);
  opacity: 0;
}
.slide-up-leave-to {
  transform: translateY(100%);
  opacity: 0;
}
</style>
