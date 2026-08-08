import type { LevelConfig, MazeNode, Question, GgbConfig, Skill } from '@/types/level'

// 题目文件结构
interface QuestionFile {
  question: Question
  ggbConfig: GgbConfig
}

// 使用 import.meta.glob 加载所有关卡 JSON 文件（eager 模式，构建时打包）
const allLevelFiles = import.meta.glob<{ default: Record<string, unknown> }>(
  '../assets/levels/**/*.json',
  { eager: true },
)

/**
 * 关卡加载器：从 levels/ 目录下的文件夹中组装关卡配置
 * 目录结构：
 *   levels/level1/index.json        - 迷宫拓扑 + 节点引用
 *   levels/level1/gate_a.json       - 题目 + GeoGebra 配置
 *   levels/level1/skill_xxx.json    - 技能卡定义
 */
export class LevelLoader {
  private static levels: LevelConfig[] | null = null

  /** 加载所有关卡（惰性单例） */
  static loadAll(): LevelConfig[] {
    if (this.levels) return this.levels

    const levels: LevelConfig[] = []

    // 筛选所有 index.json 文件
    for (const [path, module] of Object.entries(allLevelFiles)) {
      if (!path.endsWith('index.json')) continue

      const data = module.default as unknown as LevelConfig
      const folder = path.substring(0, path.lastIndexOf('/'))

      // 组装每个节点的题目和技能
      const assembledNodes = data.mazeNodes.map((node) =>
        this.assembleNode(node, folder),
      )

      levels.push({
        ...data,
        mazeNodes: assembledNodes,
      })
    }

    // 按章节排序
    levels.sort((a, b) => a.chapter - b.chapter)
    this.levels = levels
    return levels
  }

  /** 组装单个节点：从引用文件加载题目和技能 */
  private static assembleNode(node: MazeNode, folder: string): MazeNode {
    const assembled: MazeNode = { ...node }

    // 加载题目文件
    if (node.questionRef) {
      const filePath = `${folder}/${node.questionRef}.json`
      const module = allLevelFiles[filePath]
      if (module) {
        const data = module.default as unknown as QuestionFile
        assembled.question = data.question
        assembled.ggbConfig = data.ggbConfig
      }
    }

    // 加载技能文件
    if (node.skillRefs && node.skillRefs.length > 0) {
      assembled.skills = node.skillRefs
        .map((ref) => {
          const filePath = `${folder}/${ref}.json`
          const module = allLevelFiles[filePath]
          return module ? (module.default as unknown as Skill) : null
        })
        .filter((s): s is Skill => s !== null)
    }

    return assembled
  }

  /** 根据 ID 获取单个关卡 */
  static getById(levelId: string): LevelConfig | undefined {
    return this.loadAll().find((l) => l.levelId === levelId)
  }
}
