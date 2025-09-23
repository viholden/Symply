import { SymptomEntry } from './types';

const STORAGE_KEYS = {
  ENTRIES: 'symply_entries',
  REPORTS: 'symply_reports'
};

export const localStorageService = {
  // Symptom Entries
  getEntries: (): SymptomEntry[] => {
    try {
      const entries = localStorage.getItem(STORAGE_KEYS.ENTRIES);
      const parsedEntries = entries ? JSON.parse(entries) : [];
      // Convert stored entries to match new structure
      return parsedEntries.map((entry: any) => ({
        ...entry,
        whatHappened: entry.whatHappened || entry.description,
        timestamp: entry.timestamp ? new Date(entry.timestamp) : new Date(`${entry.date} ${entry.time}`)
      }));
    } catch (error) {
      console.error('Error getting entries from localStorage:', error);
      return [];
    }
  },

  saveEntries: (entries: SymptomEntry[]): void => {
    try {
      localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
    } catch (error) {
      console.error('Error saving entries to localStorage:', error);
    }
  },

  addEntry: (entry: SymptomEntry): void => {
    const entries = localStorageService.getEntries();
    entries.unshift(entry);
    localStorageService.saveEntries(entries);
  },

  updateEntry: (id: string, updatedEntry: Partial<SymptomEntry>): void => {
    const entries = localStorageService.getEntries();
    const index = entries.findIndex(entry => entry.id === id);
    if (index !== -1) {
      entries[index] = { ...entries[index], ...updatedEntry };
      localStorageService.saveEntries(entries);
    }
  },

  deleteEntry: (id: string): void => {
    const entries = localStorageService.getEntries();
    const filteredEntries = entries.filter(entry => entry.id !== id);
    localStorageService.saveEntries(filteredEntries);
  },

  // Reports/Summaries
  getSummaries: (): any[] => {
    try {
      const reports = localStorage.getItem(STORAGE_KEYS.REPORTS);
      return reports ? JSON.parse(reports) : [];
    } catch (error) {
      console.error('Error getting summaries from localStorage:', error);
      return [];
    }
  },

  saveSummary: (summary: any): void => {
    try {
      const summaries = localStorageService.getSummaries();
      summaries.unshift(summary);
      localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(summaries));
    } catch (error) {
      console.error('Error saving summary to localStorage:', error);
    }
  },

  // Clear all data (useful when user logs in and wants to sync)
  clearAll: (): void => {
    localStorage.removeItem(STORAGE_KEYS.ENTRIES);
    localStorage.removeItem(STORAGE_KEYS.REPORTS);
  }
};
