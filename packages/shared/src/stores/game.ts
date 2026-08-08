import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { LevelConfig, LevelRecord } from '../types/level'
import { LevelLoader } from '../utils/levelLoader'

// 本地清单（同步可用，用于初始展示）
const localManifest = LevelLoader.getLocalManifest()

export const useGameStore = defineStore('game', () => {
  const playerHp = ref(100)
  const playerEnergy = ref(3)
  const maxEnergy = ref(5)

  const currentLevelId = ref<string>('')
  const currentLevel = ref<LevelConfig | null>(null)
  const unlockedLevels = ref<string[]>(['GEO-101'])
  const isLoadingLevel = ref(false)

  const isPaused = ref(false)
  const activeGateId = ref<string | null>(null)
  const collectedChestIds = ref<string[]>([])
  const startTime = ref(0)
  const elapsedTime = ref(0)

  const levelRecords = ref<Record<string, LevelRecord>>({})

  // 关卡列表信息（基于本地清单，立即可用）
  const allLevelInfos = computed(() =>
    localManifest.map((entry) => ({
      levelId: entry.levelId,
      chapter: entry.chapter,
      chapterTitle: entry.chapterTitle,
      isUnlocked: unlockedLevels.value.includes(entry.levelId),
      record: levelRecords.value[entry.levelId] || null,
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

  // 异步加载关卡（远程优先，本地降级）
  async function loadLevel(levelId: string) {
    isLoadingLevel.value = true
    try {
      const level = await LevelLoader.loadLevel(levelId)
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
    } finally {
      isLoadingLevel.value = false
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

    const currentIdx = localManifest.findIndex(
      (m) => m.levelId === currentLevelId.value,
    )
    if (currentIdx >= 0 && currentIdx < localManifest.length - 1) {
      const nextLevelId = localManifest[currentIdx + 1].levelId
      if (!unlockedLevels.value.includes(nextLevelId)) {
        unlockedLevels.value.push(nextLevelId)
      }
    }
  }

  function getNextLevelId(): string | null {
    const currentIdx = localManifest.findIndex(
      (m) => m.levelId === currentLevelId.value,
    )
    if (currentIdx >= 0 && currentIdx < localManifest.length - 1) {
      return localManifest[currentIdx + 1].levelId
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
    isLoadingLevel,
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
