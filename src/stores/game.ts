import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { LevelConfig, LevelRecord } from '@/types/level'
import level1 from '@/assets/levels/level1.json'
import level2 from '@/assets/levels/level2.json'

const allLevels: LevelConfig[] = [level1 as LevelConfig, level2 as LevelConfig]

export const useGameStore = defineStore('game', () => {
  const playerHp = ref(100)
  const playerEnergy = ref(3)
  const maxEnergy = ref(5)

  const currentLevelId = ref<string>('')
  const currentLevel = ref<LevelConfig | null>(null)
  const unlockedLevels = ref<string[]>(['GEO-101'])

  const isPaused = ref(false)
  const activeGateId = ref<string | null>(null)
  const collectedChestIds = ref<string[]>([])
  const startTime = ref(0)
  const elapsedTime = ref(0)

  const levelRecords = ref<Record<string, LevelRecord>>({})

  const allLevelInfos = computed(() =>
    allLevels.map((l) => ({
      levelId: l.levelId,
      chapter: l.chapter,
      chapterTitle: l.chapterTitle,
      isUnlocked: unlockedLevels.value.includes(l.levelId),
      record: levelRecords.value[l.levelId] || null,
    })),
  )

  const activeGateNode = computed(() => {
    if (!activeGateId.value || !currentLevel.value) return null
    return (
      currentLevel.value.mazeNodes.find(
        (n) => n.gateId === activeGateId.value,
      ) || null
    )
  })

  function loadLevel(levelId: string) {
    const level = allLevels.find((l) => l.levelId === levelId)
    if (level) {
      currentLevel.value = level
      currentLevelId.value = levelId
      playerHp.value = 100
      playerEnergy.value = 3
      collectedChestIds.value = []
      isPaused.value = false
      activeGateId.value = null
      startTime.value = Date.now()
      elapsedTime.value = 0
    }
  }

  function setActiveGate(gateId: string | null) {
    activeGateId.value = gateId
  }

  function collectChest(chestId: string, energy: number) {
    if (!collectedChestIds.value.includes(chestId)) {
      collectedChestIds.value.push(chestId)
      playerEnergy.value = Math.min(maxEnergy.value, playerEnergy.value + energy)
    }
  }

  function useSkillEnergy(cost: number): boolean {
    if (playerEnergy.value >= cost) {
      playerEnergy.value -= cost
      return true
    }
    return false
  }

  function takeDamage(amount: number) {
    playerHp.value = Math.max(0, playerHp.value - amount)
  }

  function togglePause() {
    isPaused.value = !isPaused.value
  }

  function completeLevel() {
    elapsedTime.value = Math.floor((Date.now() - startTime.value) / 1000)
    const stars = playerHp.value > 80 ? 3 : playerHp.value > 50 ? 2 : 1

    levelRecords.value[currentLevelId.value] = {
      stars,
      timeUsed: elapsedTime.value,
      hpRemaining: playerHp.value,
    }

    const currentIdx = allLevels.findIndex(
      (l) => l.levelId === currentLevelId.value,
    )
    if (currentIdx >= 0 && currentIdx < allLevels.length - 1) {
      const nextLevelId = allLevels[currentIdx + 1].levelId
      if (!unlockedLevels.value.includes(nextLevelId)) {
        unlockedLevels.value.push(nextLevelId)
      }
    }
  }

  function getNextLevelId(): string | null {
    const currentIdx = allLevels.findIndex(
      (l) => l.levelId === currentLevelId.value,
    )
    if (currentIdx >= 0 && currentIdx < allLevels.length - 1) {
      return allLevels[currentIdx + 1].levelId
    }
    return null
  }

  return {
    playerHp,
    playerEnergy,
    maxEnergy,
    currentLevelId,
    currentLevel,
    unlockedLevels,
    isPaused,
    activeGateId,
    activeGateNode,
    collectedChestIds,
    startTime,
    elapsedTime,
    levelRecords,
    allLevelInfos,
    loadLevel,
    setActiveGate,
    collectChest,
    useSkillEnergy,
    takeDamage,
    togglePause,
    completeLevel,
    getNextLevelId,
  }
})
