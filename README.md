# Squads sync server

A self-hostable server for the Squads feature of [Deadlock Mod Manager](https://github.com/deadlock-mod-manager/deadlock-mod-manager). Friends join a squad, share the skins they have on, and see which friends are online or in game. Anyone can host one.

It is a single container with a single SQLite file. It stores catalog mod ids, the download file names a player picked and the paths of the VPKs they ticked inside those archives. It never receives or stores mod files.

Deadlock Mod Manager can also run Squads on a player's DMM account, with no server to host. This server is for groups that want to keep their squad data on a machine they control.

## Features

- Steam sign-in through OpenID. No passwords, no Steam credentials.
- Squads with invite links, owner invitations to Steam accounts, squad picks (recommended mods) and per-squad sharing.
- Shared loadouts: each member's active skins as catalog references, so friends download the same mods from the catalog.
- Online, in-game and hero status, main heroes, and opt-in discovery by Steam friends.
- Three access modes, from a private allow-list to an open server.
- One Bun process and one SQLite file, with a health check that reports a database that stops taking writes.

## Requirements

- Docker with Compose.
- A domain name that points to your machine.
- A public HTTPS address. Steam sign-in sends the browser back to `PUBLIC_URL`, so the address must be reachable from your players' browsers and use `https` (plain `http` is accepted only for `localhost` and `127.0.0.1`).
- Outbound HTTPS to `steamcommunity.com`. The server asks Steam to confirm every sign-in.

## Quick start

With a domain that already points to the machine and ports 80 and 443 open:

```sh
git clone https://github.com/deadlock-mod-manager/squads-sync-server.git
cd squads-sync-server/examples
cp .env.example .env
# Edit .env: SYNC_DOMAIN, PUBLIC_URL, ACCESS_MODE, ALLOWED_STEAM_IDS, TRUSTED_PROXY
docker compose up -d --build
```

This builds the image from the `Dockerfile` at the repository root and starts the server behind Caddy, which obtains the HTTPS certificate itself. Check it:

```sh
curl https://sync.example.com/health
curl https://sync.example.com/info
```

### Docker without Compose

Tagged releases publish an image for `linux/amd64` and `linux/arm64` to `ghcr.io/deadlock-mod-manager/squads-sync-server`. To build it yourself instead, run `docker build -t deadlock-sync .` from the repository root.

```sh
docker run -d --name sync --restart unless-stopped \
  -p 127.0.0.1:3010:3010 \
  -e PUBLIC_URL=https://sync.example.com \
  -e ACCESS_MODE=strict \
  -e ALLOWED_STEAM_IDS=76561190000000001 \
  -e TRUSTED_PROXY=true \
  -v sync-data:/data \
  ghcr.io/deadlock-mod-manager/squads-sync-server:latest
```

The container listens on port 3010 and keeps its data in the `/data` volume. Put a reverse proxy with HTTPS in front of it (see [HTTPS and reverse proxy](#https-and-reverse-proxy)).

### Run without Docker

Install [Bun](https://bun.sh) 1.4.4 or later, then:

```sh
bun install --production
PUBLIC_URL=http://localhost:3010 bun run start
```

## Configuration

Settings are environment variables. The server refuses to start when one is invalid.

| Variable            | Default          | Meaning                                                                                                                                                                                       |
| ------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`              | `3010`           | Port the server listens on inside the container.                                                                                                                                              |
| `PUBLIC_URL`        | none, required   | Public address of the server, for example `https://sync.example.com`. An origin only: no path, query or credentials. Used as the Steam sign-in realm and in invite links.                      |
| `DB_PATH`           | `./data/sync.db` | Path of the SQLite file. The Docker image sets it to `/data/sync.db`.                                                                                                                         |
| `ACCESS_MODE`       | `closed`         | `strict`, `closed` or `open`. See [Access modes](#access-modes).                                                                                                                              |
| `ALLOWED_STEAM_IDS` | empty            | Comma-separated SteamID64 values (17 digits each). Required in practice for `strict`; gives full access in `closed`; ignored in `open`. Any value that is not 17 digits stops the server start. |
| `TRUSTED_PROXY`     | `false`          | `true` or `false`. See [HTTPS and reverse proxy](#https-and-reverse-proxy).                                                                                                                   |

## Access modes

Everyone signs in with Steam. The mode decides what a signed-in account may do.

| Mode     | Who can sign in                | Who can create squads                          | What an invite link does                                                                                        |
| -------- | ------------------------------ | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `strict` | Only `ALLOWED_STEAM_IDS`       | Only `ALLOWED_STEAM_IDS`                       | Works only for listed accounts. Anyone else is refused at sign-in, invite or not.                               |
| `closed` | Any Steam account              | Only `ALLOWED_STEAM_IDS`                       | Lets an unlisted account join that squad. While it is in a squad it can use the server, but not create squads.  |
| `open`   | Any Steam account              | Any Steam account                              | Joins that squad. Nothing else is restricted.                                                                   |

Use `strict` for a private group of friends. Use `closed` when you create the squads and friends join by invite. Use `open` only if you accept strangers using your server.

Limits in code: 20 members per squad, 8 squads per account, 10 live invites and 20 friend invitations per squad, 30 picks per squad with notes of up to 140 characters, and 12 KB per shared loadout. Together they keep the squad list the app downloads under its 4 MB response limit. A loadout stored under an earlier, larger limit is served as no loadout until its owner publishes again.

When the owner of a squad leaves, the longest-standing member who may create squads becomes the owner: in `closed` mode, only an account in `ALLOWED_STEAM_IDS`. If no remaining member qualifies, the squad is deleted.

### Find a SteamID64

A SteamID64 is 17 digits starting with `7656119`. Open the profile in Steam or a browser. If the profile URL is `https://steamcommunity.com/profiles/<17 digits>`, the number is the ID. If it is a custom URL (`/id/name`), paste it into [steamid.io](https://steamid.io) and copy the `steamID64` value.

## HTTPS and reverse proxy

The server speaks plain HTTP. Put a reverse proxy in front of it to terminate HTTPS.

Caddy needs no certificate setup. `examples/Caddyfile` is this, with the domain read from `SYNC_DOMAIN`:

```caddyfile
sync.example.com {
	reverse_proxy sync:3010
}
```

For nginx, terminate TLS as usual and forward to the container with the client address appended. `deploy.example/nginx.conf` also turns the access log off for `/join/` and `/auth/` and keeps only critical entries in their error log, because nginx writes the request line, query string included, into error entries:

```nginx
location / {
    proxy_pass http://127.0.0.1:3010;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

`TRUSTED_PROXY` controls how the server finds the client address for its per-address sign-in rate limits. It reads the last entry of `X-Forwarded-For`.

- Set `TRUSTED_PROXY=true` only when exactly one proxy sits in front and it appends the client address (Caddy and the nginx block above do). With more than one proxy in a chain, all clients appear to share one address.
- Keep it `false` when the server is reached directly, because clients can write that header themselves.
- With `false` behind a proxy, every player shares the proxy's address and hits the rate limits together.

## Routes

Public:

- `GET /health`: returns `{"status":"ok"}`, or `{"status":"degraded"}` with status 503 when the database stops taking writes, for example on a full or read-only disk. The write check runs at most every 30 seconds. While degraded, reads keep working.
- `GET /info`: returns `{"app":"deadlock-mod-manager-sync","protocol":1,"auth":"steam-openid"}`. The app uses it to check an address. A server without `auth` counts as Steam sign-in.
- `GET /join/<code>`: invite landing page that opens the app. It does not reveal whether an invite exists.
- `/auth/*`: Steam sign-in (`POST /auth/login/start`, `GET /auth/steam/begin`, `GET /auth/steam/callback`, `POST /auth/login/exchange`, `POST /auth/logout`).

Authenticated with `Authorization: Bearer <token>`:

- `/v1/me`: display name, mains, online and in-game status, and `discoverable`, which lets Steam friends who use the server see that you do. It is off for a new account.
- `/v1/squads`: create, list, join, invite, leave, delete, remove members, per-squad sharing, squad picks (up to 30 recommended mods per squad), and invitations the owner sends to Steam accounts.
- `/v1/invitations`: list, accept and decline the invitations sent to you. In `closed` mode an unlisted account may use these before it belongs to a squad. Every answer is the same whether or not the invited account exists, and the owner cannot tell a declined invitation from one not answered yet.
- `/v1/loadout`: read and publish your own active skins.
- `POST /v1/users/lookup`: which of up to 100 given Steam IDs use the server and are discoverable. Only accounts fully admitted by the access mode may call it, and it is rate limited per account and per client address.

The paths, the request and response schemas and the `/info` schema are the app's contract. They live in the Deadlock Mod Manager monorepo under `packages/shared/src/schemas/` and are vendored here; see [The shared contract](#the-shared-contract). Deadlock Mod Manager's own backend serves the same routes and names its sign-in method in the `auth` field of `/info`.

## Data and backups

All state is one SQLite file, `/data/sync.db`, in the `/data` volume (`deadlock-sync_sync-data` with the example compose file). SQLite runs in WAL mode, so the folder can also hold `sync.db-wal` and `sync.db-shm`.

- Stop the container, then copy the whole volume folder, or
- keep it running and use `sqlite3 /path/to/sync.db ".backup /path/to/backup.db"` from a machine or container that mounts the volume. The runtime image does not include the `sqlite3` tool.

Do not copy only `sync.db` while the server is running.

If you bind-mount a host folder instead of a named volume, make it writable by the container user (`appuser`, a non-root account).

## Updating

Pull the new source, rebuild the image and recreate the container:

```sh
git pull
cd examples
docker compose up -d --build
```

With a released image, change the tag and run `docker compose pull && docker compose up -d`. Release notes are in [CHANGELOG.md](CHANGELOG.md).

Database migrations run at startup and are never rewritten. The volume is kept. Back up first.

## Security model

- Sign-in uses Steam OpenID. The server never sees a Steam password, and it has no passwords of its own.
- Sessions use opaque random tokens, stored only as hashes. Tokens last 30 days and renew when used. An account keeps at most 10.
- Invite codes are random and stored as hashes. Failed joins and failed sign-ins are rate limited. A sign-in link with an unknown state is not counted as a failure, because any page can send a visitor's browser to it.
- Sign-in limits are per client address; an IPv6 client counts as its whole `/64`. One address can have at most 10 sign-ins in progress, one IPv6 `/48` at most 100, and the server at most 10,000. Sign-in requests must be `application/json`, so a page in the player's browser cannot spend their limits, and a callback that fails its checks ends that sign-in (after three Steam rejections, since a replayed callback is rejected too) instead of counting against the visitor.
- The example nginx config does not log `/join/` and `/auth/` requests, whose paths and query strings carry invite codes and Steam sign-in data, except in critical error entries.
- You, the operator, can see Steam IDs, display names, which squads exist and who is in them, each member's active skins (catalog mod ids, the download file names they picked and the VPK paths they ticked inside those archives), when they were last seen, and whether they are in game and in which game phase and hero.
- You never see mod files, paths on the player's disk or the player's Steam credentials.
- `discoverable` is off for a new account. Each player can switch it on or off in the app's Squads settings.
- Use `ACCESS_MODE=strict` for a private group.

## How Deadlock Mod Manager connects

Squads is experimental in the app. Turn on **Squads** under **Settings → Experimental** first.

1. In Deadlock Mod Manager, open **Squads**.
2. Paste an invite link (`https://sync.example.com/join/<code>`) or the server address (`https://sync.example.com`) and choose **Continue**.
3. The app calls `GET /info` and offers sign-in only when the server answers with `app: "deadlock-mod-manager-sync"` and the protocol version it speaks.
4. The app shows what the operator can see, then opens Steam sign-in in the browser. Steam sends the browser back to `PUBLIC_URL`, the server hands the app a one-time code through a `deadlock-mod-manager://` link, and the app exchanges it at `POST /auth/login/exchange` for a session token.
5. From then on the app sends `Authorization: Bearer <token>` to the `/v1/*` routes. It publishes the player's loadout, status and mains, and reads their squads and the members' loadouts. Friends' skins are downloaded from the mod catalog on each player's PC, never from this server.
6. Create a squad and send the invite link to your friends. Opening `/join/<code>` in a browser offers to open the app.

**Use another server** in the app's Squads settings removes the player's shared skins, status and mains from the server and signs them out.

## Privacy: what the operator sees

Once a player signs in, the operator of a sync server can see:

- their Steam ID and their name in squads (it starts as their Steam profile name, and they can change it),
- their active skins while they share them: catalog mod ids, the download file names they picked and the VPK paths they ticked inside those archives,
- their main heroes and their priority,
- when their app last talked to the server, and whether they are in game, in which game phase and on which hero if they show it,
- the squads they belong to and who is in them,
- the squad picks they suggest and which ones they use,
- the Steam IDs of friends they invite, and
- whether their Steam friends can see that they use Squads (`discoverable`, off for a new account).

The operator never receives mod files, paths on the player's disk or Steam credentials. Members of a squad see each other's names and mains, their online and in-game status unless a member turns off sharing in that squad, and active skins while they are shared. In the app, **Advanced → Account & server** lists what the current server knows about the player.

The server writes one JSON line per event to stdout and stderr, without request paths, invite codes or tokens. Keep your reverse proxy from logging them too (see [HTTPS and reverse proxy](#https-and-reverse-proxy)).

## Troubleshooting

- **"Not a sync server"**: the address did not answer `/info` with the sync server's reply. Check `curl https://<your address>/info`, the proxy target and the port. "Version mismatch" means the app and the server use different protocol versions: update both.
- **"This server does not accept your Steam account" or 403 in `strict` mode**: add the account's SteamID64 to `ALLOWED_STEAM_IDS` and recreate the container. In `closed` mode, an unlisted account must join a squad with an invite first.
- **Steam sign-in does not return, or shows an error**: `PUBLIC_URL` must match the address players use exactly, over `https` (or `http` on `localhost`). Redirects to another host or an `http` address fail.
- **"Steam could not confirm this sign-in"**: the server clock must be within 5 minutes of real time. Also check that the server can reach `steamcommunity.com`.
- **Too many sign-in attempts**: limits are per client address. Behind a proxy, check `TRUSTED_PROXY`.
- **Server does not start**: run `docker compose logs sync`. An invalid `PUBLIC_URL` or `ALLOWED_STEAM_IDS` is reported at startup.

## More

[`deploy.example/`](deploy.example) shows a Docker Compose file and an nginx site config for a machine that already runs nginx.

## Development

```sh
bun install
bun test              # unit and HTTP tests, no network
bun run check-types
bun run lint
bun run format
PUBLIC_URL=http://localhost:3010 bun run dev
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and commit convention.

### The shared contract

The desktop app, Deadlock Mod Manager's own Squads backend and this server speak one contract: the route paths, the request and response schemas, the limits and the protocol version. Its source of truth is the monorepo, in `packages/shared/src/schemas/{squad,loadout,sync-login}.schemas.ts`.

`src/contract/` holds verbatim copies of those files. [`src/contract/upstream.json`](src/contract/upstream.json) names the monorepo ref they track and the commit they were copied from. `profile.schemas.ts` is an excerpt with the one schema `loadout.schemas.ts` imports.

- `bun run check:contract` fetches the upstream files and fails when a copy differs. The [Contract workflow](.github/workflows/contract.yml) runs it every day at 06:00 UTC, on pull requests that touch the contract, and on demand against any monorepo ref.
- Do not edit the copies here. Change the contract in the monorepo first, then copy the files, update `vendoredFromCommit`, and run the tests. If old apps can no longer talk to a new server, `SYNC_PROTOCOL_VERSION` goes up in the monorepo.

## License

[GPL-3.0](LICENSE), the same license as Deadlock Mod Manager.
