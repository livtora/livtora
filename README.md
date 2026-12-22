# Livtora • browser preview 0.13.0

A free, installable document organizer for testing on desktop and mobile. Use sample records during this preview. The app has no document server, email verification, family inbox or backup. This edition is separate from the iPhone Xcode app and does not import its records.

## Install

Open the published HTTPS site in a regular browser. Install before adding files. In Safari on iPhone, choose Share → Add to Home Screen. In Chrome on Android, use the menu and choose Install app or Add to Home screen. On desktop choose the install icon in Chrome or Edge if offered. Otherwise use the browser. After the first successful load, reopen and test offline.

Create a unique local passphrase of at least 12 characters. There is no passphrase reset. Prefer a long passphrase. Each installation or browser profile can have its own records. Clearing browser data, storage eviction, device loss and uninstalling can permanently erase them. Keep independent originals. Avoid shared browser profiles and private browsing.

## Features and limits

- Documents supports JPEG, PNG, WebP and PDF files up to 15 MB each. Read English print locally with Tesseract.js 6.0.1 and PDF.js 5.4.624. Review each field. For PDFs the first two pages are checked and the original stays intact. Use one document per file. For bank details scan the first page in Bank & assets.
- Installed apps on supported Android browsers can receive up to 10 files (30 MB total) through Share. Unlock and choose Scan and review. If unavailable, save to Files and choose Add document → Import from Files. On iOS use this Files route. No shared file is saved until review. Keep the app open during scanning. See ThirdParty.txt for licenses.
- Use Documents → View → Share. If file sharing is unavailable, download from Documents and attach the copy manually. Check the destination. External copies cannot be recalled.
- Today → Bank & assets. Full bank account numbers are displayed and stored locally. Share details includes the full number by default. Uncheck Account number to omit it. Review the message and recipient. Older records with only four digits need one edit to add the full number. IBAN retention is a separate choice.
- Reminders → Add to calendar creates a calendar file containing dates and a generic title. Complete the import in your calendar and check its alert settings. Calendar services may sync copies. Check for duplicates and edit or remove imported events separately. This web app cannot independently wake up for offline reminders when closed.
- Profile → Google Authenticator is optional. Add a time-based entry with the setup key. Save the recovery key separately before enabling. The extra code is an app-level check, not an independent encryption key. The recovery key removes the extra check only. It cannot reset the passphrase.
- Lock manually before leaving. Returning after more than a minute in the background reloads the app. Save edits first.

## Privacy and release status

Records and originals are stored in IndexedDB using Web Crypto AES-GCM with a passphrase-derived key. The application does not transmit this data to a backend. The hosting provider receives ordinary requests for app files. The browser, extensions, host and future app versions must be trusted. Host on a dedicated origin, with no unrelated apps or scripts. A compromised host could change the code. This preview has not received a security review or full device testing. Do not rely on it for confidential records or critical reminders.
