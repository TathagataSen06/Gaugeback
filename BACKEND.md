# Gaugeback backend

Use the [public demo](https://gaugeback.vercel.app) for examples and research conversations. Use the **local workstation** for approved, de-identified inspection data. Use the [company guide](TEAMS.md) for invitation-only collaboration, backup recovery and signed history. The stores are separate. There is no cloud sync of inspection cases.

## For the owner

1. Share the [manufacturer example](https://gaugeback.vercel.app/shop) or [lab example](https://gaugeback.vercel.app/lab). **Check on server** repeats a built-in calculation with the selected controls. The browser and server use the same calculation logic, so matching results only check consistency.
2. A visitor can [request a conversation](https://gaugeback.vercel.app/feedback.html) with their email, workplace type, preferred conversation, topic and permission to reply. There is no free-text message or file field.
3. Open the [private Fieldwork inbox](https://gaugeback-fieldwork.berryorangutan128.chatgpt.site/api/inbox) using your Fieldwork account. If the session expires, reopen the link. The launcher requires private site access and gives the browser a 10-minute ticket. Never share a ticket.
4. Check requests manually. A request does not verify the address or book a call. Use **Mark contacted** after a reply, **Close** when done, or **Stop contact** to suppress the address in this inbox. Apply the same preference separately in any outreach tracker. **Erase contact** removes all inbox entries for the address, including the stop marker.
5. Record actual completed conversations and approved pilot activity in Fieldwork separately. This inbox sends no mail, creates no calendar entries and awards no pilot or interview credit.

## For a reviewer on a single computer

Use Node.js 24.x and a full checkout or extracted GitHub ZIP with the included `dist/` folder. No cloud credentials, package installation or running internet connection are required for this mode.

```sh
npm run workstation
```

1. Open the private address printed by the terminal on that computer. It binds to `127.0.0.1` on a random port. Keep this terminal private. Reopen the printed address after a page reload. Stop the service with Ctrl+C.
2. With dependencies installed, check the cap example first. Expect 4 flagged and 6 unlinked readings. The legacy dist fallback without dependencies starts with shafts, 25 flagged and 14 unlinked readings. Choose **Local cases** and **Replay on this workstation**. Use **Import file** for an approved copy with the [inspection columns](README.md#review-an-inspection-log).
3. Enter a short de-identified label and choose **Save case locally**. Use **Save revision** after changes. Reopening an older revision allows saving a separate case. A stale write or deletion returns a conflict. Reopen the newest version before proceeding.
4. **Export results** produces a plain CSV. Treat it and any JSON or HTML downloads as sensitive. **Delete case** removes every active revision. Deleted records can remain in the last seven backups and earlier downloads. See [workstation recovery](TEAMS.md#private-inspection-cases).

The existing standalone `dist/Gaugeback-offline.html` also works by itself. It has no database connection. Save a JSON download before closing a standalone session.

### Storage and recovery

On the workstation, `~/.gaugeback/cases.sqlite` holds encrypted case labels and review snapshots. IDs, version numbers and save times remain readable. Snapshots contain the eight inspection columns, settings, queue order, evidence history and calculated counts. Reference CSVs used for comparison stay transient. For real cases keep customer names and secrets out of identifiers, notes and labels.

The server uses AES-256-GCM with a randomly generated key in `~/.gaugeback/workstation.key`. A person with access to both files can decrypt the records. Use a protected OS account and disk encryption. Stop the server before performing an approved backup. Store a protected copy of the key separately. Recovery requires the matching database and key in the original directory. The service refuses to generate a replacement key for an existing database. A lost key can make all saved cases unreadable.

Local actions use JSON POST requests to `/vault/{list,save,load,replay,compare,export,delete,backup,audit}` with the matching loopback origin and session bearer. The session value is removed from the visible URL on launch. Requests are limited to 32,000,000 bytes. Case updates are SQLite transactions. Replays, comparisons and exports run against the current code. Preserve the reviewed export and software version separately if reproducibility matters.

## Hosted service

Vercel builds the public assets with `npm run build` and runs Node.js functions in Mumbai. The public asset list is defined in [prepare-demo.cjs](prepare-demo.cjs). It excludes database files, tests, the source archive and the workstation service.

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/health` | GET | Check configuration and access to the private inbox store without returning contacts. |
| `/api/requests` | GET, POST | Issue a 30-minute form ticket or accept one consented request. No public listing. |
| `/api/replay` | POST | Recompute pins, optics, probes, synthetic shafts or practice comparison using only preset inputs. |
| `/api/inbox` | GET, POST | Read or update requests using an owner token and version checks. |

POSTs require the production origin, `X-Gaugeback: 1` and JSON bodies up to 2 KiB. The server validates the exact fields and rejects files and extra data. See [request tests](tests/backend.test.js) for examples. The origin check limits browser calls. Owner access additionally requires a valid signed token.

| `/api/team` | POST | Company accounts, handoffs, roles, activity and board recovery. |
| `/api/team-backup` | GET | Scheduled company snapshots and an independent encrypted inbox sweep with a private cron credential. |

### Deployment and secrets

- Keep the GitHub repository and Vercel Blob store private. The demo website itself is public. Keep the real credentials out of Git, browser code, test fixtures and logs.
- Production needs `BLOB_READ_WRITE_TOKEN` for the private store, `GB_DATA_KEY` for encryption and keyed hashes, and an independent `GB_OWNER_KEY` for signing owner tickets. The team service also uses `GB_TEAM_KEY` and `CRON_SECRET`. All four custom keys are 32 random bytes encoded as 64 lowercase hexadecimal characters. The owner signing secret must match the separate Fieldwork launcher. Keep the data key and Blob credentials out of Fieldwork.
- When changing the hostname, update the trusted origin in [server/http.js](server/http.js) and the redirect in Fieldwork together. Preview deployments have no need for production secrets.
- Changing the data key without migrating encrypted records and keyed identifiers can make the inbox unusable. Rotate the owner key in both services together. Test with an isolated store before migrating anything.
- After deployment, check [health](https://gaugeback.vercel.app/api/health), both public examples and the owner launcher. For an end-to-end smoke test, use a unique reserved `.invalid` address, verify the status change, erase that address only and refresh. Use no customer addresses in tests.

### Capacity and boundaries

The research inbox is one bounded AES-256-GCM encrypted object in private Vercel Blob with conditional writes and conflict retries. The service suppresses repeats for the same address and purpose within 24 hours. It caps accepted submissions at five per hourly source bucket, 40 total per hour and 300 stored requests. A keyed source hash is used for the application rate counter. Infrastructure logs are separate from the inbox. Each request, including any stop status, expires 90 days after creation. Expired requests are filtered on every successful transaction. The authenticated daily maintenance route also rewrites the active inbox without expired records and clears outdated hourly counters. Verify daily executions of /api/team-backup in production logs. A failed maintenance run returns an error and removal may be delayed until the next successful transaction or run. Inbox retention does not govern separate email, exports or infrastructure logs.

This is a small research prototype. Keep usage within [Vercel Hobby limits](https://vercel.com/docs/plans/hobby) and [Blob allowances](https://vercel.com/docs/vercel-blob/usage-and-pricing). Exhausting a free allowance can interrupt service. The local workstation can continue offline. Review hosting terms and capacity before any commercial rollout.

The workstation assumes one trusted local user. Backups and activity are local. Hosted roles apply to shared review totals only. There is no certified immutable archive or electronic sign-off. A flag is a prompt for review by qualified personnel. No result certifies calibration or authorizes product release.

## Developer checks

Use Node.js 24.x and `zip`. Run `npm ci --ignore-scripts`, `node build.js`, `npm run build` and `npm test` in order. The [workstation tests](tests/vault.test.js) create temporary databases and exercise restart, encryption, input handling, version conflicts and HTTP requests. The controls test uses a simulated document with the real local HTTP service. The [inbox tests](tests/backend.test.js) use a storage stand-in and temporary keys.
