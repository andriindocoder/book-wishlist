import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  initializeAuth,
  onAuthStateChanged,
  signInWithCredential,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  orderBy,
  query,
  setDoc,
} from "firebase/firestore";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import type { Book, OnlineStore } from "./types";

WebBrowser.maybeCompleteAuthSession();

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { getReactNativePersistence } = require("firebase/auth");

const firebaseConfig = {
  apiKey: "AIzaSyA8W4reA2yVaH5C3C2hEbgHe-vLOG9PWqA",
  authDomain: "telebookmark.firebaseapp.com",
  projectId: "telebookmark",
  storageBucket: "telebookmark.firebasestorage.app",
  messagingSenderId: "283303506043",
  appId: "1:283303506043:web:841d1794b32ff66abf72de",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

let authInstance: Auth;
try {
  authInstance = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
} catch {
  authInstance = getAuth(app);
}

export const auth = authInstance;
export const db = getFirestore(app);
export { onAuthStateChanged, type User };

export async function loginWithGoogle(): Promise<User> {
  const redirectUri = Linking.createURL("auth");
  const authUrl = `https://book-wishlist.appcentrum.com/auth-bridge.html?redirect_uri=${encodeURIComponent(redirectUri)}`;

  const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
  if (result.type !== "success" || !result.url) {
    throw new Error("Google sign-in was canceled.");
  }

  const parsed = Linking.parse(result.url);
  const idToken =
    typeof parsed.queryParams?.id_token === "string"
      ? parsed.queryParams.id_token
      : null;

  if (!idToken) {
    throw new Error("Missing Google ID token.");
  }

  const credential = GoogleAuthProvider.credential(idToken);
  const userCred = await signInWithCredential(auth, credential);
  return userCred.user;
}

export async function signOutUser(): Promise<void> {
  await firebaseSignOut(auth);
}

export function toFirestorePayload(book: Book) {
  return {
    title: book.title,
    author: book.author ?? "",
    description: book.description ?? "",
    coverUrl: book.coverUrl ?? "",
    isbn: book.isbn ?? "",
    openLibraryKey: book.openLibraryKey ?? "",
    language: book.language ?? "",
    status: book.status,
    note: book.note ?? "",
    rating: book.rating ?? null,
    review: book.review ?? "",
    boughtDate: book.boughtDate ?? "",
    startReadDate: book.startReadDate ?? "",
    readDate: book.readDate ?? "",
    priceIdr: book.priceIdr ?? null,
    store: book.store ?? "",
    priceDate: book.priceDate ?? "",
    createdAt: book.createdAt,
    updatedAt: book.updatedAt,
  };
}

export async function fetchFirestoreBooks(uid: string): Promise<Book[]> {
  const colRef = collection(db, "users", uid, "books");
  const q = query(colRef, orderBy("updatedAt", "desc"));
  const snap = await getDocs(q);
  const items: Book[] = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data();
    if (typeof d.title === "string" && d.title.trim()) {
      items.push({
        id: docSnap.id,
        title: d.title,
        author: typeof d.author === "string" ? d.author : "",
        description: typeof d.description === "string" ? d.description : "",
        coverUrl: typeof d.coverUrl === "string" ? d.coverUrl : "",
        isbn: typeof d.isbn === "string" ? d.isbn : "",
        openLibraryKey: typeof d.openLibraryKey === "string" ? d.openLibraryKey : "",
        language: d.language === "id" || d.language === "en" ? d.language : "",
        status:
          d.status === "want_to_buy" || d.status === "want_to_read" || d.status === "done"
            ? d.status
            : "want_to_buy",
        note: typeof d.note === "string" ? d.note : "",
        rating: typeof d.rating === "number" ? d.rating : null,
        review: typeof d.review === "string" ? d.review : "",
        boughtDate: typeof d.boughtDate === "string" ? d.boughtDate : "",
        startReadDate: typeof d.startReadDate === "string" ? d.startReadDate : "",
        readDate: typeof d.readDate === "string" ? d.readDate : "",
        priceIdr: typeof d.priceIdr === "number" ? d.priceIdr : null,
        store: typeof d.store === "string" ? d.store : "",
        priceDate: typeof d.priceDate === "string" ? d.priceDate : "",
        createdAt: typeof d.createdAt === "string" ? d.createdAt : new Date().toISOString(),
        updatedAt: typeof d.updatedAt === "string" ? d.updatedAt : new Date().toISOString(),
      });
    }
  });
  return items;
}

export async function upsertFirestoreBook(uid: string, book: Book): Promise<void> {
  const docRef = doc(db, "users", uid, "books", book.id);
  await setDoc(docRef, toFirestorePayload(book), { merge: true });
}

export async function deleteFirestoreBook(uid: string, bookId: string): Promise<void> {
  const docRef = doc(db, "users", uid, "books", bookId);
  await deleteDoc(docRef);
}

export async function fetchFirestoreStores(): Promise<OnlineStore[]> {
  const colRef = collection(db, "stores");
  const q = query(colRef, orderBy("order", "asc"));
  const snap = await getDocs(q);
  const items: OnlineStore[] = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data();
    if (typeof d.name === "string" && typeof d.searchUrlTemplate === "string") {
      items.push({
        id: docSnap.id,
        name: d.name,
        searchUrlTemplate: d.searchUrlTemplate,
        order: typeof d.order === "number" ? d.order : 0,
        updatedAt: typeof d.updatedAt === "string" ? d.updatedAt : "",
      });
    }
  });
  return items;
}
