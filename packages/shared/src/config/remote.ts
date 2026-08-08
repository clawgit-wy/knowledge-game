/**
 * 远程资源配置
 *
 * 资源文件托管在腾讯云 COS
 * Bucket: tongnian-1425871061
 * 地域: ap-shanghai
 *
 * 目录结构：{baseURL}/levels/{levelId}/index.json
 *
 * 部署步骤：
 * 1. 将 src/assets/levels/ 下的文件夹上传到 COS Bucket 的 levels/ 目录
 *    （可用 COSCMD 工具或宝塔面板上传）
 * 2. 在 COS 控制台配置跨域 CORS（允许 GET 请求）
 *    COS 控制台 -> 安全管理 -> 跨域访问 CORS 设置
 *    来源: *，方法: GET，头: Content-Type
 * 3. 设置 Bucket 访问权限为「公有读私有写」
 * 4. 如需加速，配置 CDN 域名后修改下方 REMOTE_BASE_URL
 *
 * ⚠️ 注意：SecretId/SecretKey 是服务端密钥，绝不能放在前端代码中！
 *    前端仅通过公有读 URL 访问资源文件。
 */

// COS 公有读访问域名
// 格式: https://{bucketName}.cos.{region}.myqcloud.com
export const REMOTE_BASE_URL =
  'https://tongnian-1425871061.cos.ap-shanghai.myqcloud.com'

// 是否优先使用远程资源（false 则仅用本地打包资源）
export const USE_REMOTE = true

/**
 * 构建关卡远程 URL
 * @param levelId 关卡ID（如 "GEO-101"）
 * @param fileName 文件名（如 "index.json", "gate_a.json"）
 * @returns 完整远程 URL
 */
export function buildRemoteUrl(levelId: string, fileName: string): string {
  const folder = levelIdToFolder(levelId)
  return `${REMOTE_BASE_URL}/levels/${folder}/${fileName}`
}

/** levelId 到文件夹名的映射表 */
const levelFolderMap: Record<string, string> = {
  'GEO-101': 'level1',
  'GEO-102': 'level2',
}

/** 关卡清单远程 URL */
export function buildManifestUrl(): string {
  return `${REMOTE_BASE_URL}/levels/manifest.json`
}

function levelIdToFolder(levelId: string): string {
  return levelFolderMap[levelId] || levelId
}
