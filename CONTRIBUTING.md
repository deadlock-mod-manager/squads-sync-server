# Contributing

Thanks for helping with the Squads sync server. It is part of the [Deadlock Mod Manager](https://github.com/deadlock-mod-manager/deadlock-mod-manager) project and follows the same [Code of Conduct](CODE_OF_CONDUCT.md) and [AI policy](AI_POLICY.md).

## Before you start

- Open an issue first for anything beyond a small fix, so we can agree on the approach.
- Solve one problem per pull request.
- Changes to routes, request or response shapes, limits or the protocol version are contract changes. They start in the monorepo (`packages/shared/src/schemas/`), because the desktop app and Deadlock Mod Manager's own backend use the same contract. See [The shared contract](README.md#the-shared-contract).

## Setup

Install [Bun](https://bun.sh) (the version in `.bun-version`), then:

```sh
bun install
bun test
PUBLIC_URL=http://localhost:3010 bun run dev
```

Steam sign-in needs a public `https` address or `localhost`. The tests run without network access.

## Checks

Run these before you push. CI runs the same ones and builds the Docker image.

```sh
bun run check-types
bun run lint        # oxlint
bun run format      # oxfmt
bun test
```

- TypeScript is strict. Do not use `any` or type assertions; use types, narrowing and zod schemas.
- Validate everything that comes from a request, the environment or Steam. Throw the error classes in `src/errors.ts`; the `code` in an error response is part of the contract.
- Log through `src/logger.ts`, never `console.*`, and never log tokens, invite codes or request paths.
- Add a test for a bug fix or a new route. Tests use `bun:test` and an in-memory database.

## Commits

Use conventional commits: `type(scope): description`, in the imperative and in plain language.

```text
feat(squads): let the owner transfer a squad
fix(auth): accept a Steam callback after a clock skew of 4 minutes
docs(readme): explain the closed access mode
```

Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`. Scopes are the area you touched, such as `auth`, `squads`, `loadout`, `db`, `docker`, `contract` or `deps`.

Add a line under `Unreleased` in [CHANGELOG.md](CHANGELOG.md) for a change operators or players notice.

## Pull requests

Fill in the pull request template: the problem, the change, how you verified it, and AI assistance. A maintainer reviews every pull request before it merges.

## Releases

Maintainers tag `vX.Y.Z` on `main`. The release workflow publishes the image to `ghcr.io/deadlock-mod-manager/squads-sync-server` and creates the GitHub release; move the `Unreleased` notes under the new version first.
