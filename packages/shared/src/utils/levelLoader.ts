import type { LevelConfig, MazeNode, Question, GgbConfig, Skill } from '../types/level'
import { REMOTE_BASE_URL, USE_REMOTE } from '../config/remote'

// 题目文件结构
interface QuestionFile {
  question: Question
  ggbConfig: GgbConfig
}

// 关卡清单条目
interface ManifestEntry {
  levelId: string
  folder: string
  chapter: number
  chapterTitle: string
}

// 关卡清单
interface Manifest {
  version: string
  levels: ManifestEntry[]
}

// 本地资源：使用 import.meta.glob 打包所有 JSON（作为远程失败时的降级）
const localFiles = import.meta.glob<{ default: Record<string, unknown> }>(
  '../assets/levels/**/*.json',
  { eager: true },
)

// 缓存：已加载的关卡
const levelCache = new Map<string, LevelConfig>()

// 关卡清单缓存
let manifestCache: ManifestEntry[] | null = null

/** 从远程获取 JSON */
async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${url}`)
  return res.json() as Promise<T>
}

/** 从本地打包资源获取 JSON */
function getLocalJson<T>(folder: string, fileName: string): T | null {
  const path = `../assets/levels/${folder}/${fileName}`
  const mod = localFiles[path]
  return mod ? (mod.default as unknown as T) : null
}

/** 获取本地 manifest */
function getLocalManifest(): ManifestEntry[] {
  const mod = localFiles['../assets/levels/manifest.json']
  if (mod) {
    return (mod.default as unknown as Manifest).levels
  }
  // 降级：扫描本地 index.json 文件
  const entries: ManifestEntry[] = []
  for (const path of Object.keys(localFiles)) {
    if (path.endsWith('/index.json')) {
      const data = localFiles[path].default as unknown as LevelConfig
      const folder = path.match(/levels\/([^/]+)\/index\.json/)?.[1] || ''
      entries.push({
        levelId: data.levelId,
        folder,
        chapter: data.chapter,
        chapterTitle: data.chapterTitle,
      })
    }
  }
  return entries.sort((a, b) => a.chapter - b.chapter)
}

export class LevelLoader {
  /** 获取所有关卡信息（先远程清单，后本地降级） */
  static async loadManifest(): Promise<ManifestEntry[]> {
    if (manifestCache) return manifestCache

    if (USE_REMOTE) {
      try {
        const manifest = await fetchJson<Manifest>(
          `${REMOTE_BASE_URL}/levels/manifest.json`,
        )
        manifestCache = manifest.levels
        return manifestCache
      } catch (e) {
        console.warn('[LevelLoader] 远程清单获取失败，使用本地清单', e)
      }
    }

    manifestCache = getLocalManifest()
    return manifestCache
  }

  /** 同步获取本地清单（用于初始化） */
  static getLocalManifest(): ManifestEntry[] {
    return getLocalManifest()
  }

  /** 加载单个关卡（远程优先，本地降级） */
  static async loadLevel(levelId: string): Promise<LevelConfig | undefined> {
    if (levelCache.has(levelId)) return levelCache.get(levelId)

    const manifest = await this.loadManifest()
    const entry = manifest.find((m) => m.levelId === levelId)
    if (!entry) return undefined

    let levelData: LevelConfig | null = null

    // 1. 尝试远程获取 index.json
    if (USE_REMOTE) {
      try {
        levelData = await fetchJson<LevelConfig>(
          `${REMOTE_BASE_URL}/levels/${entry.folder}/index.json`,
        )
      } catch (e) {
        console.warn(`[LevelLoader] 远程加载 ${levelId} 失败，使用本地资源`, e)
      }
    }

    // 2. 本地降级
    if (!levelData) {
      levelData = getLocalJson<LevelConfig>(entry.folder, 'index.json')
    }

    if (!levelData) return undefined

    // 组装节点：加载题目和技能文件
    const assembledNodes = await Promise.all(
      levelData.mazeNodes.map((node) =>
        this.assembleNode(node, entry.folder),
      ),
    )

    const level: LevelConfig = {
      ...levelData,
      mazeNodes: assembledNodes,
    }

    levelCache.set(levelId, level)
    return level
  }

  /** 组装单个节点：加载题目和技能 */
  private static async assembleNode(
    node: MazeNode,
    folder: string,
  ): Promise<MazeNode> {
    const assembled: MazeNode = { ...node }

    // 加载题目文件
    if (node.questionRef) {
      let questionData: QuestionFile | null = null

      if (USE_REMOTE) {
        try {
          questionData = await fetchJson<QuestionFile>(
            `${REMOTE_BASE_URL}/levels/${folder}/${node.questionRef}.json`,
          )
        } catch {
          // 降级到本地
        }
      }

      if (!questionData) {
        questionData = getLocalJson<QuestionFile>(folder, `${node.questionRef}.json`)
      }

      if (questionData) {
        assembled.question = questionData.question
        assembled.ggbConfig = questionData.ggbConfig
      }
    }

    // 加载技能文件
    if (node.skillRefs && node.skillRefs.length > 0) {
      const skills: Skill[] = []

      for (const ref of node.skillRefs) {
        let skillData: Skill | null = null

        if (USE_REMOTE) {
          try {
            skillData = await fetchJson<Skill>(
              `${REMOTE_BASE_URL}/levels/${folder}/${ref}.json`,
            )
          } catch {
            // 降级到本地
          }
        }

        if (!skillData) {
          skillData = getLocalJson<Skill>(folder, `${ref}.json`)
        }

        if (skillData) skills.push(skillData)
      }

      if (skills.length > 0) assembled.skills = skills
    }

    return assembled
  }

  /** 预加载所有关卡（启动时可选调用） */
  static async preloadAll(): Promise<LevelConfig[]> {
    const manifest = await this.loadManifest()
    const levels = await Promise.all(
      manifest.map((m) => this.loadLevel(m.levelId)),
    )
    return levels.filter((l): l is LevelConfig => l !== undefined)
  }
}
