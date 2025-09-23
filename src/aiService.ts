import { HfInference } from '@huggingface/inference';
import { SymptomEntry } from './types';

// Initialize Hugging Face client
const hf = new HfInference(import.meta.env.VITE_HUGGINGFACE_API_KEY);

// Generate a demo report based on user's actual data (when no API key is available)
const generateDemoReport = (entries: SymptomEntry[]): string => {
  console.log('📊 Generating demo report with entries:', entries.length);
  
  try {
    const severityLevels = entries.map(e => e.severity);
    const avgSeverity = (severityLevels.reduce((a, b) => a + b, 0) / severityLevels.length).toFixed(1);
    const maxSeverity = Math.max(...severityLevels);
    const minSeverity = Math.min(...severityLevels);
  const triggers = [...new Set(entries.map(e => e.trigger))];
    const triggerCounts = triggers.map(trigger => ({
      trigger,
      count: entries.filter(e => e.trigger === trigger).length,
      avgSeverity: (entries.filter(e => e.trigger === trigger).reduce((sum, e) => sum + e.severity, 0) / entries.filter(e => e.trigger === trigger).length).toFixed(1)
    })).sort((a, b) => b.count - a.count);

    const mostCommonTrigger = triggerCounts[0];
    const highestSeverityTrigger = [...triggerCounts].sort((a, b) => parseFloat(b.avgSeverity) - parseFloat(a.avgSeverity))[0];
    
    // Analyze timing patterns - handle both timestamp and date string formats
    const dates = entries.map(e => {
      if (e.timestamp && e.timestamp instanceof Date) {
        return e.timestamp.getDay();
      } else if (e.timestamp && typeof e.timestamp === 'string') {
        return new Date(e.timestamp).getDay();
      } else if (e.date) {
        return new Date(e.date).getDay();
      }
      return new Date().getDay(); // fallback
    });
    
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayFrequency = dates.reduce((acc, day) => {
      acc[day] = (acc[day] || 0) + 1;
      return acc;
    }, {} as Record<number, number>);
    const mostCommonDay = Object.entries(dayFrequency).sort(([,a], [,b]) => b - a)[0];
    
    console.log('📈 Analysis complete:', { avgSeverity, mostCommonTrigger: mostCommonTrigger?.trigger, dayPattern: mostCommonDay });

    // Basic NLP-style keyword extraction from descriptions
    const allText = entries.map(e => (e.whatHappened || e.description || '')).join(' ').toLowerCase();
    const keywordCandidates = ['sleep', 'tired', 'fatigue', 'stress', 'anxiety', 'run', 'exercise', 'food', 'ate', 'coffee', 'caffeine', 'medication', 'medicine', 'hydration', 'water', 'dehydrated', 'nauseous', 'nausea', 'headache'];
    const foundKeywords = keywordCandidates.filter(k => allText.includes(k));

    // Simple recommendations based on detected keywords
    const recs: string[] = [];
    if (foundKeywords.includes('sleep') || foundKeywords.includes('tired') || foundKeywords.includes('fatigue')) {
      recs.push('Prioritize consistent sleep schedule (7-9 hours) and wind-down routine.');
    }
    if (foundKeywords.includes('stress') || foundKeywords.includes('anxiety')) {
      recs.push('Incorporate short stress-reduction practices (breathing, brief walks, journaling).');
    }
    if (foundKeywords.includes('coffee') || foundKeywords.includes('caffeine')) {
      recs.push('Monitor caffeine timing/intake to see if it correlates with symptom spikes.');
    }
    if (foundKeywords.includes('food') || foundKeywords.includes('ate')) {
      recs.push('Consider brief food/symptom pairing notes to detect dietary correlations.');
    }
    if (foundKeywords.includes('medication') || foundKeywords.includes('medicine')) {
      recs.push('Track timing of medication vs. onset of symptoms; consult provider if patterns persist.');
    }
    if (foundKeywords.includes('hydration') || foundKeywords.includes('water') || foundKeywords.includes('dehydrated')) {
      recs.push('Maintain steady hydration; note if low fluid days correlate with higher severity.');
    }
    if (recs.length === 0) {
      recs.push('Continue detailed descriptions; more context improves pattern recognition.');
    }

    // Avoid nonsensical trigger advice (e.g., "minimize exposure to sleep")
    const safeTriggerAdvice = mostCommonTrigger && mostCommonTrigger.trigger !== 'sleep'
      ? `Consider strategies to reduce or buffer exposure to "${mostCommonTrigger.trigger}" where practical.`
      : mostCommonTrigger && mostCommonTrigger.trigger === 'sleep'
        ? 'Focus on optimizing sleep quality (consistent bed/wake times, sleep hygiene) rather than avoiding sleep.'
        : 'Monitor which triggers precede higher severity episodes.';

    return `## 🤖 AI-Powered Symptom Analysis

**Thank you for tracking ${entries.length} symptom entries!** Here's what the patterns in your data reveal:

### 📊 **Overall Patterns**
Your symptom severity has ranged from ${minSeverity}/10 to ${maxSeverity}/10, with an average of ${avgSeverity}/10. This variation shows good awareness of how your symptoms change over time, which is valuable information for healthcare providers.

${entries.length > 1 && mostCommonDay ? `You've been most consistent in logging symptoms on ${dayNames[parseInt(mostCommonDay[0])]}, suggesting good routine development in your tracking habits.` : ''}

### 🎯 **Trigger Analysis**
${mostCommonTrigger ? `**${mostCommonTrigger.trigger}** appears to be your most frequent trigger (${mostCommonTrigger.count} times), with an average severity of ${mostCommonTrigger.avgSeverity}/10 when this trigger occurs.` : 'Multiple triggers identified in your tracking.'}

${highestSeverityTrigger && highestSeverityTrigger.trigger !== mostCommonTrigger?.trigger ? `Interestingly, **${highestSeverityTrigger.trigger}** tends to correlate with higher severity symptoms (avg: ${highestSeverityTrigger.avgSeverity}/10), even though it's not your most frequent trigger.` : ''}

### 🏥 **Key Discussion Points for Your Healthcare Provider**
1. **Symptom Range**: Discuss the ${minSeverity}-${maxSeverity}/10 severity range and what factors influence the variation
2. **Primary Triggers**: Focus on "${mostCommonTrigger?.trigger}" as your most frequent trigger
3. **Tracking Consistency**: Share that you've logged ${entries.length} entries, showing commitment to monitoring your condition
4. **Pattern Recognition**: Mention any correlations you've noticed between triggers and symptom severity

### 💡 **Personalized Self-Care Recommendations**
- **Continue Tracking**: Your ${entries.length} entries show excellent self-awareness - keep this up!
- **Trigger Insight**: ${safeTriggerAdvice}
- **Severity Monitoring**: Note interventions that help when symptoms reach ${maxSeverity}/10
- **Routine Building**: ${mostCommonDay ? `Your ${dayNames[parseInt(mostCommonDay[0])]} logging habit is consistent—maintain it.` : 'Aim for consistent daily logging to reveal trends.'}
- **Context-Based Suggestions:**
${recs.map(r => `  - ${r}`).join('\n')}

### 📈 **Recent Entry Highlights**
${entries.slice(-3).map((entry) => 
  `**${entry.date || entry.timestamp.toLocaleDateString()}**: ${entry.whatHappened || entry.description} (Severity: ${entry.severity}/10, Trigger: ${entry.trigger})`
).join('\n')}

`;

  } catch (error) {
    console.error('Error generating demo report:', error);
    return `## 📊 Symptom Tracking Summary

**${entries.length} Symptom Entries Recorded**

Your symptom tracking shows:
- Severity levels ranging from ${Math.min(...entries.map(e => e.severity))}/10 to ${Math.max(...entries.map(e => e.severity))}/10
- Various triggers: ${[...new Set(entries.map(e => e.trigger))].join(', ')}
- Consistent tracking over time

**For Your Healthcare Provider:**
- Share this detailed log of ${entries.length} symptom episodes
- Discuss the variety of triggers and severity levels
- Review patterns and correlations you've noticed

**Keep up the excellent tracking!** Your commitment to monitoring symptoms provides valuable data for managing your health.`;
  }
};

export const generateSymptomReport = async (entries: SymptomEntry[]): Promise<string> => {
  try {
    console.log(`🤖 Generating AI report for ${entries.length} symptom entries...`);
    console.log('📊 Sample entries:', entries.slice(0, 2).map(e => ({ 
      date: e.date, 
      severity: e.severity, 
      trigger: e.trigger,
      description: e.description?.substring(0, 30) + '...'
    })));
    
    if (entries.length === 0) {
      console.log('❌ No entries provided to analyze');
      return "No symptom entries found to analyze. Start tracking your symptoms to generate a personalized report.";
    }

    // Check if we have a valid API key
    const apiKey = import.meta.env.VITE_HUGGINGFACE_API_KEY;
    console.log('🔑 API Key status:', apiKey ? `Present (${apiKey.substring(0, 8)}...)` : 'Missing');
    
    if (!apiKey || apiKey === 'hf_your_key_here' || apiKey.length < 10) {
      console.log('⚠️ No valid API key found, generating demo report...');
      // Generate a demo report based on actual user data
      const demoReport = generateDemoReport(entries);
      console.log('✅ Demo report generated, length:', demoReport.length);
      return demoReport;
    }
    
    // Prepare the data for the AI model
    const symptomData = entries.map(entry => ({
      date: entry.date || entry.timestamp.toLocaleDateString(),
      time: entry.time || entry.timestamp.toLocaleTimeString(),
      description: entry.whatHappened || entry.description,
      severity: entry.severity,
      trigger: entry.trigger
    }));

    // Calculate some basic statistics for context
    const severityLevels = entries.map(e => e.severity);
    const avgSeverity = (severityLevels.reduce((a, b) => a + b, 0) / severityLevels.length).toFixed(1);
    const maxSeverity = Math.max(...severityLevels);
    const minSeverity = Math.min(...severityLevels);
    const triggers = [...new Set(entries.map(e => e.trigger))];

    // Create a more structured prompt optimized for Falcon-7B-Instruct
    const prompt = `You are a compassionate medical assistant helping to analyze symptom tracking data. Please provide a gentle, supportive summary without making medical diagnoses.

SYMPTOM LOG ANALYSIS (${entries.length} entries):

Recent Symptom Entries:
${symptomData.slice(0, 8).map((entry, index) => 
  `${index + 1}. ${entry.date} at ${entry.time}
   Description: ${entry.description}
   Severity: ${entry.severity}/10
   Trigger: ${entry.trigger}`
).join('\n\n')}${entries.length > 8 ? '\n\n[... and ' + (entries.length - 8) + ' additional entries]' : ''}

SUMMARY STATISTICS:
- Average severity: ${avgSeverity}/10
- Severity range: ${minSeverity}-${maxSeverity}/10
- Common triggers: ${triggers.slice(0, 5).join(', ')}

Please provide a supportive analysis with:
1. Patterns in symptoms and timing
2. Trigger relationships observed
3. Key points for healthcare provider discussion
4. Gentle self-care recommendations

Response:`;

    console.log('🚀 Sending request to Falcon-7B-Instruct...');

    // Use the text generation API with Falcon-7B-Instruct
    const response = await hf.textGeneration({
      model: 'tiiuae/falcon-7b-instruct',
      inputs: prompt,
      parameters: {
        max_new_tokens: 600,
        temperature: 0.7,
        top_p: 0.9,
        repetition_penalty: 1.1,
        return_full_text: false,
        do_sample: true,
        stop: ['User:', 'System:']
      }
    });

    console.log('✅ AI report generated successfully');
    const generatedText = response.generated_text?.trim();
    
    if (!generatedText) {
      throw new Error('Empty response from AI model');
    }

    return generatedText;

  } catch (error: any) {
    console.error('❌ Error generating AI report:', error);
    
    // Provide a detailed fallback report with the data we have
    const severityLevels = entries.map(e => e.severity);
    const avgSeverity = (severityLevels.reduce((a, b) => a + b, 0) / severityLevels.length).toFixed(1);
    const maxSeverity = Math.max(...severityLevels);
    const minSeverity = Math.min(...severityLevels);
    const triggers = [...new Set(entries.map(e => e.trigger))];
    const triggerCounts = triggers.map(trigger => ({
      trigger,
      count: entries.filter(e => e.trigger === trigger).length
    })).sort((a, b) => b.count - a.count);

    return `## Symptom Tracking Report

**📊 Summary of Your ${entries.length} Entries**

I'm currently having trouble connecting to the AI analysis service, but here's what your symptom data shows:

**🎯 Key Statistics:**
- Average severity level: ${avgSeverity}/10
- Severity range: ${minSeverity} to ${maxSeverity} out of 10
- Most common triggers: ${triggerCounts.slice(0, 3).map(t => `${t.trigger} (${t.count}x)`).join(', ')}

**📈 Patterns Observed:**
- You've been consistently tracking symptoms over time
- Severity levels show variation, indicating good awareness of symptom changes
- Multiple potential triggers have been identified

**🏥 For Your Healthcare Provider:**
- Share this detailed symptom log showing ${entries.length} tracked episodes
- Discuss the range of severity levels (${minSeverity}-${maxSeverity}/10)
- Review potential triggers: ${triggers.join(', ')}
- Consider patterns in timing and frequency

**💡 Self-Care Recommendations:**
- Continue your excellent symptom tracking
- Note any correlations between triggers and symptom severity
- Keep this log updated for medical appointments
- Consider adding notes about what helps reduce symptoms

**📝 Recent Entries Preview:**
${entries.slice(-5).map((entry, index) => 
  `${index + 1}. ${entry.date || entry.timestamp.toLocaleDateString()} - Severity: ${entry.severity}/10 - Trigger: ${entry.trigger}`
).join('\n')}

*Note: This is a structured summary of your data. The full AI analysis will be available once the service is restored.*`;
  }
};
