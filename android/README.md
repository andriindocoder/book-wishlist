# PustakaHQ Android

Native Kotlin + Jetpack Compose (Material 3) Android app for **PustakaHQ**, matching the web PWA features and `#E63946 / #F1FAEE / #A8DADC / #457B9D / #1D3557` color palette.

## Features
- **My Books**: Search by title/author, filter by `All`, `Want to Buy`, `Bought · To Read`, `Read`, one-click status cycling on book cards, `ID` / `EN` edition badges, and `★` rating display.
- **Add Book**: Search Open Library by title or ISBN (with `User-Agent` identification) or type every field manually, set edition language (`ID` / `EN`), status, and optional IDR price/store.
- **Book Detail**: **Check on Gramedia** and **Not there? Check Tokopedia** external links, auto-filled **Bought date** and **Read date**, 5-star rating & review for `Read` books, IDR price/store, and notes.
- **Offline-first & Portable**: Saves locally in `books.json` (no sign-in required) and supports **Export JSON** / **Import JSON** compatible with the PustakaHQ web app.
- **Bilingual & Dark Mode**: Switch between English (`en`) and Bahasa Indonesia (`id`), plus Light and Dark mode.

## How to Build & Run
1. Open the `android/` folder in **Android Studio** (Ladybug or newer).
2. Let Gradle sync (JDK 17+ / Android SDK 35).
3. Click **Run** on an Android emulator or physical device (minSdk 26 / Android 8.0+).

*(Optional)* To add Firebase Google Sign-In & Firestore sync later, download `google-services.json` for `com.appcentrum.pustakahq` from your Firebase Console (`telebookmark` project) into `android/app/google-services.json` and enable the Google Services Gradle plugin.
