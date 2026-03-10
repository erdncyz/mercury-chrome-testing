# Mercury Browser Testing

Multi-version Selenium hub with a web UI. Users pick a browser/version, create a session, run tests, and close the session. Sessions run in Docker containers and are removed after use.

## What this provides

- Web UI for creating and monitoring sessions
- Docker-based browser sessions (Chrome/Firefox)
- Versioned browser selection in the UI
- Auto-pull of missing images on first use
- VNC access (when image supports it)

## Architecture

- `mercury-chrome` (Go) runs on `:4444` and manages sessions
- `mercury-chrome-ui` (Go + embedded React) runs on `:8080`
- UI proxies `/wd/hub` and `/status` to backend

## Quick start (local docker mode)

```bash
# From repo root
unset DOCKER_API_VERSION

go run . \
  -listen :4444 \
  -conf config/browsers.json
```

```bash
# In another terminal
cd ui

go run . \
  -listen :8080 \
  -mercury-chrome-uri http://127.0.0.1:4444
```

Open: `http://127.0.0.1:8080`

## Browser config

The UI dropdown is driven by `config/browsers.json`.

Example format:

```json
{
  "chrome": {
    "default": "126.0",
    "versions": {
      "126.0": {
        "image": "selenium/standalone-chrome:126.0",
        "port": "4444",
        "path": "/wd/hub",
        "tmpfs": {"/tmp": "size=512m"}
      }
    }
  }
}
```

Notes:
- Each version key appears in UI as a selectable version.
- `image` must exist in your registry.
- When an image is missing locally, the backend auto-pulls it.

## Session lifecycle

- Create: `POST /wd/hub/session`
- Delete: `DELETE /wd/hub/session/<id>`

The UI uses these endpoints automatically.

## Docker images

Recommended for VNC and stability:
- `selenium/standalone-chrome:<version>`
- `selenium/standalone-firefox:<version>`

These are multi-arch but some tags may be amd64 only. For Apple Silicon local testing, use amd64 emulation:

```bash
export DOCKER_DEFAULT_PLATFORM=linux/amd64
```

## Remote deployment (recommended)

Use the provided example config and compose file:

```bash
cp config/browsers.remote.example.json config/browsers.remote.json

docker compose -f docker-compose.remote.yml up -d
```

See `REMOTE_DEPLOYMENT.md` for production guidance.

## Performance tips

- Pre-pull popular versions (avoid first-user cold start)
- Increase `-limit` based on CPU/RAM
- Use SSD and tmpfs for `/tmp`
- Keep a controlled version matrix instead of every historical version

## Troubleshooting

**Requested environment is not available**
- Browser/version not found in config
- Backend started with the wrong `-conf`

**No such image**
- Image tag does not exist or registry login missing

**VNC disconnected / blank**
- Image does not include VNC server
- Tag not compatible with current platform

**Docker API mismatch**
- Run `unset DOCKER_API_VERSION` before starting backend

## Security

- Put TLS + auth in front of UI and backend (Nginx/Traefik)
- Restrict inbound ports to trusted networks
- Consider per-user auth via a reverse proxy

## Repo layout (key paths)

- `main.go` - backend entry
- `service/` - session/container lifecycle
- `config/browsers.json` - browser/version registry
- `ui/` - UI server (Go + embedded build)
- `ui/ui/` - React source

## Build UI

```bash
cd ui/ui
npm install
npm run build

cd ..
$(go env GOPATH)/bin/statik -src=./ui/build
```

Then restart the UI server.

## License

See repository license files.
