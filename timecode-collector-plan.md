# Timecode collector implementation plan

## Agreed behavior

- Add a **collapsed-by-default `Timecodes` section** directly above **Tournament / Broadcaster Logo**.
- Use these websocket actions:
  - `startCollectingTimecodes`
  - `pinTimecode`
  - `wipeTimecodes`
- **Start** is one-shot:
  - The first Start records the backend's `Date.now()` as the origin and begins collection.
  - Repeated Start commands while collecting are ignored.
  - Start does **not** automatically insert `00:00`.
- **Pin** is accepted only while collecting:
  - Calculate `offsetMs = max(0, Date.now() - originMs)` in the backend.
  - Append the offset to the collected list and broadcast the updated snapshot.
  - Ignore client-supplied timestamps.
- **Wipe** stops collection, clears the origin and all pins, and returns the collector to its initial state.
- Copy timestamps only, in pin order, one per line with no trailing newline:
  - Under one hour: `00:00`, `01:05`, `59:59`
  - One hour or more: `01:00:00`, `01:02:03`
  - Floor offsets to whole seconds; do not copy milliseconds.
- All collector state is volatile and must be empty after a backend restart.

## Backend implementation

### `back/handlers/home.ts`

1. Add a dedicated snapshot field with concrete defaults:

   ```ts
   timecodeCollector: {
       collecting: boolean,
       offsetsMs: number[]
   }
   ```

2. Keep the epoch origin in a private service field rather than broadcasting it:

   ```ts
   private timecodeOriginMs: number | null = null
   ```

3. Add the idle collector to `DEFAULT_SERIES_DATA`.

4. After config loading in the constructor, explicitly restore the idle collector and `null` origin:
   - This handles older configs missing the field.
   - It also prevents stale config-supplied timecodes from surviving reconstruction.
   - Guard against a missing `seriesData` before normalization.

5. Add the three command cases to `handleCommand()` and corresponding service methods:
   - `startCollectingTimecodes`: ignore if already collecting; otherwise set the origin, set `collecting: true`, clear offsets, and broadcast once.
   - `pinTimecode`: ignore while idle; otherwise calculate and append the backend-derived offset, then broadcast once.
   - `wipeTimecodes`: reset the origin and collector to idle/empty, then broadcast.

6. Reuse `sendUpdatedStateToCaller()`; no transport or serializer changes are needed.

7. Do **not** modify:
   - `back/index.ts`
   - Legacy `back/wrapper.ts`
   - `back/config.template.json`
   - Reconnect `catchup`
   - Generated files under `dist/`

### `back/handlers/home.test.ts`

Write failing tests first, using `spyOn(Date, "now")` and restoring it afterward:

- Initial state is idle and empty, including after config loading and service reconstruction.
- Separate service instances do not share offsets.
- First Start records the origin and broadcasts collecting state.
- Repeated Start does not change the origin or offsets.
- Pin while idle is ignored.
- Pins at mocked times produce correct millisecond offsets in insertion order.
- Client-provided `value` timestamps are ignored.
- Wipe clears pins, stops collection, and resets the origin; a subsequent Start uses a new origin.
- Dispatcher wiring for all three exact command names.
- Exactly one broadcast for each accepted mutation.
- Update existing exact full-state serialization expectations.

## Frontend implementation

### State and formatting

- Add matching idle defaults to `front/client-app/src/config.js`.
- Treat incoming collector data defensively because snapshots replace the entire frontend state and older backends may omit the field.
- Add `src/timecode.helpers.js` with pure functions for:
  - Validating non-negative finite offsets.
  - Flooring milliseconds to seconds.
  - Formatting `mm:ss` or `hh:mm:ss`.
  - Formatting the complete list as newline-separated text.
- Use the same formatter for displayed entries and copied text.

### `src/components/TimecodeCollector.jsx`

Create a presentational component that renders a separate Ant Design `Collapse`:

- `defaultActiveKey={[]}` so it starts collapsed.
- Buttons labeled:
  - `Start collecting timecodes`
  - `Pin timecode`
  - `Wipe timecodes`
  - `Copy timecodes`
- Render backend-provided offsets as a formatted list; do not maintain a local optimistic array.
- Disable Start/Pin/Wipe while disconnected so queued commands cannot execute at misleading later times.
- Disable Start while collecting and Pin while idle.
- Keep Wipe available while collecting, even with no pins, so it can cancel collection.
- Disable Copy when there are no valid entries; copying may work offline from the last snapshot.

### `src/ConfigurationCenter.jsx`

- Derive collector state from `teamsData` and define callbacks using the existing `send` from `useTeamsData()`.
- Render `<TimecodeCollector />` immediately before the Tournament / Broadcaster Logo card, currently around `ConfigurationCenter.jsx:507`.
- Do not add collector data to reconnect catchup payloads.
- Do not create another websocket or subscription.

### Clipboard and notifications

- Extract the generic clipboard/notification behavior from `copyURI` into a reusable helper while preserving its scene-specific URL and descriptions.
- Use that helper for Copy timecodes:
  - Copy the formatted newline-separated list with `navigator.clipboard.writeText()`.
  - On success, call `notification.open()` with the same `Copied to clipboard` message style as Scene links and a timecode-specific description.
  - Preserve unsupported-browser and failure notifications.
- Copy must not emit a websocket command.

## Frontend tests

Add failing tests before implementation:

- `timecode.helpers.test.js`:
  - Zero, sub-second flooring, minute/hour rollover, padding, invalid values, and newline joining.
- `TimecodeCollector.test.jsx`:
  - Collapsed initially; expands and collapses from its header.
  - Backend values and later snapshots render correctly.
  - Exact Start/Pin/Wipe payloads and disabled states.
  - Copy writes the expected text, does not call `send`, and triggers success, failure, and unsupported-clipboard notifications.
- `ConfigurationCenter.test.jsx`:
  - Verify placement above Tournament / Broadcaster Logo and command integration.
- Keep all existing `copyURI.test.jsx` cases passing after the clipboard refactor.

## Documentation and delivery

- Branch from latest `main` as `feat/timecode-collector`; this feature is independent of the unmerged X integration PR #76.
- Document the three commands and volatile state contract in `Architecture.md`.
- No Electron, Stream Deck, REST, or persistent-config changes are required.
- Verify with:
  - Backend: `npm test -- --runInBand`
  - Frontend: `npm run tests`, `npm run lint`, and Prettier on changed files
  - Builds: frontend/backend builds and `npm run build:electron-app` with approval
- Manually smoke-test Start → delayed Pins → Copy/paste → Wipe → restart, confirming restart returns an empty collector.
