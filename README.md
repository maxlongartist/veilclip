# Veilclip

A Chrome extension for reviewing sensitive text before sharing logs, support requests or AI prompts. Paste into the popup, add optional private terms, then review the exact text that will be copied.

![Input](preview/input.png) ![Review](preview/review.png)

## Install locally

1. Open `chrome://extensions` in Chrome and enable Developer mode.
2. Click **Load unpacked** and select the **extension** directory. For the release ZIP, extract it first and select the extracted folder containing manifest.json.
3. Open Veilclip from the Extensions menu. Choose **Try an example** before using real text.

## Use

Paste plain text in the popup. Add up to eight comma-separated private terms (200 characters total), such as project names or usernames. Terms match literal substrings without regard to case. Choose **Review redactions**. Check the whole preview. If it missed anything, start over and add the missing terms. Choose **Copy redacted text** and then paste into the destination. The original clipboard is unchanged until copying succeeds.

## Privacy and limits

- The extension has no host permissions, content scripts, background worker, analytics, storage API calls or remote dependencies. It never reads your clipboard programmatically. Copy uses the browser clipboard API on a button click.
- The popup handles the original in memory. Reviewing clears its input fields. Closing the popup discards the view. This is not secure erasure. System clipboard history, third-party keyboards, accessibility services and other software are outside its control.
- Only text placed in the popup is checked. It cannot intercept accidental pastes elsewhere or undo a disclosure.
- Patterns cover common credential formats, PEM private keys, credential assignments, emails, US-style phone numbers, IPv4, some home paths, hex keys and Ethereum-style addresses. Unusual credentials, names, seed phrases, non-English addresses and encoded data may pass through. Do not use real keys to test this tool.
- Repeated exact matches share a numbered label within one review. Overlapping detections are merged. Credential assignments conservatively hide the rest of their line, including unrelated data. Long hashes and version numbers can trigger false positives. Input is limited to 100,000 UTF-16 code units and 2,000 merged matches.

## Development

Use Node.js 22. Install development tools with `npm ci`. Run `npm test` for the offline suite. Run `npm run build` after changes to the Tailwind styles and `node icons.js` to regenerate icons.

For the extension smoke test, use `npx playwright install chromium` followed by `npm run browser`. The test uses a temporary browser profile, synthetic inputs and a stub clipboard to avoid modifying the desktop clipboard. It checks the popup page under the extension origin, without clicking the Chrome toolbar or sending any real user data. Set CAPTURE to an existing directory to regenerate screenshots.
