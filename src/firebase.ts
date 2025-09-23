import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';  
import { getFirestore } from 'firebase/firestore';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB4lJ83W0uKcFL8hajv4T75HIk6WvV2jzU",
  authDomain: "symply-ea2dc.firebaseapp.com",
  projectId: "symply-ea2dc",
  storageBucket: "symply-ea2dc.firebasestorage.app",
  messagingSenderId: "941687012556",
  appId: "1:941687012556:web:e08fc26d9ad37468b29669",
  measurementId: "G-360FMYW2HM"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Authentication and get a reference to the service
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

// Add debugging and connection info
console.log('🔥 Firebase initialized successfully');
console.log('📱 App:', app.name);
console.log('🔐 Auth initialized:', !!auth);
console.log('🗄️  Firestore initialized:', !!db);
console.log('🗄️  Firestore app project:', db.app.options.projectId);
console.log('🌍 Expected region: nam5 (North America)');
console.log('🌍 Project ID:', firebaseConfig.projectId);
console.log('🌍 Auth Domain:', firebaseConfig.authDomain);

// Test basic Firebase app connection
console.log('🔥 Firebase app options:', app.options);

export default app;
