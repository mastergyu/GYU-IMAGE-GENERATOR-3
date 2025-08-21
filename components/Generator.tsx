import React, { useState, useCallback } from 'react';
import { ImageModel, ImageSize, AspectRatio, GenerationOptions, GenerationResult, HistoryItem } from '../types';
import { generateImages } from '../services/geminiService';
import ImageCard from './ImageCard';
import Spinner from './Spinner';
import { SparklesIcon, SpinnerIcon, UploadIcon } from './icons';

interface GeneratorProps {
  onGenerationComplete: (item: HistoryItem) => void;
  rerunOptions: GenerationOptions | null;
  apiKey: string;
  setApiKey: (key: string) => void;
  onApiKeySave: () => void;
  saveStatus: 'idle' | 'saving' | 'saved';
  onPreview: (base64Image: string) => void;
}

// Mapping from user-friendly names to API model identifiers.
// As per current API availability, all models map to 'imagen-3.0-generate-002'.
const modelMapping: Record<ImageModel, string> = {
  'Imagen 3': 'imagen-3.0-generate-002',
  'Imagen 4': 'imagen-3.0-generate-002',
  'Imagen 4 Ultra': 'imagen-3.0-generate-002',
  'Imagen 4 Fast': 'imagen-3.0-generate-002',
};

const defaultOptions: GenerationOptions = {
  prompt: 'A majestic lion wearing a crown, cinematic lighting, ultra detailed',
  model: 'Imagen 3',
  imageSize: '1K',
  numberOfImages: 2,
  aspectRatio: '1:1',
  referenceImage: null,
};


const Generator: React.FC<GeneratorProps> = ({ 
    onGenerationComplete, 
    rerunOptions, 
    apiKey, 
    setApiKey,
    onApiKeySave,
    saveStatus,
    onPreview 
}) => {
  const [options, setOptions] = useState<GenerationOptions>(
    rerunOptions || defaultOptions
  );
  const [results, setResults] = useState<GenerationResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (rerunOptions) {
      setOptions(rerunOptions);
      setResults([]);
      setError(null);
    }
  }, [rerunOptions]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onloadend = () => {
            setOptions({ ...options, referenceImage: reader.result as string });
        };
        reader.readAsDataURL(file);
    } else {
        setError("Please upload a valid image file.");
    }
  };

  const handleGenerate = useCallback(async (currentOptions: GenerationOptions) => {
    if (!currentOptions.prompt.trim()) {
      setError("Prompt cannot be empty.");
      return;
    }
     if (!apiKey) {
      setError("API Key is not set. Please enter your API Key and click Save.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setResults([]);

    const apiOptions = {
        ...currentOptions,
        model: modelMapping[currentOptions.model],
    };

    try {
      const generatedResults = await generateImages(apiOptions, apiKey);
      setResults(generatedResults);
      if (generatedResults.length > 0) {
        onGenerationComplete({
          ...currentOptions,
          id: Date.now().toString(),
          timestamp: new Date().toISOString(),
          previewImage: generatedResults[0].base64Image,
        });
      }
    } catch (err: any) {
      setError(err.message || "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  }, [onGenerationComplete, apiKey]);
  
  const handleInitialGenerate = () => {
    handleGenerate(options);
  };

  const handleRefine = useCallback((basePrompt: string, refineInstruction: string) => {
    const refinedPrompt = `${basePrompt}, ${refineInstruction}`;
    const newOptions: GenerationOptions = { ...options, prompt: refinedPrompt };
    setOptions(newOptions);
    handleGenerate(newOptions);
  }, [options, handleGenerate]);
  

  const models: ImageModel[] = ['Imagen 3', 'Imagen 4', 'Imagen 4 Ultra', 'Imagen 4 Fast'];
  const imageSizes: ImageSize[] = ['1K', '2K'];
  const aspectRatios: AspectRatio[] = ['1:1', '16:9', '9:16', '4:3', '3:4'];
  const numImagesOptions = [1, 2, 3, 4];

  const selectClassName = "w-full bg-gray-900 border border-gray-600 rounded-md py-2.5 px-3 text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-orange-500 transition";
  const inputClassName = "w-full bg-gray-900 border border-gray-600 rounded-md py-2 px-3 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 transition";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Control Panel */}
      <div className="lg:col-span-1 bg-gray-800/50 p-6 rounded-lg shadow-xl space-y-4 border border-gray-700 lg:sticky lg:top-8 lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto">
        <div>
            <label htmlFor="api-key" className="block text-sm font-medium text-orange-300 mb-2">
                API Key
            </label>
            <div className="flex space-x-2">
                <input
                    id="api-key"
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Enter your API Key"
                    className={inputClassName}
                />
                <button
                    onClick={onApiKeySave}
                    disabled={saveStatus === 'saving'}
                    className={`flex items-center justify-center font-semibold px-4 py-2 rounded-md text-sm text-white transition-colors ${
                        saveStatus === 'saved' ? 'bg-orange-600' : 'bg-orange-700 hover:bg-orange-600'
                    } disabled:bg-gray-500 disabled:cursor-not-allowed`}
                >
                    {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved' : 'Save'}
                </button>
            </div>
        </div>
        
        <div>
            <label htmlFor="prompt" className="block text-sm font-medium text-orange-300 mb-2">
                Prompt
            </label>
            <textarea
                id="prompt"
                rows={8}
                className="w-full bg-gray-900 border border-gray-600 rounded-md p-3 text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-orange-500 transition"
                placeholder="e.g., A futuristic city skyline at dusk..."
                value={options.prompt}
                onChange={(e) => setOptions({ ...options, prompt: e.target.value })}
                disabled={isLoading}
            />
        </div>

        <div>
             <label className="block text-sm font-medium text-orange-300 mb-2">
                Reference Image (Optional)
            </label>
            <input type="file" id="image-upload" className="hidden" onChange={handleFileChange} accept="image/*" disabled={isLoading} />
            {options.referenceImage ? (
                <div className="relative group">
                    <img src={options.referenceImage} alt="Reference preview" className="w-full h-auto object-cover rounded-md max-h-48" />
                </div>
            ) : (
                <label htmlFor="image-upload" className={`flex flex-col items-center justify-center w-full h-48 p-4 border-2 border-dashed border-gray-600 rounded-lg text-center transition ${isLoading ? 'cursor-not-allowed bg-gray-800/50' : 'cursor-pointer hover:border-orange-500 hover:bg-gray-800/50'}`}>
                    <UploadIcon className="w-8 h-8 text-gray-500 mb-2" />
                    <span className="text-sm text-gray-300">
                        <span className="font-semibold text-orange-400">Upload a file</span> or drag and drop
                    </span>
                    <p className="text-xs text-gray-500 mt-1">
                        PNG, JPG, GIF up to 10MB
                    </p>
                </label>
            )}
        </div>

        <div>
            <label htmlFor="model" className="block text-sm font-medium text-orange-300 mb-2">Model</label>
            <select
                id="model"
                value={options.model}
                onChange={(e) => setOptions({ ...options, model: e.target.value as ImageModel })}
                disabled={isLoading}
                className={selectClassName}
            >
                {models.map(model => <option key={model} value={model}>{model}</option>)}
            </select>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <label htmlFor="imageSize" className="block text-sm font-medium text-orange-300 mb-2">Image Size</label>
                <select
                    id="imageSize"
                    value={options.imageSize}
                    onChange={(e) => setOptions({ ...options, imageSize: e.target.value as ImageSize })}
                    disabled={isLoading}
                    className={selectClassName}
                >
                    {imageSizes.map(size => <option key={size} value={size}>{size}</option>)}
                </select>
            </div>
            <div>
                <label htmlFor="aspectRatio" className="block text-sm font-medium text-orange-300 mb-2">Aspect Ratio</label>
                <select
                    id="aspectRatio"
                    value={options.aspectRatio}
                    onChange={(e) => setOptions({ ...options, aspectRatio: e.target.value as AspectRatio })}
                    disabled={isLoading}
                    className={selectClassName}
                >
                    {aspectRatios.map(ratio => <option key={ratio} value={ratio}>{ratio}</option>)}
                </select>
            </div>
        </div>

        <div>
            <label htmlFor="numberOfImages" className="block text-sm font-medium text-orange-300 mb-2">Number of Images</label>
            <select
                id="numberOfImages"
                value={options.numberOfImages}
                onChange={(e) => setOptions({ ...options, numberOfImages: Number(e.target.value) })}
                disabled={isLoading}
                className={selectClassName}
            >
                {numImagesOptions.map(num => <option key={num} value={num}>{num}</option>)}
            </select>
        </div>

        <div className="pt-2 border-t border-gray-700/50">
            <button
              onClick={handleInitialGenerate}
              disabled={isLoading}
              className="w-full flex items-center justify-center bg-gradient-to-r from-orange-600 to-red-600 text-white font-bold py-3 px-5 rounded-lg text-base hover:from-orange-500 hover:to-red-500 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105"
            >
              {isLoading ? (
                <><SpinnerIcon className="animate-spin h-5 w-5 mr-3" /> Generating...</>
              ) : (
                <><SparklesIcon className="w-5 h-5 mr-2" /> Generate</>
              )}
            </button>
        </div>
      </div>

      {/* Results Section */}
      <div className="lg:col-span-4">
        {error && (
          <div className="bg-red-900/50 border border-red-700 text-red-200 px-4 py-3 rounded-lg mb-6" role="alert">
            <strong className="font-bold">Error: </strong>
            <span className="block sm:inline">{error}</span>
          </div>
        )}

        {isLoading && <Spinner message="Conjuring pixels... this may take a moment." />}

        {results.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {results.map((result) => (
              <ImageCard key={result.id} result={result} onRefine={handleRefine} onPreview={onPreview} isGenerating={isLoading}/>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Generator;