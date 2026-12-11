import { execSync } from 'node:child_process'

// Prints the last commit of a branch given on the command line.
export function lastCommit(branch) {
  return execSync(`git log -1 --oneline ${branch}`, { encoding: 'utf8' }).trim()
}

if (process.argv[2]) {
  console.log(lastCommit(process.argv[2]))
}
