import { execFile, spawn } from "node:child_process"
import { once } from "node:events"
import { realpathSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { dirname, isAbsolute, join } from "node:path"
import { setTimeout as sleep } from "node:timers/promises"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"

const id = "magpie-keep-awake"
const entry = realpathSync(fileURLToPath(import.meta.url))
const run = promisify(execFile)
const desktopCommands = new Set(["app", "gui", "panel", "tray"])

async function desktopParent(pid) {
  if (pid <= 1) return false
  try {
    const read = async (field) => {
      const { stdout } = await run("/bin/ps", ["-ww", "-p", String(pid), "-o", `${field}=`])
      return stdout.trimEnd()
    }
    const executable = await read("comm")
    if (!executable.endsWith(".app/Contents/MacOS/magpie")) return false
    const command = await read("args")
    if (command === executable) return true
    if (!command.startsWith(`${executable} `)) return false
    const [mode] = command.slice(executable.length).trimStart().split(/\s+/, 1)
    return desktopCommands.has(mode) || mode.toLowerCase().startsWith("magpie:")
  } catch (error) {
    // The parent may have exited between the two reads.
    if (error.code === 1) return false
    throw error
  }
}

export default {
  id,
  async server({ directory, magpie }) {
    if (process.platform !== "darwin" || !magpie || !isAbsolute(directory)) return {}
    const pid = process.ppid
    if (!await desktopParent(pid)) return {}

    // Magpie can retire and lazily reload its Bun host while the app is open.
    // The worker follows the app PID and plugin enablement independently.
    const lock = join(directory, `.${id}-${pid}.lock`)
    const child = spawn("/usr/bin/lockf", [
      "-s", "-t", "3", lock, process.execPath, "run", entry, "--hold", String(pid), directory,
    ], { detached: true, stdio: "ignore", env: {} })
    await once(child, "spawn")
    child.unref()
    return {}
  },
}

function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function isThisPluginPath(path) {
  if (typeof path !== "string" || !isAbsolute(path)) return false
  try {
    const target = realpathSync(path)
    return target === entry || target === dirname(entry)
  } catch {
    return false
  }
}

async function enabled(directory) {
  try {
    const list = JSON.parse(await readFile(join(directory, "plugins.json"), "utf8"))
    if (!Array.isArray(list?.plugins)) return false
    const active = list.plugins.filter((plugin) => plugin && plugin.off !== true)
    if (active.some((plugin) => isThisPluginPath(plugin.spec))) return true

    // Magpie keeps the Git spec in plugins.json and maps it to the installed
    // package name in its Bun project. Match the current install and exact spec.
    const project = join(directory, "plugins")
    if (!isThisPluginPath(join(project, "node_modules", id))) return false
    const manifest = JSON.parse(await readFile(join(project, "package.json"), "utf8"))
    const spec = manifest?.dependencies?.[id]
    return typeof spec === "string" && active.some((plugin) => plugin.spec === spec)
  } catch {
    return false
  }
}

async function hold(pid, directory) {
  if (!await desktopParent(pid) || !await enabled(directory)) return

  // macOS releases both assertions even if this worker is killed.
  const assertion = spawn("/usr/bin/caffeinate", ["-di", "-w", String(process.pid)], { stdio: "ignore", env: {} })
  await once(assertion, "spawn")
  try {
    while (alive(pid) && await enabled(directory) && assertion.exitCode === null && assertion.signalCode === null) {
      await sleep(1000)
    }
  } finally {
    assertion.kill()
  }
}

if (import.meta.main && process.platform === "darwin") {
  const [mode, appPID, directory] = process.argv.slice(2)
  const pid = Number(appPID)
  if (mode === "--hold" && Number.isSafeInteger(pid) && pid > 1 && directory && isAbsolute(directory)) {
    await hold(pid, directory)
  }
}
