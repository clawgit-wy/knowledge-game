// 关卡配置类型定义

export interface WinCondition {
  /** GeoGebra 中需要检测的目标变量名 */
  ggbTargetVar: string
  /** 期望的值 */
  expectedValue: number
  /** 容差范围，默认为 0.5 */
  tolerance?: number
}

export interface GgbConfig {
  /** 是否使用 GeoGebra */
  useGgb: boolean
  /** GeoGebra 初始化命令列表 */
  initCommands: string[]
  /** 胜利条件 */
  winCondition: WinCondition
}

export interface Skill {
  /** 技能唯一标识 */
  id: string
  /** 技能名称 */
  name: string
  /** 消耗灵感点数 */
  costEnergy: number
  /** 执行的 GeoGebra 命令列表 */
  ggbCommands: string[]
}

export interface Question {
  /** 题目标题 */
  title: string
  /** 题干描述 */
  stem: string
  /** 标准答案 */
  standardAnswer: string
}

export interface MazeNode {
  /** 在迷宫网格中的坐标 [x, z] */
  gridCoord: [number, number]
  /** 节点类型 */
  nodeType: 'knowledge_gate' | 'chest' | 'boss'
  /** 门唯一标识（gate/boss 类型使用） */
  gateId?: string
  /** 题目信息（由 LevelLoader 从 questionRef 加载） */
  question?: Question
  /** GeoGebra 配置（由 LevelLoader 从 questionRef 加载） */
  ggbConfig?: GgbConfig
  /** 可用技能卡列表（由 LevelLoader 从 skillRefs 加载） */
  skills?: Skill[]
  /** 题目文件引用（index.json 中使用，不加 .json 后缀） */
  questionRef?: string
  /** 技能文件引用列表（index.json 中使用，不加 .json 后缀） */
  skillRefs?: string[]
  /** 奖励 */
  reward?: {
    /** 灵感点奖励 */
    energy?: number
  }
}

export interface LevelConfig {
  /** 关卡唯一标识 */
  levelId: string
  /** 章节编号 */
  chapter: number
  /** 章节标题 */
  chapterTitle: string
  /** 迷宫网格尺寸 */
  mazeDimension: {
    width: number
    height: number
  }
  /** 迷宫拓扑数组 (0=通路, 1=墙壁) */
  mazeGrid: number[][]
  /** 滚球起始坐标 [x, z] */
  startCoord: [number, number]
  /** 终点坐标 [x, z] */
  exitCoord: [number, number]
  /** 迷宫特殊节点 */
  mazeNodes: MazeNode[]
}

/** 关卡完成记录 */
export interface LevelRecord {
  /** 星级评价 (1-3) */
  stars: number
  /** 用时（秒） */
  timeUsed: number
  /** 剩余 HP */
  hpRemaining: number
}
