# Triwiilow — Google Sheets & Google Forms Setup Guide

1. **Google Cloud Service Account**:
   - Service account configured: `triwiilow@triwiilow.iam.gserviceaccount.com`.
   - Enable **Google Sheets API** in Google Cloud Console (`Triwiilow` project).
   - Create a JSON key for `triwiilow@triwiilow.iam.gserviceaccount.com` and set `GOOGLE_PRIVATE_KEY` in `.env.local` / Vercel environment variables.
2. **Private Spreadsheet Sharing**:
   - Open your Google Form's linked response Google Sheet.
   - Click **Share** and add `triwiilow@triwiilow.iam.gserviceaccount.com` as **Viewer** (keep the sheet private; do not publish it publicly).
3. **Sync & CSV Fallback**:
   - In `/admin/recruitment/imports`, enter the Spreadsheet ID and Worksheet Name (default `Form Responses 1`), click **Test Connection**, **Preview Sheet**, and **Confirm Import**.
   - Bulk UTF-8 CSV upload works at all times even without `GOOGLE_PRIVATE_KEY`.
