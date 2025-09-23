import { 
  collection, 
  doc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  getDocs, 
  setDoc,
  serverTimestamp,
  query, 
  orderBy, 
  Timestamp 
} from 'firebase/firestore';
import { auth, db } from './firebase';
import { SymptomEntry, Summary, User } from './types';

// Debug Firebase connection
console.log('Firestore service loaded, db instance:', !!db);

// Test Firebase connection
export const testFirebaseConnection = async (userId: string) => {
  try {
    console.log('🔍 Testing Firebase connection...');
    console.log('👤 User ID:', userId);
    console.log('🗄️  Database instance available:', !!db);
    console.log('🗄️  Database app:', db.app.name);
    
    // Check authentication state
    console.log('🔐 Current auth user:', auth.currentUser?.uid);
    console.log('🔐 Auth state ready:', !!auth.currentUser);
    
    if (!auth.currentUser) {
      console.error('❌ No authenticated user found');
      return false;
    }
    
    if (auth.currentUser.uid !== userId) {
      console.error('❌ User ID mismatch:', auth.currentUser.uid, 'vs', userId);
      return false;
    }
    
    // First, try to create a simple collection reference
    console.log('📁 Creating collection reference...');
    const logsRef = collection(db, `users/${userId}/logs`);
    console.log('📁 Collection path:', logsRef.path);
    console.log('📁 Collection ID:', logsRef.id);
    
    // Try a simple read operation (this tests auth, rules, and connection)
    console.log('🔍 Attempting to read from Firestore...');
    const snapshot = await getDocs(logsRef);
    console.log('✅ Firebase read test passed!');
    console.log('📊 Documents found:', snapshot.size);
    console.log('📊 Snapshot metadata:', snapshot.metadata);
    
    return true;
  } catch (error: any) {
    console.error('❌ Firebase connection test failed');
    console.error('🚨 Error code:', error.code);
    console.error('🚨 Error message:', error.message);
    console.error('🚨 Full error:', error);
    
    // Provide specific guidance based on error type
    if (error.code === 'permission-denied') {
      console.error('🔒 PERMISSION DENIED: Check Firestore security rules or wait for auth to sync');
    } else if (error.code === 'unavailable') {
      console.error('🌐 SERVICE UNAVAILABLE: Check if Firestore is enabled');
    } else if (error.code === 'unauthenticated') {
      console.error('🔐 UNAUTHENTICATED: User authentication issue - auth may not be ready');
    } else if (error.code === 'not-found') {
      console.error('📁 NOT FOUND: Database or collection does not exist');
    }
    
    return false;
  }
};

export const firestoreService = {
  // Quick permission probe - attempts a harmless merge write
  async verifyUserPermissions(userId: string): Promise<{ok: boolean; code?: string; message?: string;}> {
    try {
      const testRef = doc(db, `users/${userId}`);
      await setDoc(testRef, { _permCheck: serverTimestamp() }, { merge: true });
      return { ok: true };
    } catch (err: any) {
      return { ok: false, code: err?.code, message: err?.message };
    }
  },
  // Users
  async createOrUpdateUser(user: Omit<User, 'createdAt' | 'lastLogin'>): Promise<void> {
    try {
      console.log('Creating/updating user:', user.uid);
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, {
        name: user.name,
        email: user.email,
        createdAt: serverTimestamp(),
        lastLogin: serverTimestamp(),
        photoURL: user.photoURL || null
      }, { merge: true });
      console.log('User created/updated successfully');
    } catch (error) {
      console.error('Error creating/updating user:', error);
      throw error;
    }
  },

  // Symptom Logs (subcollection under users)
  async getLogs(userId: string): Promise<SymptomEntry[]> {
    try {
      const q = query(
        collection(db, `users/${userId}/logs`),
        orderBy('timestamp', 'desc')
      );
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: doc.data().timestamp.toDate()
      } as SymptomEntry));
    } catch (error) {
      console.error('Error getting logs:', error);
      throw error;
    }
  },

  async addLog(userId: string, log: Omit<SymptomEntry, 'id'>): Promise<string> {
    try {
      console.log('Adding log for user:', userId);
      console.log('Log data:', log);
      console.log('Database instance:', !!db);
      
      const logsCollection = collection(db, `users/${userId}/logs`);
      console.log('Collection reference created:', logsCollection.path);
      
      const logData = {
        whatHappened: log.whatHappened,
        severity: log.severity,
        trigger: log.trigger,
        timestamp: serverTimestamp()
      };
      console.log('Data to save:', logData);
      
      const docRef = await addDoc(logsCollection, logData);
      console.log('Log added successfully with ID:', docRef.id);
      return docRef.id;
    } catch (error: any) {
      console.error('Detailed error adding log:', error);
      if (error.code) console.error('Error code:', error.code);
      if (error.message) console.error('Error message:', error.message);
      // Retry a few times on permission-denied (auth token race condition)
      if (error.code === 'permission-denied' && !(log as any)._retried) {
        (log as any)._retried = true;
        console.warn('Retrying addLog after permission-denied (possible auth propagation delay)...');
        await new Promise(res => setTimeout(res, 1000));
        try {
          const logsCollection = collection(db, `users/${userId}/logs`);
          const docRef = await addDoc(logsCollection, {
            whatHappened: log.whatHappened,
            severity: log.severity,
            trigger: log.trigger,
            timestamp: serverTimestamp()
          });
          console.log('Retry succeeded with ID:', docRef.id);
          return docRef.id;
        } catch (retryErr: any) {
          console.error('Retry failed:', retryErr?.code, retryErr?.message);
        }
      }
      throw error;
    }
  },

  async updateLog(userId: string, logId: string, updatedLog: Partial<SymptomEntry>): Promise<void> {
    try {
      const docRef = doc(db, `users/${userId}/logs`, logId);
      await updateDoc(docRef, updatedLog);
    } catch (error) {
      console.error('Error updating log:', error);
      throw error;
    }
  },

  async deleteLog(userId: string, logId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, `users/${userId}/logs`, logId));
    } catch (error) {
      console.error('Error deleting log:', error);
      throw error;
    }
  },

  // Summaries (subcollection under users)
  async getSummaries(userId: string): Promise<Summary[]> {
    try {
      const q = query(
        collection(db, `users/${userId}/summaries`),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        startDate: doc.data().startDate.toDate(),
        endDate: doc.data().endDate.toDate(),
        createdAt: doc.data().createdAt.toDate()
      } as Summary));
    } catch (error) {
      console.error('Error getting summaries:', error);
      throw error;
    }
  },

  async saveSummary(userId: string, summary: Omit<Summary, 'id' | 'createdAt'>): Promise<string> {
    try {
      const docRef = await addDoc(collection(db, `users/${userId}/summaries`), {
        ...summary,
        startDate: Timestamp.fromDate(summary.startDate),
        endDate: Timestamp.fromDate(summary.endDate),
        createdAt: serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      console.error('Error saving summary:', error);
      throw error;
    }
  }
};
