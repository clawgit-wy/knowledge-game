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

const ggbCanvasRef = ref<InstanceType<typeof GgbCanvas> | null>(null)

function handleSkill(skill: Skill) {
  if (props.energy >= skill.costEnergy) {
    // 执行 GeoGebra 命令
    skill.ggbCommands.forEach((cmd) => ggbCanvasRef.value?.evalCommand(cmd))
    emit('useSkill', skill)
  }
}

function handleWin() {
  emit('win')
}
</script>

<template>
  <Transition name="bounce">
    <div
      class="absolute inset-0 bg-slate-950/40 backdrop-blur-md flex items-center justify-center z-50 p-6"
    >
      <div
        class="glass-panel rounded-3xl w-[840px] max-w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <!-- 弹窗头部 -->
        <div
          class="px-6 py-4 border-b border-cyan-200/50 flex justify-between items-center bg-gradient-to-r from-cyan-vivid/10 to-violet-vivid/10"
        >
          <h3 class="text-lg font-display font-bold text-cyan-vivid">
            🔒 {{ gateNode.question?.title }}
          </h3>
          <span class="text-sm text-slate-500 font-body">
            解开机关以继续探索
          </span>
        </div>

        <!-- 中部：题干与 GeoGebra 画布 -->
        <div class="p-6 flex-1 overflow-y-auto flex flex-col gap-4">
          <p class="text-slate-700 text-base leading-relaxed font-body bg-white/50 rounded-xl p-4">
            {{ gateNode.question?.stem }}
          </p>

          <!-- GeoGebra 组件 -->
          <GgbCanvas
            v-if="gateNode.ggbConfig"
            ref="ggbCanvasRef"
            :config="gateNode.ggbConfig"
            :standard-answer="gateNode.question?.standardAnswer || ''"
            @win="handleWin"
          />
        </div>

        <!-- 底部：技能卡与退出 -->
        <div
          class="px-6 py-4 border-t border-cyan-200/50 flex justify-between items-center bg-white/30"
        >
          <!-- 技能卡 -->
          <div class="flex gap-2 flex-wrap">
            <button
              v-for="skill in gateNode.skills"
              :key="skill.id"
              @click="handleSkill(skill)"
              :disabled="energy < skill.costEnergy"
              :class="[
                'px-3 py-2 rounded-xl font-display text-sm transition flex items-center gap-1.5',
                energy >= skill.costEnergy
                  ? 'bg-gradient-to-r from-violet-vivid to-cyan-vivid text-white hover:opacity-90 btn-glow'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed',
              ]"
            >
              🪄 {{ skill.name }}
              <span class="text-xs opacity-80">⚡{{ skill.costEnergy }}</span>
            </button>
          </div>

          <!-- 退出 -->
          <button
            @click="emit('retreat')"
            class="px-4 py-2 bg-slate-200 text-slate-600 rounded-xl font-display text-sm hover:bg-slate-300 transition"
          >
            暂时撤退
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.bounce-enter-active {
  animation: bounce-in 0.4s ease;
}
.bounce-leave-active {
  animation: bounce-in 0.3s ease reverse;
}
@keyframes bounce-in {
  0% {
    transform: scale(0.8);
    opacity: 0;
  }
  50% {
    transform: scale(1.03);
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}
</style>
