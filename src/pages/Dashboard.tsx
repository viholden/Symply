import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, FileText, Trash2, LogIn, LogOut } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../AuthContext';
import { firestoreService, testFirebaseConnection } from '../firestore';
import { localStorageService } from '../localStorage';
import { SymptomEntry } from '../types';
import { auth } from '../firebase';

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, signInWithGoogle, logout } = useAuth();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [entries, setEntries] = useState<SymptomEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [firebaseStatus, setFirebaseStatus] = useState<'unknown' | 'connected' | 'error'>('unknown');
  const [formData, setFormData] = useState({
    description: '',
    severity: 5,
    trigger: 'unknown'
  });

  const severityEmojis = ['😌', '🙂', '😐', '😕', '😟', '😧', '😰', '😨', '😱', '🤢'];
  const severityColors = [
    'bg-green-200', 'bg-green-300', 'bg-yellow-200', 'bg-yellow-300', 'bg-yellow-400',
    'bg-orange-300', 'bg-orange-400', 'bg-red-300', 'bg-red-400', 'bg-red-500'
  ];

  const triggers = [
    'Food', 'Sleep', 'Stress', 'Exercise', 'Weather', 'Medication', 'Unknown'
  ];

  // Load entries when user changes or on mount
  useEffect(() => {
    console.log('Dashboard: useEffect triggered, user:', user?.uid);
    
    if (user?.uid) {
      // Wait longer for auth to be fully established
      setTimeout(async () => {
        console.log('Dashboard: Testing Firebase connection after delay...');
        console.log('Dashboard: Auth current user:', auth.currentUser?.uid);
        
        // Double-check that auth is really ready
        if (!auth.currentUser) {
          console.log('Dashboard: Auth not ready yet, waiting more...');
          setTimeout(async () => {
            const connectionWorking = await testFirebaseConnection(user.uid);
            
            if (connectionWorking) {
              console.log('Dashboard: Using Firestore');
              setFirebaseStatus('connected');
            } else {
              console.log('Dashboard: Using local storage fallback');
              setFirebaseStatus('error');
            }
            
            await loadEntries();
          }, 2000); // Additional 2 second delay
        } else {
          const connectionWorking = await testFirebaseConnection(user.uid);
          
          if (connectionWorking) {
            console.log('Dashboard: Using Firestore');
            setFirebaseStatus('connected');
          } else {
            console.log('Dashboard: Using local storage fallback');
            setFirebaseStatus('error');
          }
          
          await loadEntries();
        }
      }, 2000); // Initial 2 second delay
    } else {
      console.log('Dashboard: No user, using local storage');
      setFirebaseStatus('error');
      loadEntries();
    }
  }, [user]);

  const loadEntries = async () => {
    try {
      setLoading(true);
  if (user) {
        console.log('User signed in, testing Firebase connection...');
        const connectionOk = await testFirebaseConnection(user.uid);
        
        if (connectionOk) {
          console.log('Loading entries from Firestore...');
          setFirebaseStatus('connected');
          const firestoreEntries = await firestoreService.getLogs(user.uid);
          setEntries(firestoreEntries);
          console.log('Loaded', firestoreEntries.length, 'entries from Firestore');
        } else {
          console.log('Firebase connection failed, loading from localStorage...');
          setFirebaseStatus('error');
          const localEntries = localStorageService.getEntries();
          setEntries(localEntries);
        }
      } else {
        console.log('User not signed in, loading from localStorage...');
        const localEntries = localStorageService.getEntries();
        setEntries(localEntries);
      }
    } catch (error) {
      console.error('Error loading entries:', error);
      // Fallback to localStorage
      const localEntries = localStorageService.getEntries();
      setEntries(localEntries);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      console.log('Form submitted:', formData, 'User:', user);
      
      const newEntry: SymptomEntry = {
        id: Date.now().toString(),
        whatHappened: formData.description,
        severity: formData.severity,
        trigger: formData.trigger,
        timestamp: new Date(),
        // For backward compatibility with local storage
        date: selectedDate,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        description: formData.description
      };

      if (user) {
        console.log('Saving to Firestore for user:', user.uid);
        try {
          // Quick permission probe before heavy operations
            const perm = await firestoreService.verifyUserPermissions(user.uid);
            if (!perm.ok) {
              console.warn('Permission probe failed:', perm);
              throw { code: perm.code || 'permission-denied', message: perm.message || 'Permission check failed' };
            }
          // First ensure user document exists
          console.log('Creating/updating user document...');
          await firestoreService.createOrUpdateUser({
            uid: user.uid,
            name: user.name || user.email,
            email: user.email,
            photoURL: user.photoURL
          });
          console.log('User document created/updated successfully');
          
          // Then save the log
          console.log('Saving log entry...');
          const id = await firestoreService.addLog(user.uid, newEntry);
          newEntry.id = id;
          console.log('✅ Entry saved to Firestore with ID:', id);
          
        } catch (firestoreError: any) {
          console.error('Firestore error details:', firestoreError);
          console.error('Error code:', firestoreError.code);
          console.error('Error message:', firestoreError.message);
          
          // Provide specific error feedback
          let errorMsg = 'Firestore error: ';
          if (firestoreError.code === 'permission-denied') {
            errorMsg += 'Permission denied. Firestore likely not fully set up locally.';
            errorMsg += '\n\nFix steps:';
            errorMsg += '\n1. Ensure you ran: npm install firebase (already done)';
            errorMsg += '\n2. In Firebase console: Enable Firestore (in Native / production mode).';
            errorMsg += '\n3. Deploy rules locally (optional dev):';
            errorMsg += '\n   firebase init firestore   (choose existing project symply-ea2dc)';
            errorMsg += '\n   firebase deploy --only firestore:rules';
            errorMsg += '\n4. Confirm projectId matches: symply-ea2dc';
            errorMsg += '\n5. Make sure you are logged in: firebase login';
            errorMsg += '\n6. Reload the app and try again.';
            errorMsg += '\n\n(Temporary dev override in rules may allow all authenticated users.)';
          } else if (firestoreError.code === 'unavailable') {
            errorMsg += 'Firestore unavailable. Please check if the database is created.';
          } else if (firestoreError.code === 'unauthenticated') {
            errorMsg += 'User not authenticated properly.';
          } else {
            errorMsg += firestoreError.message || 'Unknown error';
          }
          
          // Fallback to localStorage if Firestore fails
          localStorageService.addEntry(newEntry);
          console.warn(`⚠️ ${errorMsg} | Saved locally as backup.`);
        }
      } else {
        console.log('Saving to localStorage');
        // Save to localStorage
        localStorageService.addEntry(newEntry);
      }

      setEntries([newEntry, ...entries]);
      setFormData({ description: '', severity: 5, trigger: 'unknown' });
      console.log('Entry added to state successfully');
    } catch (error) {
      console.error('Error saving entry:', error);
      const errorMessage = error instanceof Error ? error.message : 'Please try again.';
  console.error('Error saving entry (suppressed popup):', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const deleteEntry = async (id: string) => {
    if (!confirm('Are you sure you want to delete this entry?')) {
      return;
    }
    
    try {
      if (user) {
        console.log('Deleting entry from Firestore:', id);
        await firestoreService.deleteLog(user.uid, id);
        console.log('Entry deleted from Firestore successfully');
      } else {
        console.log('Deleting entry from localStorage:', id);
        localStorageService.deleteEntry(id);
      }
      
      // Remove from local state
      setEntries(entries.filter(entry => entry.id !== id));
      
    } catch (error: any) {
      console.error('Error deleting entry:', error);
      
      // If signed in but Firestore delete fails, also remove from localStorage backup
      if (user) {
  localStorageService.deleteEntry(id);
  setEntries(entries.filter(entry => entry.id !== id));
  console.warn('⚠️ Deleted locally. Cloud sync may have failed.');
      } else {
  console.error('Error deleting entry.');
      }
    }
  };

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
      // After successful login, optionally migrate local data to Firestore
      const localEntries = localStorageService.getEntries();
      if (localEntries.length > 0) {
        const shouldMigrate = window.confirm(
          `You have ${localEntries.length} entries stored locally. Would you like to sync them to your account?`
        );
        if (shouldMigrate) {
          // Migration logic could be added here
          console.log('Migrating local data to Firestore...');
        }
      }
    } catch (error) {
      console.error('Error signing in:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-calming-mint p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center mb-8"
        >
          <h1 className="text-3xl font-bold text-primary-800">Dashboard</h1>
          <div className="flex items-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-3">
                {user.photoURL && (
                  <img
                    src={user.photoURL}
                    alt="Profile"
                    className="w-8 h-8 rounded-full"
                  />
                )}
                <div className="flex flex-col">
                  <span className="text-primary-700 font-medium">{user.name}</span>
                  <div className="flex items-center space-x-1">
                    <div className={`w-2 h-2 rounded-full ${
                      firebaseStatus === 'connected' ? 'bg-green-500' :
                      firebaseStatus === 'error' ? 'bg-red-500' : 'bg-yellow-500'
                    }`}></div>
                    <span className="text-xs text-primary-600">
                      {firebaseStatus === 'connected' ? 'Cloud sync active' :
                       firebaseStatus === 'error' ? 'Local storage only' : 'Checking...'}
                    </span>
                  </div>
                </div>
                <button
                  onClick={logout}
                  className="btn-secondary flex items-center space-x-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                onClick={handleSignIn}
                className="btn-primary flex items-center space-x-2"
              >
                <LogIn className="w-4 h-4" />
                <span>Sign in with Google</span>
              </button>
            )}
            <button
              onClick={() => navigate('/')}
              className="btn-secondary"
            >
              ← Back to Home
            </button>
          </div>
        </motion.div>

        {/* Date Picker and Generate Report */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6 rounded-2xl mb-8"
        >
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="flex items-center space-x-3">
              <Calendar className="w-5 h-5 text-primary-600" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-4 py-2 rounded-lg border border-primary-200 focus:outline-none focus:ring-2 focus:ring-primary-400"
              />
            </div>
            <button
              onClick={() => navigate('/report')}
              className="btn-primary flex items-center space-x-2"
            >
              <FileText className="w-4 h-4" />
              <span>Generate Report</span>
            </button>
          </div>
        </motion.div>

        {/* Log Form */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-8 rounded-2xl mb-8"
        >
          <h2 className="text-2xl font-semibold text-primary-800 mb-6">Log Your Symptoms</h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Description */}
            <div>
              <label className="block text-primary-700 font-medium mb-2">
                What happened?
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border border-primary-200 focus:outline-none focus:ring-2 focus:ring-primary-400 resize-none h-24"
                placeholder="Describe your symptoms..."
                required
              />
            </div>

            {/* Severity Slider */}
            <div>
              <label className="block text-primary-700 font-medium mb-2">
                Severity: {formData.severity}/10
              </label>
              <div className="flex items-center space-x-4">
                <span className="text-2xl">{severityEmojis[formData.severity - 1]}</span>
                <input
                  type="range"
                  min="1"
                  max="10"
                  value={formData.severity}
                  onChange={(e) => setFormData({ ...formData, severity: parseInt(e.target.value) })}
                  className="flex-1 h-3 rounded-lg appearance-none bg-gradient-to-r from-green-300 via-yellow-300 to-red-400 focus:outline-none"
                />
                <div className={`w-8 h-8 rounded-full ${severityColors[formData.severity - 1]} flex items-center justify-center text-white font-bold`}>
                  {formData.severity}
                </div>
              </div>
            </div>

            {/* Trigger Dropdown */}
            <div>
              <label className="block text-primary-700 font-medium mb-2">
                Trigger
              </label>
              <select
                value={formData.trigger}
                onChange={(e) => setFormData({ ...formData, trigger: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border border-primary-200 focus:outline-none focus:ring-2 focus:ring-primary-400"
              >
                {triggers.map(trigger => (
                  <option key={trigger} value={trigger.toLowerCase()}>
                    {trigger}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn-primary w-full disabled:opacity-50" disabled={loading}>
              {loading ? 'Saving...' : 'Log Symptom'}
            </button>
          </form>
        </motion.div>

        {/* Entries Grid */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-2xl font-semibold text-primary-800 mb-6">Recent Entries</h2>
          {entries.length === 0 ? (
            <div className="glass-card p-8 rounded-2xl text-center">
              <p className="text-primary-600">No entries yet. Start logging your symptoms!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {entries.map((entry, index) => (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.1 }}
                  className="glass-card p-4 rounded-xl hover:shadow-lg transition-shadow"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center space-x-2">
                      <span className="text-2xl">{severityEmojis[entry.severity - 1]}</span>
                      <div className={`w-3 h-3 rounded-full ${severityColors[entry.severity - 1]}`}></div>
                    </div>
                    <div className="flex space-x-1">
                      <button
                        onClick={() => deleteEntry(entry.id)}
                        className="p-1 text-red-500 hover:bg-red-100 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <p className="text-primary-800 font-medium text-sm mb-2 line-clamp-2">
                    {entry.whatHappened || entry.description}
                  </p>
                  <div className="text-xs text-primary-600 space-y-1">
                    <p>{entry.date || entry.timestamp.toLocaleDateString()} at {entry.time || entry.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    <p>Trigger: {entry.trigger}</p>
                    <p>Severity: {entry.severity}/10</p>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;
