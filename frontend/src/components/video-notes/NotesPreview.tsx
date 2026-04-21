import React from 'react';
import ReactMarkdown from 'react-markdown';
import { motion } from 'framer-motion';
import { FileDown, Printer, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface NotesPreviewProps {
    notes: string;
    onDownloadPdf: () => void;
    isLoading?: boolean;
}

const NotesPreview: React.FC<NotesPreviewProps> = ({ notes, onDownloadPdf, isLoading }) => {
    const [copied, setCopied] = React.useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(notes);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    if (isLoading) {
        return (
            <Card className="w-full h-[600px] animate-pulse bg-slate-50 dark:bg-slate-900 border-none">
                <div className="h-full flex items-center justify-center">
                    <div className="space-y-4 w-2/3">
                        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4 mx-auto" />
                        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2 mx-auto" />
                        <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-5/6 mx-auto" />
                    </div>
                </div>
            </Card>
        );
    }

    return (
        <Card className="w-full border-none bg-white dark:bg-slate-900 shadow-xl rounded-2xl overflow-hidden">
            <CardHeader className="border-b border-slate-100 dark:border-slate-800 flex flex-row items-center justify-between sticky top-0 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md z-10">
                <CardTitle className="text-xl font-bold bg-gradient-to-r from-indigo-500 to-purple-500 bg-clip-text text-transparent">
                    Structured Study Notes
                </CardTitle>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleCopy}
                        className="gap-2 h-9 border-slate-200 dark:border-slate-800"
                    >
                        {copied ? <Check size={16} /> : <Copy size={16} />}
                        {copied ? 'Copied' : 'Copy'}
                    </Button>
                    <Button
                        size="sm"
                        onClick={onDownloadPdf}
                        className="gap-2 h-9 bg-indigo-600 hover:bg-indigo-700 text-white"
                    >
                        <FileDown size={16} />
                        Export PDF
                    </Button>
                </div>
            </CardHeader>

            <CardContent className="p-8 prose dark:prose-invert max-w-none max-h-[700px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800">
                <ReactMarkdown
                    components={{
                        h1: ({ node, ...props }) => <h1 className="text-3xl font-black mb-6 text-slate-800 dark:text-slate-100" {...props} />,
                        h2: ({ node, ...props }) => <h2 className="text-2xl font-bold mt-8 mb-4 border-b-2 border-indigo-100 dark:border-indigo-900/30 pb-2 text-indigo-600 dark:text-indigo-400" {...props} />,
                        h3: ({ node, ...props }) => <h3 className="text-xl font-bold mt-6 mb-3 text-slate-700 dark:text-slate-200" {...props} />,
                        p: ({ node, ...props }) => <p className="text-slate-600 dark:text-slate-400 leading-relaxed mb-4" {...props} />,
                        ul: ({ node, ...props }) => <ul className="list-disc list-inside space-y-2 mb-6" {...props} />,
                        li: ({ node, ...props }) => <li className="text-slate-600 dark:text-slate-400" {...props} />,
                        strong: ({ node, ...props }) => <strong className="text-indigo-600 dark:text-indigo-400 font-bold" {...props} />,
                        blockquote: ({ node, ...props }) => (
                            <blockquote className="border-l-4 border-indigo-500 bg-indigo-50 dark:bg-indigo-900/10 p-4 rounded-r-lg italic my-6" {...props} />
                        ),
                    }}
                >
                    {notes}
                </ReactMarkdown>
            </CardContent>
        </Card>
    );
};

export default NotesPreview;
