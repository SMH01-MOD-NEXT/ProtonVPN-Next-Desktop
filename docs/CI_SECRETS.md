# CI/CD variables for the GitLab pipeline

Add these under **Settings → CI/CD → Variables** in
`gitlab.com/SMH01/pvpn-next-desktop`.

## Required (Telegram upload)

| Variable | Type | Masked | Protected | Description |
| --- | --- | --- | --- | --- |
| `TG_API_ID` | Variable | no | yes | `api_id` from <https://my.telegram.org> → API development tools. Numeric. |
| `TG_API_HASH` | Variable | yes | yes | `api_hash` from the same page. |
| `TG_BOT_TOKEN` | Variable | yes | yes | Bot token from @BotFather. Telethon logs in as this bot, so the 2 GB per-file limit applies instead of the 50 MB Bot API limit. |
| `TG_CHAT_ID` | Variable | no | yes | Target chat. Channels/supergroups look like `-1001234567890`; a `@username` also works. The bot must be an admin with permission to post. |

## Optional

| Variable | Description |
| --- | --- |
| `TG_TOPIC_ID` | Forum topic (message thread) id, if the target group uses topics. |
| `DIST_DIR` | Artifact root for the upload script. Defaults to `dist`. |

## Notes

- Mark every secret as **Protected** and enable **Expand variable reference** off;
  the pipeline only runs on the default branch, tags and manual/web runs.
- The `verify-secrets` pre-flight job fails fast when any of the four required
  variables is missing or the bot token is rejected by Telegram.
- The CLI submodule is cloned over HTTPS (`GIT_SUBMODULE_FORCE_HTTPS`), so no
  deploy key is needed as long as `pvpn-next-cli` stays public. If it becomes
  private, add a **Deploy token**/`CI_JOB_TOKEN` allowlist entry instead of a
  variable.
- `build:windows-cli` uses docker-in-docker, so the project needs a runner that
  allows privileged mode (GitLab SaaS shared runners do).

## Not configured yet (deliberately)

These are used by the Android pipeline in `ProtonVPN-Next-MIRROR` and are **not**
required here until R2 publishing, the AI changelog, releases or signing are added:
`R2_ENDPOINT`, `R2_ACCESS_KEY`, `R2_SECRET_KEY`, `R2_BUCKET`, `GEMINI_API_KEY`,
`GITLAB_TOKEN`, `GITHUB_TOKEN`, `SENTRY_AUTH_TOKEN`, `SIGNING_KEY_BASE64`.
