# BreatheSafe India — Clean-Air Co-Pilot for Indian Families & RWAs

Strict TypeScript, accessible, privacy-first atmospheric guidance app translating real-time AQI telemetry into household lung-dose prevention, frugal DIY filtration, low-emission daily routines, and Resident Welfare Association (RWA) circulars.

## Architecture & Module Map

- **Entry & Shell**: `src/main.tsx`, `src/BreatheSafeApp.tsx` (ErrorBoundary, `Telemetry`/`Preferences`/`Ai`/`Ui` context provider, lazy-loaded secondary views)
- **Domain Types, Constants & Datasets**:
  - `src/types/{telemetry,household,ai}.ts` — strict immutable TypeScript contracts
  - `src/constants/scientific.ts` & `src/constants/rwaConstants.ts` — frozen Berkeley Earth (`22 µg/m³ = 1 cig/day`, `12 m³/day`), RWA, WHO 24-hour/bar-scale, pollutant bounds, and 3-year purifier TCO constants
  - `src/constants/aqiBands.ts` — US-EPA breakpoints mapped to CAQM GRAP equivalents + uniform diurnal trend slot classifier
  - `src/constants/uiClasses.ts` — shared Tailwind semantic surface, card, pill, badge, and button tokens
  - `src/data/{cities,defaults,indoorHacks,swapsAndHacks}.ts` — Indian city stations, baseline defaults, indoor protection hacks, and eco-swaps
- **Services**:
  - `src/services/airQualityApi.ts` — Open-Meteo AQI & Geocoding clients (`&timezone=auto`, bounded 50-entry 3-minute coordinate cache, rate limiting, deterministic hour labels, AbortController timeouts)
  - `src/services/geminiClient.ts` — optional BYOK Gemini client sending key strictly via `x-goog-api-key` header with untrusted-data XML delimiters
  - `src/services/offlineAdvisor.ts` & `src/services/aiAdvisor.ts` — deterministic offline atmospheric engine, GenUI intent detection, and 4-pillar custom action plan synthesis
- **Hooks, Context & UI Components**:
  - `src/context/BreatheSafeContext.tsx` — granular domain slices (`useTelemetry`, `usePreferences`, `useAi`, `useUi`)
  - `src/hooks/{useAirTelemetry,useGpsLocation,useHouseholdPreferences,useAiCopilot,useAiKeyState,aiCopilotHelpers,useBreatheSafeState,useDebouncedStorage,useCitySearch,useFocusTrap}.ts`
  - `src/components/{common,layout,dashboard,indoor,tabs,widgets}` — accessible UI views, modals, telemetry charts, and interactive GenUI widgets
- **Utilities, Security & Testing**:
  - `src/utils/{http,security,securityPatterns,storage,schemas,tabNavigation}.ts`
  - `src/utils/{metrics,exposureMath,rwaMetrics,routineBuilder,telemetrySim,airDataParser}.ts`
  - `tests/*.test.{ts,tsx}` — 11 unit, component, widget, hook, security, API, flow, and `axe-core` accessibility suites enforcing V8 coverage thresholds

## Scripts

```bash
pnpm install
pnpm typecheck       # strict TypeScript check (tsc --noEmit)
pnpm lint            # zero-warning ESLint + react-hooks + jsx-a11y strict
pnpm test:coverage   # Vitest + V8 coverage thresholds (or: pnpm vitest run --coverage --maxWorkers=2)
pnpm build           # production build with CSP injection
pnpm check           # full CI gate
```
