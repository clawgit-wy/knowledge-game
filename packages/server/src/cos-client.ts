import COS from 'cos-nodejs-sdk-v5'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// 从环境变量读取配置
const SecretId = process.env.COS_SECRET_ID!
const SecretKey = process.env.COS_SECRET_KEY!
const Region = process.env.COS_REGION || 'ap-shanghai'
const Bucket = process.env.COS_BUCKET!

if (!SecretId || !SecretKey) {
  console.error('❌ 缺少 COS 密钥配置，请检查 server/.env 文件')
  process.exit(1)
}

// 创建 COS 客户端
export const cos = new COS({ SecretId, SecretKey })

// 本地关卡目录
const levelsDir = path.resolve(__dirname, process.env.LEVELS_DIR || '../src/assets/levels')

/** 上传单个文件到 COS */
export async function uploadFile(localPath: string, cosKey: string): Promise<void> {
  return new Promise((resolve, reject) => {
    cos.putObject(
      {
        Bucket,
        Region,
        Key: cosKey,
        Body: fs.createReadStream(localPath),
        ContentType: 'application/json; charset=utf-8',
      },
      (err) => {
        if (err) reject(err)
        else resolve()
      },
    )
  })
}

/** 上传整个关卡文件夹到 COS */
export async function uploadLevelFolder(folderName: string): Promise<{ files: string[] }> {
  const localFolder = path.join(levelsDir, folderName)
  if (!fs.existsSync(localFolder)) {
    throw new Error(`关卡文件夹不存在: ${localFolder}`)
  }

  const uploadedFiles: string[] = []
  const files = fs.readdirSync(localFolder).filter((f) => f.endsWith('.json'))

  for (const file of files) {
    const localPath = path.join(localFolder, file)
    const cosKey = `levels/${folderName}/${file}`
    await uploadFile(localPath, cosKey)
    uploadedFiles.push(cosKey)
    console.log(`  ✅ ${cosKey}`)
  }

  return { files: uploadedFiles }
}

/** 上传所有关卡到 COS（包括 manifest.json） */
export async function uploadAllLevels(): Promise<{ total: number; details: Record<string, string[]> }> {
  const details: Record<string, string[]> = {}

  // 上传 manifest.json
  const manifestPath = path.join(levelsDir, 'manifest.json')
  if (fs.existsSync(manifestPath)) {
    await uploadFile(manifestPath, 'levels/manifest.json')
    console.log('  ✅ levels/manifest.json')
    details['manifest'] = ['levels/manifest.json']
  }

  // 遍历所有子文件夹（关卡）
  const entries = fs.readdirSync(levelsDir, { withFileTypes: true })
  let total = 0

  for (const entry of entries) {
    if (entry.isDirectory()) {
      console.log(`\n📦 上传关卡: ${entry.name}`)
      const result = await uploadLevelFolder(entry.name)
      details[entry.name] = result.files
      total += result.files.length
    }
  }

  return { total, details }
}

/** 列出 COS 上 levels/ 目录下所有文件 */
export async function listLevels(): Promise<{ name: string; size: number; lastModified: string }[]> {
  return new Promise((resolve, reject) => {
    cos.getBucket(
      {
        Bucket,
        Region,
        Prefix: 'levels/',
      },
      (err, data) => {
        if (err) reject(err)
        else {
          const items = (data.Contents || []).map((item) => ({
            name: item.Key,
            size: parseInt(item.Size),
            lastModified: item.LastModified,
          }))
          resolve(items)
        }
      },
    )
  })
}

/** 删除 COS 上指定关卡文件夹 */
export async function deleteLevelFolder(folderName: string): Promise<{ deleted: number }> {
  return new Promise((resolve, reject) => {
    cos.deleteMultipleObject(
      {
        Bucket,
        Region,
        Objects: [
          { Key: `levels/${folderName}/` },
        ],
      },
      async (err) => {
        if (err) {
          reject(err)
          return
        }
        // 先列出该文件夹下所有文件，再批量删除
        try {
          const files = await listLevels()
          const levelFiles = files.filter((f) => f.name.startsWith(`levels/${folderName}/`))
          if (levelFiles.length === 0) {
            resolve({ deleted: 0 })
            return
          }
          cos.deleteMultipleObject(
            {
              Bucket,
              Region,
              Objects: levelFiles.map((f) => ({ Key: f.name })),
            },
            (err2) => {
              if (err2) reject(err2)
              else resolve({ deleted: levelFiles.length })
            },
          )
        } catch (e) {
          reject(e)
        }
      },
    )
  })
}

/** 配置 COS 跨域 CORS 规则（允许前端直接访问） */
export async function setupCors(): Promise<void> {
  return new Promise((resolve, reject) => {
    cos.putBucketCors(
      {
        Bucket,
        Region,
        CORSRules: [
          {
            AllowedOrigin: ['*'],
            AllowedMethod: ['GET', 'HEAD'],
            AllowedHeader: ['*'],
            ExposeHeader: ['ETag', 'Content-Length', 'Content-Type'],
            MaxAgeSeconds: 3600,
          },
        ],
      },
      (err) => {
        if (err) reject(err)
        else resolve()
      },
    )
  })
}

export { Bucket, Region, levelsDir }
