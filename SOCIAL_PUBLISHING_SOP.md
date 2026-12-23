# AU Finance & Advisory — Social Publishing SOP
Effective 16 November 2026. Applies to Buffer publishing on LinkedIn (AU Finance & Advisory) and X (@Accounting_Uni).

## Non-negotiable principle
NEVER publish, schedule or replace an AU social post without the user's explicit approval of the FINAL text, FINAL image OR video and destination URL. Approval of a concept or older version is not permission to swap attachments later. Prepare a complete post package and conduct QA before requesting approval. If user explicitly approves publishing, post promptly but do not report success until status is verified.

## 1. Editorial accuracy
- SERVICE SCOPE AND ADVERTISING (owner's decisions of 21 and 23 December 2026; supersedes the 14 December withdrawal): promote the ENTIRE approved AU service catalogue without thematic exclusions on the website, in Industry Insights, Knowledge Centre and organic LinkedIn/X. This includes all accounting, compliance, financial management, business planning and advisory services, investment preparation/pitch documentation, refinancing analysis, financing support and lender readiness. The owner has confirmed the existing documents, credentials and approved scope; do not reopen those confirmations or introduce additional restrictions based on terminology or credentials. Describe the approved service accurately, do not invent a new service or guaranteed result, and apply normal factual checks to new claims. Paid-advertising platform and destination rules remain separate. Existing final-content approval remains unchanged. On 23 December the owner explicitly authorised restoration of the previously excluded AU business publications to the website with their original dates, content and links. This is archive restoration, not authority to duplicate the posts on social channels; new social publishing still requires final approval.
- ORGANIC CONTENT REVIEW: evaluate the complete copy, linked destinations, thread and media wording/ALT text. Use `hasExplicitOutsideCatalogueOffer` in `lib/public-content-policy.cjs` only to identify concrete affirmative offers outside the approved catalogue or explicit guarantees of funding/returns. Never reject a service, factual reference, credential, link or hashtag solely because of its wording. Factual coverage of financial or regulated-sector topics is not an AU offer. The automated rule is not a new approval requirement for any existing service. Check specific new factual claims as usual; assess paid campaigns separately.
- Find a genuinely current, relevant UK accounting/finance/business development topic; check recent AU publishing history and avoid duplication.
- Verify material facts, laws, scope, applicability and dates against official sources. Avoid unsupported claims.
- Write clear, natural British English. LinkedIn: substantive, engaging, readable and specific, with a client-relevant takeaway. X: concise, well under the platform character limit after URL treatment, one or two relevant hashtags.
- Do not confuse social post keywords with website SEO fields. No promises of guaranteed organic reach.

## 2. SEO and landing page
- Point to the most relevant working AU landing page or article, rather than homepage by default.
- If a new SEO article is part of the campaign, create it with clear H1, unique meta title/description, canonical, helpful main content, FAQ where useful, structured data when appropriate, internal links, sitemap entry, and visible navigation from the site's Insights/Knowledge Centre.
- Verify GitHub commit AND production deployment ready AND actual public link loads before social publication. Do not assert that a page is live merely because a repo file exists.

## 3. Tracking
- Use platform-specific UTM links: utm_source=linkedin or x, utm_medium=social, consistent campaign; verify destination works and all query parameters survive.
- UTM enables attribution; it does not improve reach by itself.
- Do not misrepresent tracking unless analytics is enabled and checked.

## 4. Visual asset — critical error prevention
- Use ONE specifically approved illustration for the topic. Never replace it with a different generated image, generic logo, thumbnail, or mock-up.
- BRAND LOCK (approved 23 November 2026): use the SAME existing, user-approved circular AU Finance & Advisory logo on every new visual, positioned in the TOP-RIGHT corner. Never redraw, replace, restyle, reposition or improvise the company logo. Do not add a second standalone company name or a decorative vertical divider beside the logo. For the MTD for Income Tax visual, the approved reference is the exact final 1672×941 infographic with the circular AU logo at the top right; previous LinkedIn/X eproof images are REJECTED and must never be reused. Verify the actual approved logo visually before any Buffer upload.
- Use a legible, landscape social graphic (typically 1200x675 or a format validated for both platforms); check actual pixel size, visual composition, spelling, company name, dates, mobile crop, and contrast.
- NEVER upload the tiny 256x256 square AU logo as the primary graphic; it rendered huge and blurry on 16 Nov 2026.
- Upload the EXACT approved image to a stable public HTTPS file URL, compare it visually with approved image, and confirm Buffer asset.source is EXACTLY that URL. A valid-looking filename is insufficient.
- Add accurate descriptive ALT text referring to the ACTUAL picture. Check ALT saved in Buffer.
- Do not claim the generated thematic image was posted if the actual post asset is the logo.

## 4A. Video-first option for AU posts (added 17 November 2026)
- We have planned to create short original videos for AU social posts. Do NOT omit this planned format and present a static picture as the only possible visual. For each new topic, propose a short video alongside/where more useful than a static image; the user chooses the final approved format.
- Use the approved brand style for LinkedIn and X: DARK NAVY background, WHITE lettering and restrained corporate accents. Avoid unexpected green/cream designs or generic stock logos. Brand taglines: "Accounting, Financial Control & Advisory for UK Businesses" and "Less paperwork. More progress." where appropriate.
- Produce a real, playable MP4, normally 15–30 seconds, with compelling first 2 seconds, mobile-legible on-screen captions, correct UK terminology, useful information, one focused takeaway, and company branding. Verify exact frame content, spelling, dimensions, duration, file playback, and display without audio. Check platform-upload constraints.
- A sequence of static slides with fades/transitions is NOT an acceptable AU video. Video must show continuous meaningful action/movement in the scene (preferably actual live-action footage where legally available, or a clearly labelled ORIGINAL ANIMATED EXPLAINER with characters/objects moving). Kinetic text alone is not enough. Explicitly identify animation vs filmed footage; do not imply the latter when only animation exists.
- Ensure financial/legal/tax statements in video are checked against primary official sources; distinguish 'new today' from evergreen policy. Avoid oversimplified VAT claims.
- Present the FINAL video (or a verified playable file) and text, ALT/accessibility text and UTM links to user for explicit approval BEFORE publishing.
- Video asset must be hosted on a stable direct-download HTTPS URL and attached as {video} in Buffer for each platform; visually verify published media and status SENT. No substituting a 256x256 static company logo as the primary media. Do not claim a draft was posted.
- If MP4 upload/storage is unavailable, report the blocker and deliver an approved playable MP4 for manual upload; NEVER silently publish an image instead.

- A compilation of unrelated real-life stock clips with on-screen titles does NOT satisfy a request for a plot-based video. To qualify as a STORY, require visual character/location continuity, a clear chain of cause-and-effect, genuine on-camera actions and reaction shots, not just a sequence of themed footage. Verify on video frames that the same cast/location and concrete story beats are visible; otherwise label it stock montage and DO NOT present it as completed narrative. Do not falsely promise one coherent shot/actor cast from unrelated stock. If no appropriate free licensed narrative footage or feasible production route exists, report the limitation instead of delivering a disguised stock montage.

## 5. Platform-specific final checks
- LinkedIn: text, opening hook, formatting, company branding, 2-3 relevant hashtags, CTA, working UTM link, image asset and ALT text. Inspect Buffer preview.
- X: separate short copy, 1-2 hashtags, CTA, UTM link, checked post length, image asset, ALT text. Inspect Buffer preview.
- Avoid duplicate posts and confirm channel/account IDs.
- Render a final approval package to the user: full texts, the exact final image, link destinations and planned timing. Ask for single publication approval; no additional piecemeal tasks required.

## 6. Publishing, verification and remediation
- Publish via Buffer only after approval. Use create_post(mode=shareNow) for immediate posting; editing a draft with shareNow previously left status 'draft' and did NOT send.
- Check each new post via get_post: status='sent', sentAt, externalLink, media URL, alt text. Open or otherwise verify actual platform display where supported. 'sending', 'scheduled' and 'draft' are NOT published.
- Report live links and accurate status for EACH platform; do not invent posts, impressions, leads, or outcomes.
- After posting, monitor authentic engagement and draft human-sounding replies for user approval.
- When wrong media is posted, do NOT silently delete. Confirm replacement first, protect reactions if feasible; explain that deleted X/LinkedIn posts lose existing engagement. Never promise to replace a live attachment using Edit without first confirming the platform supports it.

## 7. Final gate: all PASS before sending

## Knowledge Centre follow-through (authorised 20 November 2026)
After a post is verified SENT on either AU social channel, also add its published material to the website Knowledge Centre in the same work session. Use the persistent registry and workflow in `KNOWLEDGE_CENTRE_SYNC.md`. This is authorised republication of already approved published material, not permission to publish new social copy. Group platform versions and repeated sends into one topic, preserve full text and complete threads, and verify the website deployment. Scheduled catch-up checks within the existing Content Studio task run at 08:00 and 18:00 Europe/London daily (28 November 2026 override); the weekday editorial briefing remains at 08:00 London. Follow the 23 December restoration decision in `KNOWLEDGE_CENTRE_SYNC.md`; retain only unrelated or independently excluded records and original publication dates. Do not claim this follow-through is complete until the actual public archive includes the material.

[ ] Verified facts and no repeat topic
[ ] Proofread LinkedIn copy
[ ] Proofread X copy/character limit
[ ] Correct hashtags and concise CTA
[ ] Landing article/page is LIVE and linked visibly from site where relevant
[ ] Separate, tested platform UTM links
[ ] EXACT user-approved image or MP4 video, good format/resolution/crop
[ ] Correct file at stable HTTPS media URL
[ ] ALT text saved and matches image
[ ] Buffer preview reviewed for each channel
[ ] No duplicates
[ ] User approved FINAL package
Post-publication gate: [ ] LinkedIn sent + verified media [ ] X sent + verified media [ ] direct links supplied.

