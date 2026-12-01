# vis-core local showcase app

This app is a local, developer-focused showcase for `vis-core` that lives inside this repository.

It demonstrates multiple page types/components in one runnable app:

- `MapLayout` and `DualMapLayout` shells
- `TableLayout` (`/api/zones`)
- `DynamicForm` (with coordinate preview)
- `SVGGalleryManager` (metadata-driven filters + caveats/legends)
- `IFrameEmbedPage` (API/UI embedding)
- `AdminPage` route wiring

## Why this app exists

When developing in `vis-core`, this gives you a fast way to smoke-test real framework behaviour in an app context, without needing to switch repositories.

## Local setup

From the repository root:

```powershell
npm --prefix packages\vis-core install
npm --prefix apps\showcase install
Copy-Item apps\showcase\.env.example apps\showcase\.env.local
```

Then edit `apps\showcase\.env.local` as needed.

### Recommended `.env.local` values

```env
VITE_APP_NAME=showcase
VITE_APP_TITLE=vis-core Local Showcase
VITE_PROD_OR_DEV=development
VITE_API_BASE_DOMAIN=http://localhost:5265
VITE_API_BASE_DOMAIN_DEV=http://localhost:5265
VITE_APP_MAP_API_TOKEN=
VITE_SHOWCASE_IFRAME_URL=http://localhost:5265
```

## Running the showcase

### Option A (recommended): run from `packages\vis-core`

From `packages\vis-core`:

```powershell
npm run showcase:dev:with-core-watch
```

This starts the showcase Vite server and reads `vis-core` source directly via Vite aliases.

### Option B: run showcase only

From repository root:

```powershell
npm --prefix apps\showcase run dev
```

No separate `vis-core` build is required for local showcase development.

## API mode and fallback behaviour

The showcase uses **hybrid data mode**:

- It tries configured live API endpoints first.
- If a request fails, it falls back to local fixture data for:
  - Swagger schema
  - `/api/zones`
  - `/api/getgenericdataset?...`
  - form submit demo endpoint

This allows local development even when the API is offline, protected, or partially configured.

## Useful pages

- `/` home overview
- `/map-shell` map layout shell
- `/dual-map-shell` dual map shell
- `/zones-table` table demo
- `/dynamic-form` form demo
- `/svg-gallery` SVG gallery demo
- `/embedded-api-view` iframe demo
- `/admin` admin page wiring demo
