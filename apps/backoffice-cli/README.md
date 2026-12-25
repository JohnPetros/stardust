# StarDust Backoffice CLI

`stardust` is the command line tool for StarDust administrators. It is a thin client of the
Server, which decides what is allowed. Commands are in English and messages in PT-BR.

## Installation

Requires Node.js 22 or later. From a checkout of `main`:

```bash
pnpm install
pnpm run install:backoffice-cli
stardust --version
```

The command builds a single-file package and installs it with `npm install --global`, so it
works without the repository. To update, run it again on a newer `main`. It never uses
`sudo`: your user needs write access to the npm global folder (`npm config get prefix`).

To create the package without installing it:

```bash
pnpm run install:backoffice-cli --pack-only <directory>
```

## Environments

Every command acts on one environment, chosen with `--env`.

| Environment  | Server                                    | Note                        |
| ------------ | ----------------------------------------- | --------------------------- |
| `staging`    | `https://server-staging.stardust-app.com.br` | Default                  |
| `production` | `https://api.stardust-app.com.br`         | Applying asks the password  |
| `local`      | `http://localhost:3334`                   | For development only        |

Each environment has its own session, plans and copies.

## Commands

| Command                                  | Effect                                                         |
| ---------------------------------------- | -------------------------------------------------------------- |
| `stardust login`                         | Asks e-mail and password and saves a session for 7 days        |
| `stardust logout`                        | Ends the session on the Server and removes it from disk        |
| `stardust stars list`                    | Lists galaxies, planets and stars                              |
| `stardust stars rename <id> "<name>"`    | Prepares and saves a plan; changes nothing                     |
| `stardust plans list`                    | Lists the plans of the environment, newest first               |
| `stardust plans show <plan>`             | Shows a plan                                                   |
| `stardust plans apply <plan>`            | Applies a plan                                                 |
| `stardust copies list`                   | Lists the copies of the previous state                         |
| `stardust copies restore <copy>`         | Prepares a plan that gives back the name and link of the copy  |

All commands accept `--env staging|production|local` and `--json`. With `--json`, the result
is a single JSON document on the standard output, and a failure is a JSON document on the
error output. Questions and notices always go to the error output.

A rename happens in two steps: `stars rename` creates a plan, and `plans apply` applies it
once. The previous state is saved as a copy before the request. The password is only typed
on an interactive terminal: no option, variable or file provides it, and it is never saved.

## Local files

| Path                                                  | Content                     |
| ----------------------------------------------------- | --------------------------- |
| `~/.config/stardust/sessions.json`                    | Session of each environment |
| `~/.local/share/stardust/<environment>/plans/<id>.json`  | Plans                    |
| `~/.local/share/stardust/<environment>/copies/<id>.json` | Copies                   |

Folders are created with mode `0700` and files with `0600`. Plans and copies stay until you
delete them.

## Exit codes

| Code | Meaning                                  |
| ---- | ---------------------------------------- |
| 0    | Done                                     |
| 1    | Refused or failed, with no change        |
| 2    | Invalid command or option                |
| 3    | The result of an application is not confirmed |
| 4    | You need to log in again                 |

## Development

```bash
pnpm --filter @stardust/backoffice-cli run test:unit
pnpm --filter @stardust/backoffice-cli run check:types
pnpm --filter @stardust/backoffice-cli run check:code
pnpm --filter @stardust/backoffice-cli run build
```

Unit tests live in a `tests/` folder beside what they cover: `src/cli/commands/**`,
`src/cli/commander`, `src/rest/services`, `src/storage` and `src/terminal`.

Integration tests in `src/tests/commander/commands/` run each command against a real
Server and the local database. Prepare the stack with `db:test` and `db:seed` of
`@stardust/server`, export the Server test variables or create
`apps/server/.env.testing`, and run `test:integration`. The fixtures in
`src/tests/fixtures/` start the Server themselves.
