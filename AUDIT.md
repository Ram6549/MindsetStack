# Audit fixes — 29 September 2026

Pass 2 implements the approved findings. Habit scoring follows the approved rule: explicit success only, elapsed days through today, with blank days incomplete. No major dependency upgrades were applied.

## Security and behavior changes

| Finding | Before | After |
| --- | --- | --- |
| S1: external links | Every URL was passed to the OS. | Only HTTP(S) URLs without embedded credentials can open externally; opening failures are handled. |
| S2: navigation/permissions | No explicit restrictions. | Renderer navigation/redirects are blocked, unused permissions denied, sandbox explicitly enabled. Vite listens on loopback with a fixed port. |
| S3: imports | Only the export marker was checked; arbitrary content was saved. | Version, object shapes, field types, dates, unique task IDs, completion states and size limits are checked before writes. Version 1 legacy string habits remain supported. Files over 2 MB are rejected. |
| S4: CSP | No policy. | Production builds permit local scripts, required styles/fonts/images, and block inline scripts and network connections from application JavaScript. Development HMR is unaffected. |
| S5: privacy | No useful explanation of profile privacy. | README documents unencrypted storage and backups, profile access limitations, and Google Fonts requests. Encryption/authentication were not added. |
| H1: storage failures | Errors were swallowed; deleting/restoring could lose data after a failed write. | Failed writes produce feedback. Multi-key operations roll back completed writes on ordinary failures. Source/bin deletion happens in the same guarded operation. Emergency export includes unsaved active-profile edits. |
| H2: state mutation | Habit updates mutated nested previous state and could advance twice under Strict Mode. | Updated maps are copied and the three-state cycle remains blank → done → missed → blank. Review edits also avoid mutation and writes inside updater functions. |
| H3: persistence | A 200 ms timer could be cancelled by profile switching or closing. | Committed edits save synchronously before the next interaction; switching loads the new profile's data together with its ID. Failed saves remain visible. |
| H4: concurrent windows | Desktop instances could overwrite stale data; browser warning claimed synchronization. | Desktop second launches focus the existing window. Browser warning accurately describes unsynchronized data and overwrite risk. |
| D1/H5: scoring | Avoidance success rules differed; future days could inflate scores beyond 100%. | Shared success predicate and elapsed-day bounds across tracker, dashboard, review and year view. Future cells remain editable but excluded from habit scores. Dashboard task completion also uses nonblank tasks consistently. |
| H6: task/profile context | Invalid days and stale selections could survive a context change. | Task UI remounts per profile/month, starting on today for the current month or day 1 otherwise. Habit selection resets on profile switch; review state resets on profile reset. |
| H7: week search | Monday midnight was excluded, and adjacent-month empty days were missing. | Week boundaries use Monday midnight through the next Monday; cross-month weeks include all seven days. |
| H8: file errors | Unreadable files had no feedback. | FileReader errors are displayed. |

localStorage is still not a crash-safe transactional database. Rollback cannot guarantee recovery if the process or storage device fails, and the UI reports rollback failures. Save operations are now synchronous, a deliberate tradeoff for this small local application. Browser tabs remain unsynchronized; use a single tab.

## Small cleanups: before and after

| Item | Before | After |
| --- | --- | --- |
| R1 | Identical normal/avoid branches in the cell cycle. | One expression for the identical cycle; the separate state-mutation fix is a behavior correction. |
| R2 | Unused `MONTHS`, `TASK_PRIS`, `TASK_STATS` imports and unused completion/task props. | Removed. Existing month-key/label helpers are reused. |
| R3 | Electron `process` failed lint under browser-only globals. | Narrow Node globals for Electron and tests; generated release output excluded. |
| R4 | Unrelated `search_parent.cjs` exposed a personal transcript path. | Removed; the script was not executed. |
| Lint after dependency update | New hook diagnostics flagged storage-error feedback, stale cursor/review effects and callback dependencies. | Storage error feedback has two explained line-level exceptions; cursor reset happens in input handlers; keyed review remount replaces redundant reload effect; callback dependencies are explicit. Dashboard totals are derived after mapping. No rules were globally disabled. |
| Reusable pieces | Existing useful UI components already shared. | No component architecture rewrite. Only small success/date helpers and a URL-policy helper were added where directly used/tested. |

## Dependency changes

Installed/locked versions; package-lock.json was updated, including compatible transitive fixes.

| Package | Before | After |
| --- | --- | --- |
| react | 19.2.4 | 19.3.0 |
| react-dom | 19.2.4 | 19.3.0 |
| @eslint/js | 9.39.4 | 9.39.5 |
| @types/react | 19.2.14 | 19.3.0 |
| @types/react-dom | 19.2.3 | 19.3.0 |
| @vitejs/plugin-react | 6.0.1 | 6.1.1 |
| concurrently | 9.2.1 | 9.2.4 |
| eslint | 9.39.4 | 9.39.5 |
| eslint-plugin-react-hooks | 7.0.1 | 7.1.1 |
| eslint-plugin-react-refresh | 0.5.2 | 0.5.7 |
| globals | 17.4.0 | 17.12.0 |
| vite | 8.0.0 | 8.3.1 |

Electron remains 36.9.5, cross-env 7.0.3, and electron-builder 26.15.3. Some manifest minimums were refreshed without changing these installed versions. No new test-framework dependency was required.

`npm audit`: **18 affected packages (3 critical, 11 high, 3 moderate, 1 low) → 2 high, 0 critical**. Remaining packages are `electron` and `extract-zip`; npm recommends Electron 44.4.5, a major upgrade. Electron ships in the desktop app despite being a devDependency; the remaining risk is not confined to development.

## Verification

- Production Vite build passes on Node 24.
- ESLint passes with zero errors/warnings.
- 13 Node regression tests pass: malformed/oversized imports, legacy data, unique IDs and invalid dates, failure rollback, delete/restore roundtrip, emergency exports, URL policy, habit scores and week boundaries.
- Headless browser checks pass: Strict Mode toggle, immediate save, profile isolation, short-month navigation, failed active-profile deletion feedback/data preservation, consistent scores across all four views, malformed import rejection, seven-day cross-month search, and no uncaught page errors in those flows.
- Electron smoke checks pass using the real runtime and production files with an isolated temporary user-data directory: startup, inline-script CSP blocking, navigation blocking, denied notification permission, external-link allowlist, and second-instance exit. External browser opening was intercepted in this test to avoid launching OS handlers.
- A new Windows installer was not built or signed. Git history was not scanned; Git was unavailable in this environment.

These targeted tests improve confidence but are not complete application coverage.

## Decisions still required: major versions

| Upgrade | Migration note |
| --- | --- |
| Electron 36.9.5 → 44.4.5 | Highest priority: review intervening Electron/Chromium/Node breaking changes, then test Windows packaging, startup, storage, downloads and security behavior. Clears the two remaining npm findings according to the current audit. |
| ESLint 9.39.5 → 10.11.0 and @eslint/js 9.39.5 → 10.0.1 | ESLint 9 is reported unsupported by npm; review Node requirements, config and plugin compatibility together. |
| concurrently 9.2.4 → 10.0.5 | Review Node requirements and command/process lifecycle behavior. |
| cross-env 7.0.3 → 10.1.0 | Review Node requirements and verify Windows development scripts. |

Encryption, account authentication, cross-tab synchronization, and imports beyond the documented limits remain separate feature decisions, not part of this audit patch.
