# KS NearbyPrint

A mobile-first document scanning and printing web app.

## Starter features
- Choose a PDF or image from a phone or computer.
- Capture a document using the device camera (HTTPS or localhost required).
- Preview image documents.
- Open documents for printing using the browser/device print dialog.

## Important limitation
This starter does not yet include cross-device QR pairing or remote cloud printing. Those require a secure backend and a printer agent running on the computer connected to the printer. These are planned next milestones.

## Run
Open `index.html` in a modern browser. Camera access requires HTTPS or localhost.

## Roadmap
1. Mobile scanner and print-ready document preview.
2. Secure QR-based phone-to-computer pairing.
3. Backend upload queue and print job history.
4. Desktop printer agent with explicit approval before each print job.
