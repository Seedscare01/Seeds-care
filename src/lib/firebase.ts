import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import { logger, withTimeout } from './security';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
export const storage = getStorage(app);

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
  authenticated: boolean;
  emailVerified: boolean;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const safePath = path
    ? path.replace(/[a-zA-Z0-9_-]{20,}/g, '[id]')
    : null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path: safePath,
    authenticated: Boolean(auth.currentUser),
    emailVerified: Boolean(auth.currentUser?.emailVerified),
  };
  logger.error('firestore_operation_failed', {
    operationType: errInfo.operationType,
    path: errInfo.path,
    authenticated: errInfo.authenticated,
    emailVerified: errInfo.emailVerified,
    message: errInfo.error,
  });
  throw new Error(errInfo.error);
}

async function testConnection() {
  try {
    await withTimeout(getDocFromServer(doc(db, 'test', 'connection')), 8000, 'Firestore health check');
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      logger.warn('firestore_offline_detected');
    }
  }
}

void testConnection();
