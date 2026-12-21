#!/usr/bin/env node
/** Next start with port from PORT or MEETSUITE_WEB_PORT (default 3000). */
import { spawn } from 'node:child_process'

const port = String(process.env.PORT || process.env.MEETSUITE_WEB_PORT || 3000)
const npm = process.platform === 'win32' ? 'npx.cmd' : 'npx'

const child = spawn(npm, ['next', 'start', '--port', port], {
  stdio: 'inherit',
  env: process.env,
  shell: process.platform === 'win32',
})

child.on('exit', (code, signal) => {
  process.exit(code ?? (signal ? 1 : 0))
})