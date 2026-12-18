import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { CompetencyId, TrialQuestion } from '../types/app';

const app = initializeApp(firebaseConfig);

function createFirestoreClient() {
  if (typeof window !== 'undefined') {
    try {
      return initializeFirestore(
        app,
        {
          experimentalForceLongPolling: true,
          ignoreUndefinedProperties: true,
        },
        firebaseConfig.firestoreDatabaseId
      );
    } catch {
      return getFirestore(app, firebaseConfig.firestoreDatabaseId);
    }
  }
  return getFirestore(app, firebaseConfig.firestoreDatabaseId);
}

export const db = createFirestoreClient();
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  // Verify Firestore reachability gently via public trialQuestions collection
  try {
    await getDocs(
      query(collection(db, 'trialQuestions'), where('isPublic', '==', true), limit(1))
    );
    return true;
  } catch {
    return false;
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function getQuestionBankCount(): Promise<number> {
  const path = 'trialQuestions';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true));
    const snap = await getCountFromServer(q);
    return snap.data().count;
  } catch {
    return 0;
  }
}

export async function fetchRandomTrialQuestions(
  competency: CompetencyId,
  neededCount: number,
  maxDifficulty: 1 | 2 | 3 = 3
): Promise<TrialQuestion[]> {
  const path = 'trialQuestions';
  try {
    // Query with single equality constraint to avoid missing composite-index errors
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(60)
    );
    const snap = await getDocs(q);
    const collected: TrialQuestion[] = [];
    const seen = new Set<string>();

    for (const d of snap.docs) {
      const data = d.data() as TrialQuestion;
      const matchesTopic = competency === 'mixed' || data.competency === competency;
      if (matchesTopic && data.difficulty <= maxDifficulty && !seen.has(data.id)) {
        seen.add(data.id);
        collected.push(data);
      }
    }

    for (let i = collected.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [collected[i], collected[j]] = [collected[j], collected[i]];
    }

    return collected.slice(0, neededCount);
  } catch {
    return [];
  }
}

export async function saveTrialQuestionsBatch(
  questions: TrialQuestion[]
): Promise<number> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google to save generated questions to the database.');
  }
  const path = 'trialQuestions';
  const capped = questions.slice(0, 10);

  try {
    const batch = writeBatch(db);
    for (const q of capped) {
      const cleanId = q.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 80);
      const docRef = doc(db, path, cleanId);
      batch.set(docRef, {
        id: cleanId,
        competency: q.competency,
        promptType: q.promptType,
        difficulty: q.difficulty,
        speaker: q.speaker,
        stage: q.stage,
        statement: q.statement.slice(0, 600),
        contextClues: q.contextClues.slice(0, 4).map((c) => c.slice(0, 240)),
        symbolicForm: q.symbolicForm.slice(0, 120),
        options: q.options.slice(0, 4).map((o) => o.slice(0, 240)),
        correctIndex: Math.max(0, Math.min(q.correctIndex, q.options.length - 1)),
        explanation: q.explanation.slice(0, 600),
        randomSeed:
          typeof q.randomSeed === 'number' && q.randomSeed >= 0 && q.randomSeed < 1
            ? q.randomSeed
            : Math.random(),
        source: q.source,
        isPublic: true,
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return capped.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface RemoteUserProgress {
  uid: string;
  completedModules: string[];
  classicBestPercent: number;
  endlessHighScore: number;
  totalAnswered: number;
}

export async function loadRemoteUserProgress(
  uid: string
): Promise<RemoteUserProgress | null> {
  const path = `userProgress/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'userProgress', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      completedModules: Array.isArray(data.completedModules)
        ? data.completedModules.slice(0, 5)
        : [],
      classicBestPercent: Number(data.classicBestPercent ?? 0),
      endlessHighScore: Number(data.endlessHighScore ?? 0),
      totalAnswered: Number(data.totalAnswered ?? 0),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveRemoteUserProgress(
  progress: RemoteUserProgress
): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== progress.uid) return;
  const path = `userProgress/${progress.uid}`;
  try {
    await setDoc(doc(db, 'userProgress', progress.uid), {
      uid: progress.uid,
      completedModules: progress.completedModules.slice(0, 5),
      classicBestPercent: Math.min(100, Math.max(0, Math.round(progress.classicBestPercent))),
      endlessHighScore: Math.min(10000, Math.max(0, Math.round(progress.endlessHighScore))),
      totalAnswered: Math.min(100000, Math.max(0, Math.round(progress.totalAnswered))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
