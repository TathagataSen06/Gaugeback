# Gaugeback field guide

Use the [90-second walkthrough](https://gaugeback.vercel.app/demo.html) for a product conversation. Begin a discovery interview with the person's own experience. Showing the example first can steer their answer.

## Live demo

| Cue | Talk track |
| --- | --- |
| 0:00 | Imagine a micrometer comes back reading high. Which earlier cap diameters would your team check again? |
| 0:11 | We have 120 synthetic readings across four lots. The reviewer chooses MC-07, November 2–5, an assumed error from zero to +25 µm and a separate ±2 µm margin. These settings are illustrative. |
| 0:24 | The other gauge accounts for 30 readings. Four of the remaining 90 flag. Six have no gauge ID. Leaving them out would hide work. |
| 0:36 | C003 measured 27.968 mm. Its lower end is 27.968 minus 0.025 minus 0.002, or 27.941 mm. That is 9 µm below the 27.950 mm limit. A flag triggers investigation. |
| 0:49 | The simulated register connects QC-18 to MC-07. Confirm it and two more readings flag. The original rows are preserved. |
| 1:02 | Both lists flag six. Only five flagged IDs overlap. C052 appears only in the replay and C053 only in the archive. A quality owner must check both. |
| 1:17 | A willing quality owner could supervise one free, offline replay of a closed case on the shop's computer. The shop keeps the records and decides what the findings mean. |

To show the same result in the [workspace](https://gaugeback.vercel.app/workspace.html?open=closures), click **Confirm QC-18 → MC-07**, then **Compare with practice archive**. The exercise uses a deliberately different archive. Agreement of 88 out of 90 describes this exercise alone.

## Ten-minute conversation with a manufacturer

Opening question for review before a human reply, adapted to the specific thread when one arrives

> The last time a gauge came back outside tolerance, what did you open first to find the jobs it had checked?

1. Ask what actually triggered the last lookup and who picked the review window. If this has never happened, ask about their most recent gauge-to-job lookup and its trigger.
2. Reconstruct the first three steps. What identifier connected the certificate to the gauge, then to a job, lot or individual reading?
3. If they mention Excel, ask which column they filtered and what they did when it was blank. For paper, ask how they found the right sheet and who verified it. For a tracking system, ask what still needed a manual check after running the report.
4. Ask how they verified the affected list was complete and who could challenge it. Where did the work pause? Was time actually recorded or is the estimate from memory?
5. Ask what they would do if the same event occurred tomorrow. Who is responsible for the final quality review?

Listen for evidence against the idea. A reliable existing report, rare incidents, missing readings, or no authority to use an offline program may make the product unnecessary or impractical. Do not ask for a file, screenshot, customer name or record ID.

Count one interview per distinct manufacturing shop only after a real completed conversation about past work. Keep a private reference to the supporting conversation, date, role, trigger, sequence and unresolved issue. An introduction, lab conversation, single reply, demonstration or scheduled call cannot establish completion. Use an independent shop code to avoid double counting.

## One supervised replay

Only with a willing shop quality owner. All proposed terms, human replies and meeting arrangements require founder review. The script below is for discussion after interest, with no commitment.

> Would it be useful to compare your existing review with a replay of one closed case on your own offline computer, at no charge? You would supervise it and keep all records there.

| Stage | Evidence to retain separately |
| --- | --- |
| Authorisation | Explicit owner permission for one closed case and the agreed boundaries. A booking or interest is insufficient. |
| Run | An actual owner-supervised run on historical records at the shop. Confirm the gauge, affected interval, units, applicable error behaviour, margin and evidence for every linked sheet. Stay offline. Stop on unsupported data. |
| Timing | Record the original method, time source and replay effort. Include preparation, matching, evidence lookup and checks in the replay total. Leave time blank if the comparison is unreliable. |
| Differences | Compare all IDs locally. Separate flags unique to either list, unresolved IDs, scope mismatches and unlinked records. Investigate each with the owner. No assumption that the archive or replay is correct. |
| Review | Record whether the owner reviewed the findings, any unresolved issues, and whether any specific aggregate can be shared. No shop approval is implied by a checkbox. |

Count at most one pilot per shop once both explicit permission and the supervised historical run have independent evidence. Record review, disagreements and timing separately even after the run. Avoid retaining identifiers outside the shop. Never upload a real case to the public demo. No shipping, recall, calibration or release decision is automated.

### Fair comparison with the existing process

Use the same historical case and definition of a flag, with the owner controlling both lists. Keep the archive sealed until the replay list is fixed. Include the time to locate the original information in each method. If the owner repeats a manual lookup, record the order and any advantage from familiarity. Compare costs only when scope and work are equivalent. A recovered historical duration, a recalled estimate and a fresh timed run are different kinds of evidence.

Calculate minutes saved as original effort minus preparation minus replay and checks. Retain negative results. Mark missing times unreported. A faster list with unexplained omissions needs investigation before any claim of improvement. The synthetic spreadsheet verifies logic and cannot demonstrate labour savings.

## What to test against existing products

Public pages checked 14 December 2026. The plans cover different work. These prices do not establish willingness to pay for Gaugeback.

| Source | Published offer | Question for a shop |
| --- | --- | --- |
| [GAGEtrak Pro](https://gagetrak.com/features/) | Tracks gauge use, including products and characteristics, and supports failure notices. | When you used that report, what was still needed to find the individual readings? |
| [GageList](https://gagelist.com/pricing/) | Free for five users and 25 gauges. Core lists US$79 per month billed annually. | What happened after the gauge history was available? |
| [ACE Calibration Management](https://acesoft.in/products/ace-calibration-management-system/) | The 100-instrument page shows Essential at ₹42,000 per year for five users, with calibration history and reminders. | Which part of the last investigation still required a spreadsheet? |

The first test is whether a shop can reconstruct an affected list that its existing software cannot readily produce. Investigate the specific manual gap before discussing pricing. If the records cannot be linked, a better inspection log may be the first thing the shop needs.

## Founder summary

Gaugeback helps shop quality engineers find which past measurements need a second look when a gauge fails calibration. It replays a reviewer-selected error range against accepted measurements, surfaces missing gauge IDs and compares individual readings with the previous review. The prototype runs locally. The first hypothesis is that a manufacturer with an existing gauge register still spends time joining it to inspection records.

Evidence to seek before making a traction claim includes independently documented shop interviews, authorised supervised historical runs, comparable end-to-end minutes, missed or extra flags, remaining evidence gaps and repeat use. Software tests and the synthetic case demonstrate product behaviour only.

## Trial materials · v0.3.0

- The [test pack](https://gaugeback.vercel.app/checks.html) and [one-page plan](https://gaugeback.vercel.app/trial.html) can be assessed without access to any shop record. A volunteer can choose **Review the synthetic test pack** on the contact form. Keep technical review, publication consent, a manufacturer interview and a pilot as separate events.
- In an approved replay, save a pre-comparison record via **Export report → Save review record**. Preserve its full SHA-256 independently at the shop. Reveal the earlier decisions only afterwards. The comparison dialog can export a second record with the disputed IDs, findings, action references and optional timing. Comparison documents contain IDs. Only the owner can authorise disclosure of anonymous totals.
- Record aliases and revision references are assertions. An editable HTML record with a separate checksum cannot establish identity, formal sign-off or immutability. Keep the authoritative record and actions in the shop’s controlled system. The [draft clauses](EVALUATION-REVIEW.md) remain internal.

## Evidence to collect before the Spring 2027 application

The [YC application page](https://www.ycombinator.com/apply/) listed 15 February 2027 at 8 pm Pacific when checked on 15 December 2026. That is 16 February at 9:30 am in India. Recheck before submitting. The [FAQ](https://www.ycombinator.com/faq) explains the full-time expectation. The shop targets are internal goals. YC does not promise admission for hitting them.

The working hypothesis is that evidence is split across records that a shop already maintains. [Gaugify](https://www.gaugify.io/blog/calibration-management-software-for-automotive-manufacturing) discusses drift relative to tolerances and [CalibrationOS](https://calibrationos.com/learn/as9100-7-1-5-calibration-requirements) describes instrument impact tracing. These are vendor statements. Test whether reconstructing a specific case offline saves work or exposes meaningful gaps when the existing system has already produced a list.

1. Ask the person who did the last lookup which source they opened first, where the actual instrument ID appeared and which lookup they had to repeat. Never request a document or identifier.
2. Ask what established completeness, how they handled an ambiguous sheet and what the reviewer challenged. If the current system already did everything, capture that finding.
3. Separate original recorded minutes from estimates. Compare the same scope, including preparation. Record any unexplained omission before making an efficiency claim. One missing accepted reading may matter more than the elapsed time.
4. Ask who funded the last comparable change and which approval step mattered. Record only actual purchasing behaviour. Do not treat listed competitor prices, hypothetical spending, vendor failure rates or certificate counts as customer evidence.
