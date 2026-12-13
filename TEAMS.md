# Gaugeback company workspaces

Use the hosted service for non-commercial research. Keep raw files on an approved workstation. Use aliases for companies, factories and people. Even aggregate counts can be sensitive. Only share them with the appropriate permission.

## First walkthrough

1. As the founder, [open private Fieldwork](https://gaugeback-fieldwork.berryorangutan128.chatgpt.site/api/inbox). Choose **Company workspace**. This opens your own research company and signs you in through Fieldwork. Return here to start a new founder session.
2. In **Team**, add a second factory alias. Under **Invite a teammate**, choose **Reviewer** and check one factory. Send the invitation privately with the [team sign-in page](https://gaugeback.vercel.app/teams.html). The app sends no email. Never post a key in a URL or shared chat.
3. The recipient enters the invitation once and saves the resulting personal sign-in key in a password manager. Use a separate browser profile for a second person. Sessions last two hours. Signing in again ends the previous session for that member.
4. Under **Reviews**, select two factories. Try the synthetic shaft example. The sender submits a review. The receiving reviewer chooses **Accept review** and then **Mark reviewed** or **Request evidence check**. Only the sending site can resubmit or close. Use **Refresh** to see changes. A stale edit fails so another person's change is preserved.
5. For an independent company use **Companies** in the founder account. Create an owner invitation. Never send your Fieldwork login or a founder ticket. Each new company has its own board, membership, logs and encrypted storage. The founder can reissue an unclaimed invitation. After it is claimed, the founder has no company access through that launcher.

## Permissions

| Role | Can see | Can change |
| --- | --- | --- |
| Owner | All company reviews, members, backups and history | All team permissions except own role, factories, reviews, manual backups and board restores |
| Administrator | All company reviews, members, backups and history | Factories, reviews, reviewers and viewers |
| Reviewer | Handoffs involving an assigned factory, company factory aliases for routing | Send from and respond for assigned sites |
| Viewer | Handoffs involving an assigned factory | Read only |
| Auditor | All company reviews, backups and history | Read and export signed history |

Every member can sign out. Key-based members can rotate their own key. Only the founder account provisions another company. Do not reuse an alias after removing a member. Invitations expire after 24 hours and are consumed once. Renewing credentials or removing someone invalidates their session. Changing permissions also ends the target session. If a member loses a key, an authorized manager can issue a replacement. An independent owner needs their original key or a signed-in session to rotate it. There is no email recovery or operator takeover.

The server validates role, company, factory, review state and board revision on each change. One active session per member uses a host-only Secure, HttpOnly, SameSite=Strict cookie. Keys and invitations are generated from random bytes. The hosted service stores keyed digests. Treat them as bearer credentials. Anyone with an unused invitation or a valid personal key can use it. Do not share a browser profile among different people.

## Scope of a handoff

**Practice** uses the synthetic example with 25 flagged, 14 unlinked, 161 within limits and 180 outside scope. For approved totals, open **Local cases → Export counts** in a [workstation session](BACKEND.md#for-a-reviewer-on-a-single-computer). Choose **Approved totals** on the board and select the counts file or enter the four numbers. Check the destination and consent before sending. The file parser runs on the device. The four numbers, source, topic and two factory references go to the server. The server records a review ID, timestamps and activity.

There is no automatic upload, document exchange, free-text evidence or tool identifier field. The counts are supplied by the sender and carry no independent verification. The parties must check original records through their own approved process. Closing a handoff does not release a product, confirm a pilot or certify a result.

## Backups and recovery

### Company reviews

A protected [Vercel cron job](https://vercel.com/docs/cron-jobs/usage-and-pricing) requests a backup daily in the 20:00 UTC hour, around 1:30–2:29 a.m. the following day in India. A successful run is recorded as **backup.daily**. Check **Backups** for the last successful copy. Use **Back up now** to create one immediately.

Each company retains references to seven daily copies, three manual copies and one safety copy. Each copy stores encrypted review data, factory aliases and history under a separate private object path. It excludes member keys, sessions and invitations. A copy is read back before becoming a restore point. An owner can restore the company's entire review board. Gaugeback takes a safety copy first, retains current access rights and factories, and records the restore as a new event. Restore the safety copy to undo the last restore. There is no merge of concurrent board changes. Unreferenced copies can remain if a write conflicts or cleanup fails.

This protects against mistaken board changes. It requires a working company record, the original secret and access to the same storage account. It does not provide independent disaster recovery for provider loss, a lost master key or deleted identities. The separate contact inbox is excluded to keep contact erasure effective.

### Private inspection cases

The Node workstation makes a signed SQLite copy after each save and deletion. **Back up now** makes a manual copy. It keeps seven recent copies, including copies that may contain deleted records. By default copies are in a vault-specific subfolder of `~/.gaugeback/backups/`. Set `GB_BACKUP_DIR` before starting to use an approved second disk. A copy on the same disk cannot protect against disk failure. Version contents and labels remain encrypted. Random identifiers, timestamps and local activity metadata remain readable. Back up the matching workstation key separately and protect that copy.

Keep the original backup filename. Stop the service. Use the actual backup path and a new directory that does not exist. For example, in Bash with Node.js 24 installed, run the following from the repository.

```sh
npm run recover -- "$BACKUP_FILE" "$HOME/gaugeback-recovered"
GB_HOME="$HOME/gaugeback-recovered" npm run workstation
```

Set `BACKUP_FILE` to the selected full path first. Recovery uses the original workstation key by default. Set `GB_KEY_FILE` to a protected key copy if the original is missing. The utility checks the file signature, SQLite integrity and local activity chain before copying into the new folder. Confirm the cases there before deciding what to keep. It refuses to overwrite an existing folder. If a backup fails, the live save can still succeed. Use the displayed warning to fix the disk or folder and retry the backup.

## Audit trail

**Activity → Export signed audit** downloads a JSON record of successful changes and sign-ins. Save a trusted initial export and its signing fingerprint outside the service. This ledger excludes rejected requests, page views and download activity. It includes actor identifiers, changes to permissions, handoff events, copies and restores. Keep these files private. Use Node.js 24 offline to check a later export against the earlier one.

```sh
node verify-audit.cjs current.json earlier.json
```

The verifier checks the Ed25519 signature, event sequence, hash links, company, public key and continuity of the earlier history. A single signed file needs an independently trusted fingerprint. The workstation has its own HMAC-linked activity for saves, revisions and deletions, available under **Local cases → Export activity**. It records a local operation without identifying a specific person. Local history starts when the upgrade is installed.

The application provides no edit or delete action for history. A server or system operator with the signing keys and storage control could still replace records. These controls provide tamper evidence, without a certified immutable archive or electronic signature system.

## Deployment notes

- The [company API](api/team.js) uses private Vercel Blob, a separate production-only `GB_TEAM_KEY` and independent derived keys for encryption, authentication and signatures. Keep this secret stable. Key loss can make existing records inaccessible. Replace it only with a planned data and signing-key migration.
- The [backup endpoint](api/team-backup.js) checks the production `CRON_SECRET`. Both custom secrets use independent 32-byte random values encoded as 64 lowercase hex characters. The schedule is in [vercel.json](vercel.json). After a secret change deploy again.
- This small research deployment caps new companies at 12 beyond the founder workspace, factories at 24 per company, members at 100 including removed accounts and reviews at 300 per company. The active encrypted object has a 4,000,000-byte uncompressed limit including its growing activity log. Plan a migration well before reaching these limits. Usage is also subject to the [hosting terms](https://vercel.com/legal/terms) and [free storage allowances](https://vercel.com/docs/vercel-blob/usage-and-pricing).
- Run [the tests](tests/team.test.js) before release. They simulate separate tenants, roles, concurrent edits, backup rotation and faulty data using a private storage stand-in. Real production checks should use only non-confidential sample material.
