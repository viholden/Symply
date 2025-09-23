// Sample data for testing AI report generation
// Run this in browser console to add test data

const sampleSymptomEntries = [
  {
    id: 'sample-1',
    timestamp: new Date('2025-09-20T10:30:00'),
    date: '2025-09-20',
    time: '10:30',
    whatHappened: 'Woke up with mild headache and some nausea',
    description: 'Woke up with mild headache and some nausea',
    severity: 4,
    trigger: 'Sleep'
  },
  {
    id: 'sample-2', 
    timestamp: new Date('2025-09-21T14:15:00'),
    date: '2025-09-21',
    time: '14:15',
    whatHappened: 'Severe flare-up after lunch, stomach cramping and fatigue',
    description: 'Severe flare-up after lunch, stomach cramping and fatigue',
    severity: 8,
    trigger: 'Food'
  },
  {
    id: 'sample-3',
    timestamp: new Date('2025-09-21T18:45:00'),
    date: '2025-09-21', 
    time: '18:45',
    whatHappened: 'Stress-induced symptoms during work presentation',
    description: 'Stress-induced symptoms during work presentation',
    severity: 6,
    trigger: 'Stress'
  },
  {
    id: 'sample-4',
    timestamp: new Date('2025-09-22T09:00:00'),
    date: '2025-09-22',
    time: '09:00', 
    whatHappened: 'Feeling better today, just slight discomfort',
    description: 'Feeling better today, just slight discomfort',
    severity: 2,
    trigger: 'Unknown'
  },
  {
    id: 'sample-5',
    timestamp: new Date('2025-09-22T16:30:00'),
    date: '2025-09-22',
    time: '16:30',
    whatHappened: 'Another food-related episode, dairy might be the issue',
    description: 'Another food-related episode, dairy might be the issue', 
    severity: 7,
    trigger: 'Food'
  }
];

// Add to localStorage
localStorage.setItem('symply_entries', JSON.stringify(sampleSymptomEntries));
console.log('✅ Added 5 sample symptom entries to localStorage');
console.log('📊 Sample data includes various severities (2-8) and triggers (Sleep, Food, Stress, Unknown)');
console.log('🔄 Refresh the page and go to "Generate Report" to see the AI analysis!');

// Show the data
console.table(sampleSymptomEntries.map(entry => ({
  Date: entry.date,
  Time: entry.time,
  Description: entry.description.substring(0, 40) + '...',
  Severity: entry.severity + '/10',
  Trigger: entry.trigger
})));
