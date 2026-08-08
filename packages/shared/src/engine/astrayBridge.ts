import * as THREE from 'three'
import * as CANNON from 'cannon-es'
import type { LevelConfig } from '../types/level'

const CELL_SIZE = 4
const BALL_RADIUS = 0.8
const WALL_HEIGHT = 3
const FORCE_MAGNITUDE = 28

// 扩展 Body 类型以支持自定义数据
interface GameBody extends CANNON.Body {
  userData?: {
    isGate?: boolean
    isUnlocked?: boolean
    gateId?: string
    isChest?: boolean
    isCollected?: boolean
    chestId?: string
    energy?: number
    isExit?: boolean
  }
}

interface EngineOptions {
  levelJson: LevelConfig
  onHitGate: (gateId: string) => void
  onCollectChest: (chestId: string, energy: number) => void
  onReachExit: () => void
}

interface GateObject {
  mesh: THREE.Mesh
  body: GameBody
  gateId: string
  isUnlocked: boolean
}

interface ChestObject {
  group: THREE.Group
  body: GameBody
  chestId: string
  isCollected: boolean
  energy: number
}

export class AstrayGgbEngine {
  private container: HTMLElement
  private options: EngineOptions
  private isPaused = false
  private isDisposed = false

  private scene!: THREE.Scene
  private camera!: THREE.PerspectiveCamera
  private renderer!: THREE.WebGLRenderer
  private world!: CANNON.World
  private ballBody!: CANNON.Body
  private ballMesh!: THREE.Mesh

  private gates = new Map<string, GateObject>()
  private chests = new Map<string, ChestObject>()
  private exitBody: GameBody | null = null
  private exitMesh: THREE.Mesh | null = null

  private keys: Record<string, boolean> = {}
  private clock = new THREE.Clock()
  private animationId = 0
  private gateCooldown = false

  // 摇杆输入（移动端）
  private joystickX = 0
  private joystickZ = 0
  private joystickActive = false

  // 相机固定参数
  private camRadius = 50

  private readonly gridToWorld = (gridX: number, gridZ: number): [number, number] => {
    const level = this.options.levelJson
    const rawX = (gridX - (level.mazeDimension.width - 1) / 2) * CELL_SIZE
    const rawZ = (gridZ - (level.mazeDimension.height - 1) / 2) * CELL_SIZE
    // 旋转90度：交换 X 和 Z
    return [rawZ, -rawX]
  }

  constructor(container: HTMLElement, options: EngineOptions) {
    this.container = container
    this.options = options
    this.initThree()
    this.initCannon()
    this.buildMaze()
    this.updateCameraToFitMaze()
    this.bindKeys()
    this.animate()

    // 延迟重新计算：等待 DOM 完全布局后修正容器尺寸与相机
    setTimeout(() => {
      this.onResize()
    }, 200)
  }

  // 根据迷宫尺寸自动计算相机高度，确保全部可见
  private updateCameraToFitMaze() {
    const level = this.options.levelJson
    // 旋转90度后：X轴对应 mazeHeight，Z轴对应 mazeWidth
    const worldX = level.mazeDimension.height * CELL_SIZE
    const worldZ = level.mazeDimension.width * CELL_SIZE
    // 容器尺寸为 0 时使用窗口尺寸作为回退
    const cw = this.container.clientWidth || window.innerWidth
    const ch = this.container.clientHeight || window.innerHeight
    const aspect = cw / ch
    const fov = (60 * Math.PI) / 180
    const halfFov = fov / 2
    // Z轴对应画面高度，X轴对应画面宽度
    const radiusForZ = worldZ / (2 * Math.tan(halfFov))
    const radiusForX = worldX / (2 * Math.tan(halfFov) * aspect)
    // 取较大值并留 25% 余量
    this.camRadius = Math.max(radiusForZ, radiusForX) * 1.25
    // 同步更新相机
    this.camera.aspect = aspect
    this.camera.updateProjectionMatrix()
  }

  // ===== Three.js 初始化 =====
  private initThree() {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0xe0f2fe)
    // 雾效远距离设大，避免俯视时迷宫被雾遮挡
    this.scene.fog = new THREE.Fog(0xe0f2fe, 50, 200)

    const width = this.container.clientWidth || window.innerWidth
    const height = this.container.clientHeight || window.innerHeight

    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 200)
    // 正上方俯视：设置 up 向量避免歧义（-Z 为画面上方）
    this.camera.up.set(0, 0, -1)
    // 初始位置与固定参数匹配
    this.camera.position.set(0, 50, 0)
    this.camera.lookAt(0, 0, 0)

    this.renderer = new THREE.WebGLRenderer({ antialias: true })
    this.renderer.setSize(width, height)
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.container.appendChild(this.renderer.domElement)

    // 环境光 - 明亮暖白
    const ambient = new THREE.AmbientLight(0xfffbeb, 0.7)
    this.scene.add(ambient)

    // 方向光 - 从斜上方照射
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.0)
    dirLight.position.set(10, 20, 10)
    dirLight.castShadow = true
    dirLight.shadow.mapSize.set(2048, 2048)
    dirLight.shadow.camera.left = -30
    dirLight.shadow.camera.right = 30
    dirLight.shadow.camera.top = 30
    dirLight.shadow.camera.bottom = -30
    this.scene.add(dirLight)

    // 半球光增加天空色调
    const hemiLight = new THREE.HemisphereLight(0x87ceeb, 0xfef3c7, 0.4)
    this.scene.add(hemiLight)

    window.addEventListener('resize', this.onResize)
  }

  // ===== Cannon.js 物理初始化 =====
  private initCannon() {
    this.world = new CANNON.World()
    this.world.gravity.set(0, -20, 0)
    this.world.broadphase = new CANNON.NaiveBroadphase()
    ;(this.world.solver as CANNON.GSSolver).iterations = 10
  }

  // ===== 构建迷宫 =====
  private buildMaze() {
    const level = this.options.levelJson
    const { mazeGrid, mazeDimension } = level

    // 地面
    const floorW = mazeDimension.width * CELL_SIZE
    const floorH = mazeDimension.height * CELL_SIZE
    const floorGeo = new THREE.PlaneGeometry(floorW, floorH)
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf0f9ff,
      roughness: 0.8,
      metalness: 0.1,
    })
    const floorMesh = new THREE.Mesh(floorGeo, floorMat)
    floorMesh.rotation.x = -Math.PI / 2
    floorMesh.receiveShadow = true
    this.scene.add(floorMesh)

    const floorBody = new CANNON.Body({ mass: 0 })
    floorBody.addShape(new CANNON.Plane())
    floorBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
    this.world.addBody(floorBody)

    // 网格线装饰
    const gridHelper = new THREE.GridHelper(
      Math.max(floorW, floorH),
      Math.max(mazeDimension.width, mazeDimension.height),
      0x06b6d4,
      0xbae6fd,
    )
    this.scene.add(gridHelper)

    // 墙壁
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      roughness: 0.4,
      metalness: 0.3,
    })
    const wallEdgeMat = new THREE.LineBasicMaterial({ color: 0x8b5cf6 })

    for (let z = 0; z < mazeDimension.height; z++) {
      for (let x = 0; x < mazeDimension.width; x++) {
        if (mazeGrid[z][x] === 1) {
          const [wx, wz] = this.gridToWorld(x, z)
          const wallGeo = new THREE.BoxGeometry(CELL_SIZE, WALL_HEIGHT, CELL_SIZE)
          const mesh = new THREE.Mesh(wallGeo, wallMat)
          mesh.position.set(wx, WALL_HEIGHT / 2, wz)
          mesh.castShadow = true
          mesh.receiveShadow = true
          this.scene.add(mesh)

          // 边缘线
          const edges = new THREE.LineSegments(
            new THREE.EdgesGeometry(wallGeo),
            wallEdgeMat,
          )
          edges.position.copy(mesh.position)
          this.scene.add(edges)

          // 物理刚体
          const body = new CANNON.Body({ mass: 0 })
          body.addShape(
            new CANNON.Box(new CANNON.Vec3(CELL_SIZE / 2, WALL_HEIGHT / 2, CELL_SIZE / 2)),
          )
          body.position.set(wx, WALL_HEIGHT / 2, wz)
          this.world.addBody(body)
        }
      }
    }

    // 滚球
    const ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 32, 32)
    const ballMat = new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      roughness: 0.2,
      metalness: 0.8,
      emissive: 0x4c1d95,
      emissiveIntensity: 0.2,
    })
    this.ballMesh = new THREE.Mesh(ballGeo, ballMat)
    this.ballMesh.castShadow = true
    this.scene.add(this.ballMesh)

    const [sx, sz] = this.gridToWorld(level.startCoord[0], level.startCoord[1])
    this.ballBody = new CANNON.Body({
      mass: 1,
      shape: new CANNON.Sphere(BALL_RADIUS),
      position: new CANNON.Vec3(sx, BALL_RADIUS + 0.5, sz),
      material: new CANNON.Material({ friction: 0.3, restitution: 0.4 }),
    })
    this.ballBody.linearDamping = 0.35
    this.world.addBody(this.ballBody)

    // 碰撞监听
    this.ballBody.addEventListener('collide', (e: { body: CANNON.Body }) => {
      const target = e.body as GameBody
      if (target.userData?.isGate && !target.userData.isUnlocked) {
        if (this.gateCooldown) return
        this.pause()
        this.options.onHitGate(target.userData.gateId!)
      } else if (target.userData?.isChest && !target.userData.isCollected) {
        target.userData.isCollected = true
        this.options.onCollectChest(
          target.userData.chestId!,
          target.userData.energy!,
        )
        this.removeChest(target.userData.chestId!)
      } else if (target.userData?.isExit) {
        this.pause()
        this.options.onReachExit()
      }
    })

    // 特殊节点
    for (const node of level.mazeNodes) {
      const [nx, nz] = this.gridToWorld(node.gridCoord[0], node.gridCoord[1])
      if (node.nodeType === 'knowledge_gate' || node.nodeType === 'boss') {
        this.createGate(nx, nz, node)
      } else if (node.nodeType === 'chest') {
        this.createChest(nx, nz, node)
      }
    }

    // 终点传送门
    const [ex, ez] = this.gridToWorld(level.exitCoord[0], level.exitCoord[1])
    this.createExit(ex, ez)
  }

  // ===== 创建门 =====
  private createGate(wx: number, wz: number, node: LevelConfig['mazeNodes'][0]) {
    const isBoss = node.nodeType === 'boss'
    const color = isBoss ? 0xf97316 : 0x22d3ee
    const emissive = isBoss ? 0xea580c : 0x0891b2

    const geo = new THREE.BoxGeometry(CELL_SIZE * 0.85, WALL_HEIGHT, CELL_SIZE * 0.3)
    const mat = new THREE.MeshStandardMaterial({
      color,
      transparent: true,
      opacity: 0.75,
      emissive,
      emissiveIntensity: 0.4,
      roughness: 0.3,
      metalness: 0.5,
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.position.set(wx, WALL_HEIGHT / 2, wz)
    mesh.castShadow = true
    this.scene.add(mesh)

    // 发光边缘
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: isBoss ? 0xfacc15 : 0xffffff }),
    )
    edges.position.copy(mesh.position)
    this.scene.add(edges)

    // 点光源
    const pointLight = new THREE.PointLight(color, 1.5, 8)
    pointLight.position.set(wx, WALL_HEIGHT, wz)
    this.scene.add(pointLight)

    const body = new CANNON.Body({ mass: 0 }) as GameBody
    body.addShape(new CANNON.Box(new CANNON.Vec3(CELL_SIZE * 0.42, WALL_HEIGHT / 2, CELL_SIZE * 0.15)))
    body.position.set(wx, WALL_HEIGHT / 2, wz)
    body.userData = {
      isGate: true,
      isUnlocked: false,
      gateId: node.gateId,
    }
    this.world.addBody(body)

    this.gates.set(node.gateId!, { mesh, body, gateId: node.gateId!, isUnlocked: false })
  }

  // ===== 创建宝箱 =====
  private createChest(wx: number, wz: number, node: LevelConfig['mazeNodes'][0]) {
    const group = new THREE.Group()

    const geo = new THREE.BoxGeometry(1.2, 1.2, 1.2)
    const mat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0xfb923c,
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.6,
    })
    const mesh = new THREE.Mesh(geo, mat)
    mesh.castShadow = true
    group.add(mesh)

    // 发光边缘
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: 0xfacc15 }),
    )
    group.add(edges)

    group.position.set(wx, 1.5, wz)
    this.scene.add(group)

    const body = new CANNON.Body({ mass: 0 }) as GameBody
    body.addShape(new CANNON.Box(new CANNON.Vec3(0.6, 0.6, 0.6)))
    body.position.set(wx, 1.5, wz)
    body.collisionResponse = false
    body.userData = {
      isChest: true,
      isCollected: false,
      chestId: node.gateId,
      energy: node.reward?.energy || 1,
    }
    this.world.addBody(body)

    this.chests.set(node.gateId!, {
      group,
      body,
      chestId: node.gateId!,
      isCollected: false,
      energy: node.reward?.energy || 1,
    })
  }

  // ===== 创建终点 =====
  private createExit(wx: number, wz: number) {
    const geo = new THREE.TorusGeometry(1.2, 0.3, 16, 32)
    const mat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xfde047,
      emissiveIntensity: 0.6,
      roughness: 0.2,
      metalness: 0.8,
    })
    this.exitMesh = new THREE.Mesh(geo, mat)
    this.exitMesh.position.set(wx, 1, wz)
    this.exitMesh.rotation.x = Math.PI / 2
    this.scene.add(this.exitMesh)

    const pointLight = new THREE.PointLight(0xfacc15, 2, 10)
    pointLight.position.set(wx, 2, wz)
    this.scene.add(pointLight)

    this.exitBody = new CANNON.Body({ mass: 0 }) as GameBody
    this.exitBody.addShape(new CANNON.Box(new CANNON.Vec3(1.2, 1.5, 1.2)))
    this.exitBody.position.set(wx, 1.5, wz)
    this.exitBody.collisionResponse = false
    this.exitBody.userData = { isExit: true }
    this.world.addBody(this.exitBody)
  }

  // ===== 解锁门 =====
  unlockGate(gateId: string) {
    const gate = this.gates.get(gateId)
    if (gate && !gate.isUnlocked) {
      gate.isUnlocked = true
      gate.body.userData.isUnlocked = true
      this.world.removeBody(gate.body)
      this.scene.remove(gate.mesh)
      // 碎裂粒子效果（简化版：缩小消失）
      this.shatterEffect(gate.mesh.position)
    }
    this.resume()
  }

  private shatterEffect(pos: THREE.Vector3) {
    const particleCount = 20
    const particles: THREE.Mesh[] = []
    for (let i = 0; i < particleCount; i++) {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.2, 0.2, 0.2),
        new THREE.MeshStandardMaterial({
          color: 0x22d3ee,
          emissive: 0x06b6d4,
          emissiveIntensity: 0.5,
        }),
      )
      p.position.copy(pos)
      p.userData.velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 8,
        Math.random() * 6 + 2,
        (Math.random() - 0.5) * 8,
      )
      this.scene.add(p)
      particles.push(p)
    }

    const startTime = Date.now()
    const animateParticles = () => {
      const elapsed = (Date.now() - startTime) / 1000
      if (elapsed > 1.5) {
        particles.forEach((p) => this.scene.remove(p))
        return
      }
      const dt = 0.016
      particles.forEach((p) => {
        const v = p.userData.velocity as THREE.Vector3
        p.position.x += v.x * dt
        p.position.y += v.y * dt
        p.position.z += v.z * dt
        v.y -= 15 * dt
        p.scale.setScalar(Math.max(0, 1 - elapsed / 1.5))
        p.rotation.x += dt * 5
        p.rotation.y += dt * 5
      })
      requestAnimationFrame(animateParticles)
    }
    animateParticles()
  }

  // ===== 移除宝箱 =====
  private removeChest(chestId: string) {
    const chest = this.chests.get(chestId)
    if (chest) {
      this.world.removeBody(chest.body)
      this.scene.remove(chest.group)
    }
  }

  // ===== 键盘控制 =====
  private bindKeys() {
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.keys[e.key.toLowerCase()] = true
  }

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys[e.key.toLowerCase()] = false
  }

  private applyKeyboardForce() {
    if (this.isPaused) return
    const speed = 10

    // 优先使用摇杆输入（移动端）
    if (this.joystickActive) {
      this.ballBody.velocity.x = this.joystickX * speed
      this.ballBody.velocity.z = this.joystickZ * speed
      return
    }

    // 键盘输入（桌面端）
    let vx = 0
    let vz = 0
    if (this.keys['w'] || this.keys['arrowup']) vz -= speed
    if (this.keys['s'] || this.keys['arrowdown']) vz += speed
    if (this.keys['a'] || this.keys['arrowleft']) vx -= speed
    if (this.keys['d'] || this.keys['arrowright']) vx += speed
    if (vx !== 0 || vz !== 0) {
      this.ballBody.velocity.x = vx
      this.ballBody.velocity.z = vz
    } else {
      this.ballBody.velocity.x *= 0.1
      this.ballBody.velocity.z *= 0.1
    }
  }

  // 设置摇杆输入（移动端调用）
  setJoystickInput(x: number, z: number) {
    this.joystickX = x
    this.joystickZ = z
    this.joystickActive = Math.abs(x) > 0.1 || Math.abs(z) > 0.1
  }

  // 摇杆松开
  releaseJoystick() {
    this.joystickActive = false
    this.joystickX = 0
    this.joystickZ = 0
  }

  // ===== 暂停/恢复 =====
  pause() {
    this.isPaused = true
  }

  resume() {
    this.isPaused = false
  }

  // 撤退：设置冷却并给球反向冲量
  retreatFromGate() {
    this.gateCooldown = true
    this.resume()
    // 给球一个反向冲量让其弹开
    const v = this.ballBody.velocity
    this.ballBody.applyImpulse(
      new CANNON.Vec3(-v.x * 0.5, 0, -v.z * 0.5),
      this.ballBody.position,
    )
    setTimeout(() => {
      this.gateCooldown = false
    }, 2000)
  }

  // ===== 重置球位置 =====
  resetBall() {
    const level = this.options.levelJson
    const [sx, sz] = this.gridToWorld(level.startCoord[0], level.startCoord[1])
    this.ballBody.position.set(sx, BALL_RADIUS + 0.5, sz)
    this.ballBody.velocity.set(0, 0, 0)
    this.ballBody.angularVelocity.set(0, 0, 0)
  }

  // ===== 动画循环 =====
  private animate = () => {
    if (this.isDisposed) return
    this.animationId = requestAnimationFrame(this.animate)

    const dt = Math.min(this.clock.getDelta(), 1 / 30)

    if (!this.isPaused) {
      this.applyKeyboardForce()
      this.world.step(1 / 60, dt, 3)
    }

    // 同步球 Mesh
    this.ballMesh.position.copy(
      this.ballBody.position as unknown as THREE.Vector3,
    )
    this.ballMesh.quaternion.copy(
      this.ballBody.quaternion as unknown as THREE.Quaternion,
    )

    // 球掉落保护
    if (this.ballBody.position.y < -10) {
      this.resetBall()
    }

    // 宝箱旋转动画
    this.chests.forEach((chest) => {
      if (!chest.isCollected) {
        chest.group.rotation.y += dt * 2
        chest.group.position.y = 1.5 + Math.sin(Date.now() * 0.003) * 0.3
      }
    })

    // 终点旋转动画
    if (this.exitMesh) {
      this.exitMesh.rotation.z += dt * 1.5
    }

    // 固定相机：始终俯视迷宫中心，不跟随小球
    this.camera.position.set(0, this.camRadius, 0)
    this.camera.lookAt(0, 0, 0)

    this.renderer.render(this.scene, this.camera)
  }

  private onResize = () => {
    const width = this.container.clientWidth || window.innerWidth
    const height = this.container.clientHeight || window.innerHeight
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
    // 重新计算相机高度以适配新尺寸
    this.updateCameraToFitMaze()
  }

  // ===== 销毁 =====
  dispose() {
    this.isDisposed = true
    cancelAnimationFrame(this.animationId)
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('resize', this.onResize)
    this.renderer.dispose()
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement)
    }
  }
}
