# Changelog

All notable changes to the Squads sync server are listed here. Versions follow [Semantic Versioning](https://semver.org).

## Unreleased

- Move the server from the Deadlock Mod Manager monorepo (`apps/sync-server`) to its own repository. The Docker build context is now this repository's root.
- Publish images to `ghcr.io/deadlock-mod-manager/squads-sync-server` for `linux/amd64` and `linux/arm64` on tagged releases.

## 0.1.0

- Self-hostable Squads sync server with Steam OpenID sign-in, squads, invites, squad picks, shared loadouts, status and main heroes, and `strict`, `closed` and `open` access modes.
