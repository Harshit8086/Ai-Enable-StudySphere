import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, Youtube, FileVideo, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';

interface UploadZoneProps {
    onUpload: (file: File) => void;
    onYoutube: (url: string) => void;
    uploadProgress: number;
    isUploading: boolean;
}

const UploadZone: React.FC<UploadZoneProps> = ({
    onUpload,
    onYoutube,
    uploadProgress,
    isUploading
}) => {
    const [dragActive, setDragActive] = useState(false);
    const [youtubeUrl, setYoutubeUrl] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            const droppedFile = e.dataTransfer.files[0];
            if (droppedFile.size > 200 * 1024 * 1024) {
                alert("File size exceeds 200MB limit");
                return;
            }
            setFile(droppedFile);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
        }
    };

    const onButtonClick = () => {
        inputRef.current?.click();
    };

    const handleYoutubeSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (youtubeUrl.trim()) {
            onYoutube(youtubeUrl);
        }
    };

    const handleFileUpload = () => {
        if (file) {
            onUpload(file);
        }
    };

    return (
        <div className="w-full max-w-4xl mx-auto space-y-8">
            <div className="grid md:grid-cols-2 gap-6">
                {/* Local Upload */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={`relative p-8 rounded-2xl border-2 border-dashed transition-all ${dragActive
                            ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-900/20 scale-[1.02]'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                >
                    <input
                        ref={inputRef}
                        type="file"
                        className="hidden"
                        accept="video/*"
                        onChange={handleChange}
                    />

                    <div className="flex flex-col items-center justify-center space-y-4 text-center">
                        <div className="p-4 bg-indigo-100 dark:bg-indigo-900/30 rounded-full text-indigo-600 dark:text-indigo-400">
                            <Upload size={32} />
                        </div>

                        <AnimatePresence mode="wait">
                            {file ? (
                                <motion.div
                                    key="file-info"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    className="space-y-4 w-full"
                                >
                                    <div className="flex items-center justify-center gap-2 p-2 bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-100 dark:border-slate-800">
                                        <FileVideo size={18} className="text-indigo-500" />
                                        <span className="text-sm font-medium truncate max-w-[150px]">{file.name}</span>
                                        <button
                                            onClick={() => setFile(null)}
                                            className="text-slate-400 hover:text-red-500 transition-colors"
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>

                                    {isUploading ? (
                                        <div className="space-y-2">
                                            <Progress value={uploadProgress} className="h-2" />
                                            <p className="text-xs text-slate-500">{uploadProgress}% uploaded</p>
                                        </div>
                                    ) : (
                                        <Button
                                            onClick={handleFileUpload}
                                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                                        >
                                            Analyze Video
                                        </Button>
                                    )}
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="upload-prompt"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="space-y-2"
                                >
                                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                                        Upload Local Video
                                    </h3>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        Drag and drop your MP4, MKV or MOV here
                                    </p>
                                    <Button
                                        variant="outline"
                                        onClick={onButtonClick}
                                        className="mt-4"
                                    >
                                        Browse Files
                                    </Button>
                                    <p className="text-[10px] text-slate-400 mt-2">Max size: 200MB</p>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </motion.div>

                {/* YouTube Link */}
                <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="p-8 rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 flex flex-col items-center justify-center space-y-6"
                >
                    <div className="p-4 bg-red-100 dark:bg-red-900/30 rounded-full text-red-600 dark:text-red-400">
                        <Youtube size={32} />
                    </div>

                    <div className="text-center space-y-2 w-full">
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                            Paste YouTube Link
                        </h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Directly download and analyze YouTube videos
                        </p>

                        <form onSubmit={handleYoutubeSubmit} className="mt-6 space-y-4">
                            <Input
                                type="url"
                                placeholder="https://youtube.com/watch?v=..."
                                value={youtubeUrl}
                                onChange={(e) => setYoutubeUrl(e.target.value)}
                                className="w-full bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus:ring-red-500 focus:border-red-500"
                            />
                            <Button
                                type="submit"
                                disabled={!youtubeUrl.trim() || isUploading}
                                className="w-full bg-red-600 hover:bg-red-700 text-white"
                            >
                                Import from YouTube
                            </Button>
                        </form>
                    </div>
                </motion.div>
            </div>

            {/* Benefits / Hint */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="flex items-center justify-center gap-6 py-4 px-6 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-500"
            >
                <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-green-500" />
                    <span>99% Accuracy Whisper v3</span>
                </div>
                <div className="flex items-center gap-2">
                    <CheckCircle2 size={14} className="text-green-500" />
                    <span>Llama 3.3 Enhanced Notes</span>
                </div>
                <div className="flex items-center gap-2">
                    <AlertCircle size={14} className="text-amber-500" />
                    <span>A4 Handy PDF Export</span>
                </div>
            </motion.div>
        </div>
    );
};

export default UploadZone;
