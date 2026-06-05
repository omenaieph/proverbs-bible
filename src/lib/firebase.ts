import { initializeApp } from "firebase/app";
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut, User } from "firebase/auth";
import { 
  getFirestore, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  deleteDoc, 
  collection, 
  getDocFromServer,
  writeBatch
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import { StudyBookmark, VerseHighlight, ReadingProgress } from "../types";

// 1. Initialize Firebase Services
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

// 2. Validate Connection to Firestore on startup (per SKILL guidelines)
async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test_connection_probe", "connection"));
    console.log("[Firebase] Connection test succeeded.");
  } catch (error) {
    if (error instanceof Error && error.message.includes("offline")) {
      console.warn("[Firebase] Client appears offline or connection was resisted.");
    }
  }
}
testConnection();

// 3. Centralized Hardened Rule Error Handler (Pillar 3 Error Diagnostics)
export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write"
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  
  console.error("[Firestore Hardened Failure Audit]:", JSON.stringify(errInfo, null, 2));
  throw new Error(JSON.stringify(errInfo));
}

// 4. Client Google Authentication Flow
export async function loginWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (error) {
    console.error("[Auth] Google Sign-In Error:", error);
    throw error;
  }
}

export async function logoutUser(): Promise<void> {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("[Auth] Logout Error:", error);
    throw error;
  }
}

// 5. Firestore Sync and CRUD Operations Wrappers
const getBookmarksPath = (uid: string) => `users/${uid}/bookmarks`;
const getHighlightsPath = (uid: string) => `users/${uid}/highlights`;
const getProgressDocPath = (uid: string) => `users/${uid}/progress/state`;

// Bookmarks Firestore Wrappers
export async function fetchUserBookmarks(uid: string): Promise<StudyBookmark[]> {
  const path = getBookmarksPath(uid);
  try {
    const snapshot = await getDocs(collection(db, path));
    return snapshot.docs.map(doc => doc.data() as StudyBookmark);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserBookmark(uid: string, bookmark: StudyBookmark): Promise<void> {
  const path = `${getBookmarksPath(uid)}/${bookmark.id}`;
  try {
    await setDoc(doc(db, path), bookmark);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserBookmark(uid: string, bookmarkId: string): Promise<void> {
  const path = `${getBookmarksPath(uid)}/${bookmarkId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Highlights Firestore Wrappers
export async function fetchUserHighlights(uid: string): Promise<VerseHighlight[]> {
  const path = getHighlightsPath(uid);
  try {
    const snapshot = await getDocs(collection(db, path));
    return snapshot.docs.map(doc => doc.data() as VerseHighlight);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserHighlight(uid: string, highlight: VerseHighlight): Promise<void> {
  const path = `${getHighlightsPath(uid)}/${highlight.id}`;
  try {
    await setDoc(doc(db, path), highlight);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserHighlight(uid: string, highlightId: string): Promise<void> {
  const path = `${getHighlightsPath(uid)}/${highlightId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Progress State Firestore Wrappers
export async function fetchUserProgress(uid: string): Promise<ReadingProgress | null> {
  const path = getProgressDocPath(uid);
  try {
    const docSnap = await getDoc(doc(db, path));
    if (docSnap.exists()) {
      return docSnap.data() as ReadingProgress;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserProgress(uid: string, progress: ReadingProgress): Promise<void> {
  const path = getProgressDocPath(uid);
  try {
    await setDoc(doc(db, path), progress);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Bulk Sync LocalStorage to Firestore (Migration helper when user signs in for the first time)
export async function syncLocalDataToCloud(
  uid: string, 
  localBookmarks: StudyBookmark[], 
  localHighlights: VerseHighlight[],
  localProgress: ReadingProgress
): Promise<void> {
  try {
    const batch = writeBatch(db);

    // Bookmarks Bulk
    localBookmarks.forEach(b => {
      const ref = doc(db, `${getBookmarksPath(uid)}/${b.id}`);
      batch.set(ref, b);
    });

    // Highlights Bulk
    localHighlights.forEach(h => {
      const ref = doc(db, `${getHighlightsPath(uid)}/${h.id}`);
      batch.set(ref, h);
    });

    // Progress doc
    const progressRef = doc(db, getProgressDocPath(uid));
    batch.set(progressRef, localProgress);

    await batch.commit();
    console.log("[Firebase] Migration batch committed successfully.");
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/batch_migration`);
  }
}
