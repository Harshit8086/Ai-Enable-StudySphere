import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { AlignLeft, Edit3, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface TranscriptSectionProps {
    transcript: string;
    onSave: (newTranscript: string) => void;
}

const TranscriptSection: React.FC<TranscriptSectionProps> = ({ transcript, onSave }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editedText, setEditedText] = useState(transcript || '');

    const handleSave = () => {
        onSave(editedText);
        setIsEditing(false);
    };

    const handleCancel = () => {
        setEditedText(transcript);
        setIsEditing(false);
    };

    return (
        <Card className="w-full border-none bg-slate-50 dark:bg-slate-900/50 rounded-2xl overflow-hidden shadow-inner">
            <CardHeader className="flex flex-row items-center justify-between py-4 px-6 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <AlignLeft size={18} />
                    <CardTitle className="text-sm font-bold uppercase tracking-wider">Video Transcript</CardTitle>
                </div>

                {!isEditing ? (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsEditing(true)}
                        className="h-8 gap-2 text-slate-500 hover:text-indigo-500"
                    >
                        <Edit3 size={14} />
                        Edit
                    </Button>
                ) : (
                    <div className="flex gap-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleCancel}
                            className="h-8 w-8 p-0 text-slate-400 hover:text-red-500"
                        >
                            <X size={16} />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleSave}
                            className="h-8 w-8 p-0 text-indigo-500 hover:bg-indigo-50"
                        >
                            <Check size={16} />
                        </Button>
                    </div>
                )}
            </CardHeader>

            <CardContent className="p-0">
                <div className="max-h-[300px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
                    {isEditing ? (
                        <Textarea
                            value={editedText}
                            onChange={(e) => setEditedText(e.target.value)}
                            className="min-h-[200px] w-full border-none bg-white dark:bg-slate-900 focus-visible:ring-0 p-6 rounded-none font-mono text-sm leading-relaxed"
                            autoFocus
                        />
                    ) : (
                        <p className="p-6 text-sm text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-wrap font-mono">
                            {transcript || "No transcript available yet. Transcription will start once you click 'Generate Notes'."}
                        </p>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};

export default TranscriptSection;
