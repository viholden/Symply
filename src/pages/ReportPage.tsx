import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Download, Copy, Brain, TrendingUp, Loader } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { firestoreService } from '../firestore';
import { localStorageService } from '../localStorage';
import { generateSymptomReport } from '../aiService';
import { SymptomEntry } from '../types';

const ReportPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  // Removed local entries state (not directly rendered); generation now internal
  const [aiSummary, setAiSummary] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    loadEntriesAndGenerateReport();
  }, [user]);

  const loadEntriesAndGenerateReport = async () => {
    try {
      setLoading(true);
      let loadedEntries: SymptomEntry[] = [];
      
      console.log('📊 Loading symptom entries...');
      console.log('👤 User signed in:', !!user);
      
      if (user) {
        console.log('🔥 Attempting to load from Firestore...');
        try {
          loadedEntries = await firestoreService.getLogs(user.uid);
          console.log('🔥 Loaded from Firestore successfully');
        } catch (firestoreError: any) {
          console.error('❌ Firestore load failed, falling back to localStorage');
          console.error('Error code:', firestoreError?.code);
          console.error('Error message:', firestoreError?.message);
          // Permission / rules issues should NOT block AI report generation.
          loadedEntries = localStorageService.getEntries();
          console.log(`💾 Fallback local entries loaded: ${loadedEntries.length}`);
        }
      } else {
        console.log('💾 Loading from localStorage (no signed in user)...');
        loadedEntries = localStorageService.getEntries();
      }
      
  console.log(`📈 Loaded ${loadedEntries.length} symptom entries`);
      
      if (loadedEntries.length > 0) {
        console.log('🤖 Generating AI report...');
        setGenerating(true);
        const report = await generateSymptomReport(loadedEntries);
        console.log('✅ AI report generated successfully');
        setAiSummary(report);
        
        // Attempt to save the report (don't let failure erase the generated summary)
        if (user) {
          try {
            await firestoreService.saveSummary(user.uid, {
              type: 'monthly',
              startDate: new Date(Math.min(...loadedEntries.map(e => e.timestamp.getTime()))),
              endDate: new Date(Math.max(...loadedEntries.map(e => e.timestamp.getTime()))),
              summaryText: report
            });
            console.log('📝 Summary saved to Firestore');
          } catch (saveErr: any) {
            console.error('⚠️ Failed to save summary to Firestore, storing locally instead.');
            console.error('Save error code:', saveErr?.code);
            localStorageService.saveSummary({
              id: Date.now().toString(),
              type: 'monthly',
              startDate: new Date(Math.min(...loadedEntries.map(e => e.timestamp.getTime()))),
              endDate: new Date(Math.max(...loadedEntries.map(e => e.timestamp.getTime()))),
              summaryText: report,
              createdAt: new Date()
            });
          }
        }
      } else {
        console.log('⚠️ No symptom entries found');
        setAiSummary(`## 📝 No Symptom Data Available

You haven't logged any symptoms yet! To generate an AI-powered report, you need to track some symptom entries first.

**Get Started:**
1. Go to the Dashboard
2. Log a few symptom entries with different:
   - Severities (1-10 scale)  
   - Triggers (Food, Stress, Sleep, etc.)
   - Descriptions of what happened

**Or Try Sample Data:**
- Use the sample data setup to see how the AI analysis works
- Sample entries include various patterns and triggers for demonstration

Once you have symptom data, the AI will analyze patterns, identify triggers, and provide healthcare insights to share with your doctor.`);
      }
    } catch (error: any) {
      console.error('❌ Unexpected error in report generation flow:', error);
      // As a last resort, try to salvage local data to build at least a basic report.
      try {
        const fallbackEntries = localStorageService.getEntries();
        if (fallbackEntries.length > 0) {
          console.log('🔄 Attempting fallback AI report generation with local entries...');
          const fallbackReport = await generateSymptomReport(fallbackEntries);
            setAiSummary(fallbackReport + '\n\n_Firestore access issue detected earlier. Displaying locally generated analysis._');
        } else {
          setAiSummary('No symptom data available to analyze. Please log symptoms on the Dashboard.');
        }
      } catch (inner) {
        console.error('❌ Fallback generation also failed:', inner);
        let msg = 'Unable to generate AI report at this time.';
        if (error?.message) msg += ` Error: ${error.message}`;
        setAiSummary(msg + ' Your symptom data should still be visible on the Dashboard.');
      }
    } finally {
      setLoading(false);
      setGenerating(false);
    }
  };

  const handleCopyReport = () => {
    const reportText = `
Symptom Report - Generated on ${new Date().toLocaleDateString()}

${aiSummary}

Generated by Symply - Symptom Tracker
    `;
    navigator.clipboard.writeText(reportText.trim());
    alert('Report copied to clipboard!');
  };

  const handleDownloadReport = () => {
    const reportContent = `
Symptom Report - Generated on ${new Date().toLocaleDateString()}

${aiSummary}

Generated by Symply - Symptom Tracker
    `;
    
    const blob = new Blob([reportContent.trim()], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `symptom-report-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-calming-mint p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex justify-between items-center mb-8"
        >
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/dashboard')}
              className="btn-secondary flex items-center space-x-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </button>
            <h1 className="text-3xl font-bold text-primary-800">Symptom Report</h1>
          </div>
        </motion.div>

        {/* Report Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-8 rounded-2xl mb-8"
        >
          <div className="flex items-center space-x-3 mb-6">
            <Brain className="w-8 h-8 text-primary-600" />
            <h2 className="text-2xl font-semibold text-primary-800">AI-Generated Summary</h2>
          </div>

          {/* AI Generated Content */}
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-primary-100 to-calming-mint p-6 rounded-xl">
              <h3 className="font-semibold text-primary-800 mb-3 flex items-center space-x-2">
                <TrendingUp className="w-5 h-5" />
                <span>AI-Generated Report Summary</span>
                {generating && (
                  <div className="animate-spin w-4 h-4 border-2 border-primary-600 border-t-transparent rounded-full"></div>
                )}
              </h3>
              {loading ? (
                <div className="bg-white/60 p-6 rounded-lg">
                  <div className="flex items-center space-x-3 mb-4">
                    <Loader className="w-5 h-5 animate-spin text-primary-600" />
                    <span className="text-primary-700 font-medium">
                      {generating ? 'Analyzing your symptom data with AI...' : 'Loading your symptom entries...'}
                    </span>
                  </div>
                  <div className="animate-pulse space-y-3">
                    <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-300 rounded w-1/2"></div>
                    <div className="h-4 bg-gray-300 rounded w-5/6"></div>
                  </div>
                  {generating && (
                    <div className="mt-4 text-sm text-primary-600">
                      <p>🤖 Falcon-7B-Instruct is analyzing patterns in your symptom data...</p>
                      <p className="text-xs mt-1">This usually takes 10-30 seconds</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white/60 p-4 rounded-lg prose prose-sm max-w-none prose-headings:text-primary-800 prose-p:text-primary-700 prose-strong:text-primary-800 prose-li:marker:text-primary-600">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{aiSummary || 'No symptom data available to generate a report. Please log some symptoms first.'}</ReactMarkdown>
                </div>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-white/60 p-6 rounded-xl">
                <h4 className="font-semibold text-primary-800 mb-3">Key Patterns Identified</h4>
                <ul className="space-y-2 text-primary-700">
                  <li>• Most common triggers identified</li>
                  <li>• Severity trends over time</li>
                  <li>• Time-based pattern analysis</li>
                  <li>• Correlation insights</li>
                </ul>
              </div>
              <div className="bg-white/60 p-6 rounded-xl">
                <h4 className="font-semibold text-primary-800 mb-3">Recommendations</h4>
                <ul className="space-y-2 text-primary-700">
                  <li>• Discussion points for healthcare provider</li>
                  <li>• Lifestyle modification suggestions</li>
                  <li>• Tracking improvements</li>
                  <li>• Follow-up recommendations</li>
                </ul>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-xl">
              <p className="text-yellow-800 text-sm">
                <strong>Note:</strong> This report is for informational purposes only and should not replace professional medical advice. Please discuss these findings with your healthcare provider.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 mt-8">
            <button
              onClick={handleCopyReport}
              className="btn-primary flex items-center justify-center space-x-2 flex-1"
            >
              <Copy className="w-4 h-4" />
              <span>Copy Report</span>
            </button>
            <button
              onClick={handleDownloadReport}
              className="btn-secondary flex items-center justify-center space-x-2 flex-1"
            >
              <Download className="w-4 h-4" />
              <span>Download Report</span>
            </button>
          </div>
        </motion.div>

        {/* Additional Info */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-center text-primary-600"
        >
          <p className="text-sm">
            Report generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}
          </p>
          <p className="text-xs mt-2">
            Powered by Symply AI Analytics
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default ReportPage;
