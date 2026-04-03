// Prebuild cleanup: removes corrupted task-slug route.ts files
import { rmSync, readdirSync, readFileSync, existsSync, statSync } from 'fs'
import { join } from 'path'

const TASK_SLUG_PREFIXES = [
  'build-', 'implement-', 'configure-', 'set-up-', 'create-', 'run-',
  'write-', 'audit-', 'generate-', 'initialize-', 'apply-', 'design-',
  'install-', 'add-', 'fix-', 'update-'
]
const API_DIR = join(process.cwd(), 'src', 'app', 'api')

function isCorrupted(filePath) {
  try {
    const content = readFileSync(filePath, 'utf-8')
    return content.includes('```json') || (content.includes('"summary":') && content.includes('"output":'))
  } catch { return false }
}

if (existsSync(API_DIR)) {
  for (const entry of readdirSync(API_DIR)) {
    const full = join(API_DIR, entry)
    if (!statSync(full).isDirectory()) continue
    const hasSlugPrefix = TASK_SLUG_PREFIXES.some(p => entry.startsWith(p))
    const routeFile = join(full, 'route.ts')
    if (hasSlugPrefix || (existsSync(routeFile) && isCorrupted(routeFile))) {
      console.log(`[cleanup] Removing corrupted: ${entry}`)
      rmSync(full, { recursive: true, force: true })
    }
  }
}
console.log('[cleanup] Done.')
