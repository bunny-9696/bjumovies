import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, getDocs, addDoc, setDoc, deleteDoc, updateDoc, query, orderBy, where, limit } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage, ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { MediaEntry } from '../types';

// Configuration fetched from firebase-applet-config.json
const firebaseConfig = {
  apiKey: "AIzaSyDJXAjAjd64zux-EBLvNLbe75K030pi_o8",
  authDomain: "optimum-upgrade-rwjrd.firebaseapp.com",
  projectId: "optimum-upgrade-rwjrd",
  storageBucket: "optimum-upgrade-rwjrd.firebasestorage.app",
  messagingSenderId: "757067083067",
  appId: "1:757067083067:web:7b716c23de49eaed63db1e"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore and Auth
export const db = getFirestore(app, "ai-studio-b77d411c-87c1-4c4a-aebd-29f0109dd5d1");
export const auth = getAuth(app);
export const storage = getStorage(app);

// Collections References
const MEDIA_COLLECTION = 'media_entries';
const COMMENTS_COLLECTION = 'comments';

// Diagnostic Error Framework for AI Studio
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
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
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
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
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// 1. Fetch all media entries from Firestore
export async function getMediaFromFirestore(): Promise<MediaEntry[]> {
  try {
    const colRef = collection(db, MEDIA_COLLECTION);
    const querySnapshot = await getDocs(colRef);
    const list: MediaEntry[] = [];
    querySnapshot.forEach((docSnap) => {
      list.push({ id: docSnap.id, ...docSnap.data() } as MediaEntry);
    });
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, MEDIA_COLLECTION);
    return [];
  }
}

// 2. Save/Add a single media entry to Firestore
export async function addMediaToFirestore(entry: MediaEntry): Promise<void> {
  const path = `${MEDIA_COLLECTION}/${entry.id}`;
  try {
    const docRef = doc(db, MEDIA_COLLECTION, entry.id);
    await setDoc(docRef, entry);
    console.log("Media entry synchronized with Firestore successfully:", entry.id);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// 3. Delete a media entry from Firestore
export async function deleteMediaFromFirestore(id: string): Promise<void> {
  const path = `${MEDIA_COLLECTION}/${id}`;
  try {
    const docRef = doc(db, MEDIA_COLLECTION, id);
    await deleteDoc(docRef);
    console.log("Media entry deleted from Firestore successfully:", id);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// 4. Fetch all comments for a media item
export interface CloudComment {
  id: string;
  mediaId: string;
  userName: string;
  text: string;
  timestamp: string;
  createdAt: number; // For proper order sorting
}

export async function getCommentsFromFirestore(mediaId: string): Promise<CloudComment[]> {
  try {
    const colRef = collection(db, COMMENTS_COLLECTION);
    const q = query(
      colRef, 
      where("mediaId", "==", mediaId),
      orderBy("createdAt", "desc")
    );
    const querySnapshot = await getDocs(q);
    const comments: CloudComment[] = [];
    querySnapshot.forEach((docSnap) => {
      comments.push({ id: docSnap.id, ...docSnap.data() } as CloudComment);
    });
    return comments;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, COMMENTS_COLLECTION);
    return [];
  }
}

// 5. Add a comment to Firestore
export async function addCommentToFirestore(comment: Omit<CloudComment, 'id' | 'createdAt'>): Promise<CloudComment> {
  try {
    const colRef = collection(db, COMMENTS_COLLECTION);
    const commentData = {
      ...comment,
      createdAt: Date.now()
    };
    const docRef = await addDoc(colRef, commentData);
    console.log("Comment written to Firestore successfully:", docRef.id);
    return {
      id: docRef.id,
      ...commentData
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, COMMENTS_COLLECTION);
    throw err;
  }
}

// 6. Direct Client-side Upload to Firebase Storage
export async function uploadFileToFirebaseStorage(
  file: File, 
  folder: string, 
  onProgress?: (pct: number) => void
): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      const storageRef = ref(storage, `${folder}/${Date.now()}-${file.name.replace(/\s+/g, '_')}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on('state_changed', 
        (snapshot) => {
          const progress = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
          if (onProgress) {
            onProgress(progress);
          }
        }, 
        (error) => {
          console.error("Firebase Storage Upload Error:", error);
          reject(error);
        }, 
        async () => {
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            console.log("Firebase Storage Upload success. Public URL:", downloadURL);
            resolve(downloadURL);
          } catch (urlErr) {
            reject(urlErr);
          }
        }
      );
    } catch (err) {
      reject(err);
    }
  });
}
