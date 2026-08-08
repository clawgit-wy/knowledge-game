import 'dotenv/config'
import express from 'express'
import path from 'path'
import { fileURLToPath } from 'url'
import { uploadAllLevels, uploadLevelFolder, listLevels, deleteLevelFolder, setupCors, Bucket, Region } from './cos-client.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = parseInt(process.env.PORT || '3210')

app.use(express.json())

// ===== API 路由 =====

/** 健康检查 */
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    cos: { Bucket, Region },
    timestamp: new Date().toISOString(),
  })
})

/** 列出 COS 上所有关卡文件 */
app.get('/api/levels', async (_req, res) => {
  try {
    const files = await listLevels()
    // 按文件夹分组
    const grouped: Record<string, typeof files> = {}
    for (const file of files) {
      const parts = file.name.split('/')
      const folder = parts[1] || 'root'
      if (!grouped[folder]) grouped[folder] = []
      grouped[folder].push(file)
    }
    res.json({ success: true, total: files.length, levels: grouped })
  } catch (e) {
    res.status(500).json({ success: false, error: String(e) })
  }
})

/** 上传所有本地关卡到 COS */
app.post('/api/levels/upload', async (_req, res) => {
  try {
    console.log('🚀 开始上传所有关卡到 COS...')
    const result = await uploadAllLevels()
    console.log(`\n✨ 上传完成！共 ${result.total} 个文件`)
    res.json({ success: true, ...result })
  } catch (e) {
    console.error('❌ 上传失败:', e)
    res.status(500).json({ success: false, error: String(e) })
  }
})

/** 上传指定关卡文件夹到 COS */
app.post('/api/levels/upload/:folder', async (req, res) => {
  try {
    const folder = req.params.folder
    console.log(`🚀 上传关卡: ${folder}`)
    const result = await uploadLevelFolder(folder)
    console.log(`✨ 上传完成！${result.files.length} 个文件`)
    res.json({ success: true, folder, ...result })
  } catch (e) {
    console.error('❌ 上传失败:', e)
    res.status(500).json({ success: false, error: String(e) })
  }
})

/** 删除 COS 上的指定关卡 */
app.delete('/api/levels/:folder', async (req, res) => {
  try {
    const folder = req.params.folder
    console.log(`🗑️ 删除关卡: ${folder}`)
    const result = await deleteLevelFolder(folder)
    console.log(`✨ 删除完成！${result.deleted} 个文件`)
    res.json({ success: true, folder, ...result })
  } catch (e) {
    console.error('❌ 删除失败:', e)
    res.status(500).json({ success: false, error: String(e) })
  }
})

/** 配置 COS 跨域 CORS */
app.post('/api/cors', async (_req, res) => {
  try {
    console.log('🔧 配置 COS CORS 规则...')
    await setupCors()
    console.log('✨ CORS 配置完成！')
    res.json({ success: true, message: 'CORS 已配置，允许所有来源 GET 访问' })
  } catch (e) {
    console.error('❌ CORS 配置失败:', e)
    res.status(500).json({ success: false, error: String(e) })
  }
})

// ===== 启动服务 =====

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════╗
║  智识迷宫 - 关卡管理服务             ║
║  端口: ${PORT}                          ║
║  COS: ${Bucket} (${Region})       ║
╚══════════════════════════════════════╝

API 列表:
  GET    /api/health              健康检查
  GET    /api/levels              列出 COS 关卡
  POST   /api/levels/upload       上传所有关卡
  POST   /api/levels/upload/:folder  上传指定关卡
  DELETE /api/levels/:folder      删除指定关卡
  POST   /api/cors                配置 COS 跨域规则
`)
})

// 命令行模式
const args = process.argv.slice(2)

if (args.includes('--upload-all')) {
  console.log('📁 命令行模式：上传所有关卡到 COS\n')
  uploadAllLevels()
    .then((result) => {
      console.log(`\n✨ 完成！共上传 ${result.total} 个文件`)
      process.exit(0)
    })
    .catch((e) => {
      console.error('\n❌ 失败:', e)
      process.exit(1)
    })
} else if (args.includes('--setup-cors')) {
  console.log('🔧 命令行模式：配置 COS CORS 规则\n')
  setupCors()
    .then(() => {
      console.log('✨ CORS 配置完成！')
      process.exit(0)
    })
    .catch((e) => {
      console.error('\n❌ 失败:', e)
      process.exit(1)
    })
}
