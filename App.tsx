
import React, { useState, useEffect, useCallback } from 'react';
import Generator from './components/Generator';
import History from './components/History';
import { HistoryItem, GenerationOptions } from './types';
import { SparklesIcon, HistoryIcon, CloseIcon, GiftIcon } from './components/icons';

type Tab = 'generator' | 'history';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('generator');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [rerunOptions, setRerunOptions] = useState<GenerationOptions | null>(null);
  const [apiKey, setApiKey] = useState<string>('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const storedHistory = localStorage.getItem('imageGenHistory');
      if (storedHistory) {
        setHistory(JSON.parse(storedHistory));
      }
      const storedApiKey = localStorage.getItem('googleApiKey');
      if (storedApiKey) {
        setApiKey(storedApiKey);
        setSaveStatus('saved');
      }
    } catch (error) {
      console.error("Failed to parse data from localStorage", error);
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewImage(null);
      }
    };

    if (previewImage) {
      window.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [previewImage]);


  const handleApiKeySave = () => {
    setSaveStatus('saving');
    localStorage.setItem('googleApiKey', apiKey);
    setTimeout(() => {
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
    }, 500);
  };

  const handleGenerationComplete = useCallback((item: HistoryItem) => {
    setHistory(prevHistory => {
      const newHistory = [item, ...prevHistory];
      try {
        localStorage.setItem('imageGenHistory', JSON.stringify(newHistory));
      } catch (error) {
        console.error("Failed to save history to localStorage", error);
      }
      return newHistory;
    });
  }, []);

  const handleDeleteHistoryItem = useCallback((idToDelete: string) => {
    setHistory(prevHistory => {
        const newHistory = prevHistory.filter(item => item.id !== idToDelete);
        try {
            localStorage.setItem('imageGenHistory', JSON.stringify(newHistory));
        } catch (error) {
            console.error("Failed to update history in localStorage", error);
        }
        return newHistory;
    });
  }, []);

  const handleRerun = (options: GenerationOptions) => {
    setRerunOptions(options);
    setActiveTab('generator');
  };
  
  const handlePreview = (base64Image: string) => {
      setPreviewImage(base64Image);
  }

  const TabButton: React.FC<{ tabName: Tab; label: string; icon: React.ReactNode; }> = ({ tabName, label, icon }) => (
    <button
      onClick={() => setActiveTab(tabName)}
      className={`flex items-center space-x-2 px-6 py-3 font-semibold rounded-t-lg transition-colors duration-300 focus:outline-none ${
        activeTab === tabName
          ? 'bg-gray-800/60 text-orange-300 border-b-2 border-orange-500'
          : 'text-gray-400 hover:text-white hover:bg-gray-800/30'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 font-sans">
      <div className="p-4 sm:p-6">
        <header className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-extrabold bg-gradient-to-r from-orange-400 to-amber-400 text-transparent bg-clip-text">
            GYU IMAGE GENERATOR 3
          </h1>
        </header>

        <main>
          <div className="border-b border-gray-700 mb-8">
            <nav className="flex space-x-2">
              <TabButton tabName="generator" label="Generator" icon={<SparklesIcon className="w-5 h-5" />} />
              <TabButton tabName="history" label="History" icon={<HistoryIcon className="w-5 h-5" />} />
              <a
                href="https://lynk.id/gyumaster/s/3vp4ny2z89o6"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-2 px-6 py-3 font-semibold rounded-t-lg transition-colors duration-300 focus:outline-none bg-emerald-500/20 text-emerald-300 hover:text-white hover:bg-emerald-500/40"
                aria-label="Support the developer via Saweria"
              >
                <GiftIcon className="w-5 h-5" />
                <span>SAWER</span>
              </a>
            </nav>
          </div>

          <div className="transition-opacity duration-500">
            {activeTab === 'generator' && (
              <Generator 
                onGenerationComplete={handleGenerationComplete} 
                rerunOptions={rerunOptions} 
                apiKey={apiKey}
                setApiKey={setApiKey}
                onApiKeySave={handleApiKeySave}
                saveStatus={saveStatus}
                onPreview={handlePreview}
              />
            )}
            {activeTab === 'history' && (
              <History history={history} onRerun={handleRerun} onDelete={handleDeleteHistoryItem} />
            )}
          </div>
        </main>
      </div>

      {previewImage && (
        <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setPreviewImage(null)}
            role="dialog"
            aria-modal="true"
        >
            <div className="relative max-w-4xl max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <img 
                    src={`data:image/jpeg;base64,${previewImage}`} 
                    alt="Image preview"
                    className="w-full h-full object-contain rounded-lg shadow-2xl"
                />
                <button
                    onClick={() => setPreviewImage(null)}
                    className="absolute -top-3 -right-3 bg-gray-800 text-white p-2 rounded-full hover:bg-gray-700 transition-colors"
                    aria-label="Close preview"
                >
                    <CloseIcon className="w-6 h-6" />
                </button>
            </div>
        </div>
      )}
    </div>
  );
};

export default App;
