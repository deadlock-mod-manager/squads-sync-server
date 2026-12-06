# Security policy

## Supported versions

Only the latest release gets security fixes. Run the newest image or the latest `main`.

## Reporting a vulnerability

Report vulnerabilities privately. Do not open a public issue.

1. **GitHub private vulnerability reporting** (preferred): [Security → Report a vulnerability](https://github.com/deadlock-mod-manager/squads-sync-server/security/advisories/new).
2. **Email**: [security@deadlockmods.app](mailto:security@deadlockmods.app).

Include what an attacker can do, the affected version or commit, the steps to reproduce, and the configuration involved (access mode, proxy setup).

We aim to acknowledge a report within 48 hours and assess it within 7 days. We publish an advisory once a fix is released, and credit you unless you prefer not to be named.

## Scope

In scope: this server's code, its Docker image and the example deployment files. Examples are authentication or session bypass, access-mode bypass, reading or changing another account's data, invite code or token disclosure, and denial of service from a single client despite the rate limits.

Out of scope: vulnerabilities in the Deadlock Mod Manager app or its own backend (report those to the [main project](https://github.com/deadlock-mod-manager/deadlock-mod-manager/security/advisories/new)), in Steam, or in a server you do not operate. Misconfiguration of a specific deployment, such as `TRUSTED_PROXY=true` without a proxy, is not a vulnerability in this project.

## Security model

The README's [Security model](README.md#security-model) and [Privacy](README.md#privacy-what-the-operator-sees) sections describe what the server protects and what an operator can see.
