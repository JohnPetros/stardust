import { homedir } from 'node:os'

import { CommanderApp } from '@/cli/commander'
import { REQUEST_TIMEOUT_IN_MILLISECONDS, SERVER_BASE_URLS } from '@/constants'
import { NodePrompt } from '@/terminal'

const app = new CommanderApp({
  homeDirectory: homedir(),
  prompt: new NodePrompt(),
  streams: { out: process.stdout, error: process.stderr },
  baseUrls: SERVER_BASE_URLS,
  timeoutInMilliseconds: REQUEST_TIMEOUT_IN_MILLISECONDS,
})

app.run(process.argv.slice(2)).then((exitCode) => {
  process.exitCode = exitCode
})
