import React, { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { studySessionApi } from '@/lib/api/studySession';
import ReactMarkdown from 'react-markdown';
import { videoApi, VideoResponseDTO } from '@/lib/api/video';
import { useToast } from '@/hooks/use-toast';
import {
    FileVideo,
    Youtube,
    Upload,
    CheckCircle2,
    Download,
    FileText,
    Sparkles,
    Play,
    Pause,
    Copy,
    BookOpen,
    Lightbulb,
    Clock,
    ChevronDown,
    ChevronUp,
    ChevronLeft,
    RefreshCw,
    ListChecks,
    History as HistoryIcon,
    PlusCircle,
    FileQuestion,
    SkipBack,
    SkipForward,
    Volume2,
    VolumeX,
    Maximize,
    Minimize2
} from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';

interface NoteSection {
    id: string;
    title: string;
    icon: React.ElementType;
    content: string;
    expanded: boolean;
}

interface ParsedNotes {
    title: string;
    sections: NoteSection[];
}

const parseNotes = (notesText: string | null | undefined, videoTitle: string): ParsedNotes => {
    if (!notesText || !notesText.trim()) {
        return {
            title: videoTitle || 'Video Notes',
            sections: [{
                id: 'notes',
                title: 'Notes',
                icon: FileText,
                content: 'No notes available yet.',
                expanded: true
            }]
        };
    }

    const sections: NoteSection[] = [];
    const lines = notesText.split('\n');
    let currentSection: Partial<NoteSection> | null = null;
    let currentContent: string[] = [];

    const getIconForSection = (title: string) => {
        const lower = title.toLowerCase();
        if (lower.includes('key') || lower.includes('point')) return Lightbulb;
        if (lower.includes('summary') || lower.includes('bullet')) return ListChecks;
        if (lower.includes('definition') || lower.includes('term')) return BookOpen;
        if (lower.includes('revision') || lower.includes('question')) return FileQuestion;
        return FileText;
    };

    for (const line of lines) {
        if (line.startsWith('# ')) {
            if (currentSection && currentSection.id) {
                sections.push({
                    ...currentSection,
                    content: currentContent.join('\n').trim()
                } as NoteSection);
            }
            currentSection = {
                id: 'title',
                title: line.replace('# ', '').trim(),
                icon: FileText,
                expanded: true
            };
            currentContent = [];
        } else if (line.startsWith('## ')) {
            if (currentSection && currentSection.id && currentSection.id !== 'title') {
                sections.push({
                    ...currentSection,
                    content: currentContent.join('\n').trim()
                } as NoteSection);
            }
            const title = line.replace('## ', '').trim();
            currentSection = {
                id: title.toLowerCase().replace(/\s+/g, '-'),
                title: title,
                icon: getIconForSection(title),
                expanded: true
            };
            currentContent = [];
        } else if (currentSection && line.trim()) {
            currentContent.push(line);
        }
    }

    if (currentSection && currentSection.id && currentSection.id !== 'title') {
        sections.push({
            ...currentSection,
            content: currentContent.join('\n').trim()
        } as NoteSection);
    }

    if (sections.length === 0 && notesText.trim()) {
        sections.push({
            id: 'notes',
            title: 'Notes',
            icon: FileText,
            content: notesText,
            expanded: true
        });
    }

    return {
        title: (currentSection && currentSection.id === 'title') ? currentSection.title : (videoTitle || 'Video Notes'),
        sections: sections.filter(s => s.id !== 'title')
    };
};

const VideoToNotes: React.FC = () => {
    const [youtubeUrl, setYoutubeUrl] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [processing, setProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [result, setResult] = useState<VideoResponseDTO | null>(null);
    const [notes, setNotes] = useState<ParsedNotes | null>(null);
    const [showInput, setShowInput] = useState(true);
    const [playbackSpeed, setPlaybackSpeed] = useState(1);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [volume, setVolume] = useState(1);
    const [isMuted, setIsMuted] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [videoQuality, setVideoQuality] = useState<string>('auto');
    const [showQualityMenu, setShowQualityMenu] = useState(false);
    const [youtubePlayer, setYoutubePlayer] = useState<any>(null);
    const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
    const [quizLoading, setQuizLoading] = useState(false);
    const [showQuiz, setShowQuiz] = useState(false);
    const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
    const [showResults, setShowResults] = useState(false);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [statusMessage, setStatusMessage] = useState('Orchestrating AI Analysis...');
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const sessionId = searchParams.get('sessionId');
    const videoContainerRef = useRef<HTMLDivElement>(null);

    interface QuizQuestion {
        id: number;
        question: string;
        options: string[];
        correctAnswer: string;
    }

    const parseQuiz = (quizText: string): QuizQuestion[] => {
        const questions: QuizQuestion[] = [];

        const stripMarkdown = (text: string) => {
            return text
                .replace(/\*\*/g, '')
                .replace(/\*/g, '')
                .replace(/##/g, '')
                .replace(/^#+\s*/g, '')
                .replace(/__/g, '')
                .replace(/_/g, '')
                .trim();
        };

        // More robust block splitting - split by anything that looks like a question number/start
        let blocks = quizText.split(/(?:\n|^)(?:Q?\d+[\.\)]|###\s*Question\s*\d+|Question\s*\d+[:\s])/i).filter(Boolean);

        if (blocks.length <= 1) {
            // Fallback: split by double newlines or lines starting with digits
            blocks = quizText.split(/\n\s*\n/).filter(Boolean);
        }

        let id = 1;
        for (const block of blocks) {
            if (!block.trim() || block.trim().length < 15) continue;

            const lines = block.trim().split('\n').map(l => l.trim()).filter(Boolean);
            let question = '';
            const options: string[] = [];
            let correctAnswerChar = '';
            let correctAnswerText = '';

            for (const line of lines) {
                const lowerLine = line.toLowerCase();
                const optionMatch = line.match(/^([A-D])[\.\)]\s*(.*)/i);

                if (optionMatch) {
                    let optText = stripMarkdown(optionMatch[2]);
                    // Aggressively strip annotations like (Correct), [Answer], - Correct Answer, etc.
                    optText = optText.replace(/\s*[\(\[\{]?(?:correct(?: answer)?|answer)[:\s]*[A-D]?[\)\]\}]?/i, '')
                                     .replace(/\s*-\s*(?:correct(?: answer)?|answer)/i, '')
                                     .replace(/[✔✅★\*]/g, '')
                                     .trim();
                    options.push(optText);
                } else if (lowerLine.includes('correct answer:') || lowerLine.includes('answer:') || lowerLine.includes('correct:')) {
                    const answerPart = line.split(':').slice(1).join(':').trim();
                    const letterMatch = answerPart.match(/(?:^|[\[\(\s])([A-D])(?:[\]\)\s\.\,:]|$)/i);
                    if (letterMatch) {
                        correctAnswerChar = letterMatch[1].toUpperCase();
                    }
                    correctAnswerText = stripMarkdown(answerPart.replace(/^[\[\(\s]*[A-D][\]\)\s\.\,:]*\s*/i, ''));
                } else if (!question && line.length > 5) {
                    question = stripMarkdown(line);
                }
            }

            // Decide which answer to use
            let finalAnswer = correctAnswerChar;
            if (!finalAnswer && correctAnswerText && options.length > 0) {
                // If we only have the text, find the matching letter
                const idx = options.findIndex(opt => opt.toLowerCase() === correctAnswerText.toLowerCase());
                if (idx !== -1) finalAnswer = String.fromCharCode(65 + idx);
            }

            if (question && options.length >= 2 && finalAnswer) {
                questions.push({ id: id++, question, options, correctAnswer: finalAnswer });
            }
        }

        return questions;
    };

    const handleGenerateQuiz = async () => {
        if (!result) return;
        setQuizLoading(true);
        try {
            const quizData = await videoApi.generateQuizFromContext(result?.notes || '', []);
            const parsed = parseQuiz(quizData);

            if (parsed.length === 0) {
                toast({ title: "Parsing Failed", description: "The AI response was in an unexpected format. Please try again.", variant: "destructive" });
                setQuizLoading(false);
                return;
            }

            setQuizQuestions(parsed);
            setSelectedAnswers({});
            setShowResults(false);
            setCurrentQuestionIndex(0);
            setShowQuiz(true);
            toast({ title: "Quiz Generated!", description: `${parsed.length} questions ready.` });
        } catch (err: any) {
            toast({ title: "Quiz Failed", description: err.response?.data?.message || "Could not generate quiz.", variant: "destructive" });
        } finally {
            setQuizLoading(false);
        }
    };

    const handleMoreQuestions = async () => {
        if (!result) return;
        setQuizLoading(true);
        try {
            // Pass existing questions to avoid duplicates
            const existingQuestions = quizQuestions.map(q => q.question);
            const quizData = await videoApi.generateQuizFromContext(result?.notes || '', existingQuestions);
            const newQuestions = parseQuiz(quizData);

            if (newQuestions.length === 0) {
                toast({ title: "Parsing Failed", description: "Could not add more questions. Please try again.", variant: "destructive" });
                setQuizLoading(false);
                return;
            }

            const currentCount = quizQuestions.length;
            const startId = currentCount > 0 ? Math.max(...quizQuestions.map(q => q.id)) + 1 : 1;
            const indexedQuestions = newQuestions.map((q, i) => ({ ...q, id: startId + i }));

            setQuizQuestions(prev => {
                const combined = [...prev, ...indexedQuestions];
                // Move to the newly added questions if the current page is finished
                if (currentQuestionIndex + 5 >= currentCount) {
                    setCurrentQuestionIndex(currentCount);
                }
                return combined;
            });

            setShowResults(false);
            toast({ title: "More Questions!", description: `${newQuestions.length} more questions added.` });
        } catch (err: any) {
            toast({ title: "Failed", description: "Could not generate more questions.", variant: "destructive" });
        } finally {
            setQuizLoading(false);
        }
    };
    const videoElementRef = useRef<HTMLVideoElement>(null);
    const youtubePlayerRef = useRef<any>(null);
    const notesRef = useRef<HTMLDivElement>(null);

    const { toast } = useToast();

    const qualities = [
        { label: 'Auto', value: 'auto' },
        { label: '1080p', value: 'hd1080' },
        { label: '720p', value: 'hd720' },
        { label: '480p', value: 'large' },
        { label: '360p', value: 'medium' },
        { label: '240p', value: 'small' },
    ];

    const changeVideoQuality = (quality: string) => {
        const ytPlayer = youtubePlayerRef.current;
        if (ytPlayer && ytPlayer.setPlaybackQualityRange) {
            ytPlayer.setPlaybackQualityRange(quality, quality);
        } else if (ytPlayer && ytPlayer.setPlaybackQuality) {
            ytPlayer.setPlaybackQuality(quality);
        }
        setVideoQuality(quality);
        setShowQualityMenu(false);
    };

    const toggleFullscreen = async () => {
        const container = videoContainerRef.current;
        if (!container) return;

        try {
            if (!document.fullscreenElement) {
                await container.requestFullscreen();
                setIsFullscreen(true);
            } else {
                await document.exitFullscreen();
                setIsFullscreen(false);
            }
        } catch (err) {
            console.error('Fullscreen error:', err);
        }
    };

    // Listen for fullscreen changes
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    // Sync youtube player with ref
    useEffect(() => {
        if (youtubePlayer) {
            youtubePlayerRef.current = youtubePlayer;
        }
    }, [youtubePlayer]);

    const onDrop = useCallback((acceptedFiles: File[]) => {
        if (acceptedFiles.length > 0) {
            setFile(acceptedFiles[0]);
            setYoutubeUrl('');
        }
    }, []);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'video/*': ['.mp4', '.mkv', '.avi', '.mov'],
            'audio/*': ['.mp3', '.wav', '.m4a', '.aac']
        },
        multiple: false
    });

    useEffect(() => {
        if (sessionId) {
            fetchSession(sessionId);
        }
    }, [sessionId]);

    const fetchSession = async (id: string) => {
        try {
            const session = await studySessionApi.getById(id);
            if (session.youtubeUrl) {
                setYoutubeUrl(session.youtubeUrl);
                
                // Set result even if notes are missing to transition UI
                const mockResult: VideoResponseDTO = {
                    id: Number(id),
                    originalName: session.subject,
                    originalUrl: session.youtubeUrl,
                    transcript: session.transcript || '',
                    notes: session.notes || '',
                    videoPath: session.videoUrl || '',
                    pdfUrl: session.pdfPath || '',
                    noteId: String(id),
                    createdAt: session.createdAt
                };
                setResult(mockResult);
                setShowInput(false);
            }
        } catch (err) {
            toast({ title: "Session Error", description: "Could not load session data.", variant: "destructive" });
        }
    };

    const updateSession = async () => {
        if (!sessionId || !result) return;
        try {
            await studySessionApi.update(sessionId, {
                videoUrl: result.originalUrl,
                transcript: result.transcript,
                notes: result.notes,
                quiz: quizQuestions,
                pdfPath: result.pdfUrl
            });
        } catch (err) {
            console.error("Failed to update session:", err);
        }
    };

    useEffect(() => {
        if (result && notes) {
            updateSession();
        }
    }, [result, notes, quizQuestions]);

    // Auto-trigger processing if notes are missing
    useEffect(() => {
        const shouldProcess = result && !result.notes && !processing && !showInput && (youtubeUrl || file);
        if (shouldProcess) {
            console.log("Auto-triggering AI processing for session...");
            handleProcess();
        }
    }, [result, processing, showInput, youtubeUrl, file]);

    useEffect(() => {
        if (result && !processing) {
            const parsed = parseNotes(result.notes || '', result.originalName || '');
            setNotes(parsed);
            if (notesRef.current) {
                notesRef.current.scrollIntoView({ behavior: 'smooth' });
            }
        }
    }, [result, processing]);

    useEffect(() => {
        const videoUrl = result?.originalUrl;
        const currentYoutubeId = videoUrl ? getYouTubeId(videoUrl) : null;
        if (!currentYoutubeId) return;

        const initPlayer = () => {
            if (youtubePlayerRef.current) return;
            new (window as any).YT.Player('youtube-player-container', {
                videoId: currentYoutubeId,
                width: '100%',
                height: '100%',
                playerVars: {
                    autoplay: 0,
                    controls: 0,
                    rel: 0,
                    modestbranding: 1,
                    origin: window.location.origin
                },
                events: {
                    onReady: (event: any) => {
                        youtubePlayerRef.current = event.target;
                        setYoutubePlayer(event.target);
                        setDuration(event.target.getDuration());
                    },
                    onStateChange: (event: any) => {
                        setIsPlaying(event.data === (window as any).YT.PlayerState.PLAYING);
                    }
                }
            });
        };

        if ((window as any).YT && (window as any).YT.Player) {
            initPlayer();
        } else {
            const tag = document.createElement('script');
            tag.src = 'https://www.youtube.com/iframe_api';
            const firstScriptTag = document.getElementsByTagName('script')[0];
            firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
            (window as any).onYouTubeIframeAPIReady = initPlayer;
        }

        return () => {
            if ((window as any).onYouTubeIframeAPIReady) {
                delete (window as any).onYouTubeIframeAPIReady;
            }
        };
    }, [result]);

    useEffect(() => {
        if (!youtubePlayer) return;
        const interval = setInterval(() => {
            if (youtubePlayer && youtubePlayer.getCurrentTime) {
                setCurrentTime(youtubePlayer.getCurrentTime());
            }
        }, 1000);
        return () => clearInterval(interval);
    }, [youtubePlayer]);

    const skipForward = () => {
        console.log("Skip forward clicked, player:", youtubePlayerRef.current);
        const videoEl = videoElementRef.current;
        const ytPlayer = youtubePlayerRef.current;

        if (videoEl) {
            videoEl.currentTime = Math.min(videoEl.currentTime + 10, duration);
        } else if (ytPlayer && ytPlayer.seekTo) {
            const currentTime = ytPlayer.getCurrentTime();
            ytPlayer.seekTo(currentTime + 10, true);
        }
    };

    const skipBackward = () => {
        console.log("Skip backward clicked, player:", youtubePlayerRef.current);
        const videoEl = videoElementRef.current;
        const ytPlayer = youtubePlayerRef.current;

        if (videoEl) {
            videoEl.currentTime = Math.max(videoEl.currentTime - 10, 0);
        } else if (ytPlayer && ytPlayer.seekTo) {
            const currentTime = ytPlayer.getCurrentTime();
            ytPlayer.seekTo(currentTime - 10, true);
        }
    };

    const togglePlay = () => {
        console.log("Toggle play clicked, isPlaying:", isPlaying, "player:", youtubePlayerRef.current);
        const videoEl = videoElementRef.current;
        const ytPlayer = youtubePlayerRef.current;

        if (videoEl) {
            if (isPlaying) videoEl.pause();
            else videoEl.play();
        } else if (ytPlayer) {
            if (isPlaying) ytPlayer.pauseVideo();
            else ytPlayer.playVideo();
        }
    };

    const handleVolumeChange = (val: number[]) => {
        console.log("Volume change:", val);
        const newVolume = val[0] / 100;
        setVolume(newVolume);

        const videoEl = videoElementRef.current;
        const ytPlayer = youtubePlayerRef.current;

        if (videoEl) videoEl.volume = newVolume;
        if (ytPlayer && ytPlayer.setVolume) ytPlayer.setVolume(newVolume * 100);
        if (newVolume > 0) setIsMuted(false);
    };

    const toggleMute = () => {
        console.log("Toggle mute clicked");
        const videoEl = videoElementRef.current;
        const ytPlayer = youtubePlayerRef.current;

        if (videoEl) videoEl.muted = !isMuted;
        if (ytPlayer) isMuted ? ytPlayer.unMute() : ytPlayer.mute();
        setIsMuted(!isMuted);
    };

    const handleSpeedChange = (speed: number) => {
        console.log("Speed change:", speed, "player:", youtubePlayerRef.current);
        setPlaybackSpeed(speed);

        const videoEl = videoElementRef.current;
        const ytPlayer = youtubePlayerRef.current;

        if (videoEl) videoEl.playbackRate = speed;
        if (ytPlayer && ytPlayer.setPlaybackRate) ytPlayer.setPlaybackRate(speed);
    };

    const handleProcess = async () => {
        if (!file && !youtubeUrl) {
            toast({ title: "Input Required", description: "Please provide a YouTube URL or upload a file.", variant: "destructive" });
            return;
        }
        setProcessing(true);
        setStatusMessage('Orchestrating AI Analysis...');
        setProgress(0);
        setShowInput(false);
        setNotes(null);
        try {
            const data = await videoApi.processVideo(youtubeUrl || null, file || null, (p) => setProgress(p));
            setResult(data);
            setStatusMessage('Deconstructing Video Content...');
            const parsed = parseNotes(data.notes || '', data.originalName || '');
            setNotes(parsed);
            toast({ title: "Success!", description: "Your video has been processed and notes generated." });
        } catch (err: any) {
            console.error(err);
            toast({ title: "Processing Failed", description: err.response?.data?.message || "Something went wrong.", variant: "destructive" });
            setShowInput(true);
        } finally {
            setProcessing(false);
        }
    };

    const handleDownloadPdf = async () => {
        if (!result) return;
        try {
            const data = await videoApi.generatePdfFromContext(result?.notes || '');
            const blob = new Blob([data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `StudyNotes_${result.id}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode?.removeChild(link);
        } catch (err) {
            toast({ title: "Download Failed", description: "Could not download the PDF.", variant: "destructive" });
        }
    };

    const handleCopyNotes = () => {
        if (!notes) return;
        const text = notes.sections.map(s => `${s.title}\n${s.content}`).join('\n\n');
        navigator.clipboard.writeText(text);
        toast({ title: "Copied!", description: "Notes copied to clipboard." });
    };

    const toggleSection = (sectionId: string) => {
        if (!notes) return;
        setNotes({ ...notes, sections: notes.sections.map(s => s.id === sectionId ? { ...s, expanded: !s.expanded } : s) });
    };

    const getYouTubeId = (url: string) => {
        const match = url.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
        return match ? match[1] : null;
    };

    const videoSource = result?.originalUrl || (file ? URL.createObjectURL(file) : null);
    const youtubeId = result?.originalUrl ? getYouTubeId(result.originalUrl) : null;

    return (
        <AppLayout>
            <div className="flex flex-col study-flow-page">

                <div className="max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-10 pt-4 sm:pt-6 lg:pt-10 pb-0">
                    <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-4 w-full sm:w-auto">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => navigate('/sessions')}
                                className="hover:bg-primary/10 text-muted-foreground hover:text-primary rounded-xl transition-all"
                            >
                                <ChevronLeft className="w-6 h-6" />
                            </Button>
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center shadow-lg shadow-primary/20 shrink-0">
                                    <Sparkles className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-foreground font-bold text-2xl tracking-tight">AI Video Notes</h1>
                                    <p className="text-muted-foreground text-sm font-medium">Process videos into interactive study sessions</p>
                                </div>
                            </div>
                        </div>
                        {notes && (
                            <div className="flex items-center gap-1 sm:gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0 scrollbar-hide">

                                <Button variant="ghost" size="sm" onClick={handleCopyNotes} className="text-muted-foreground hover:text-foreground text-xs whitespace-nowrap px-2 sm:px-3">
                                    <Copy className="w-4 h-4 sm:w-3 sm:h-3 sm:mr-1.5" /><span className="hidden sm:inline">Copy</span>
                                </Button>
                                <Button variant="ghost" size="sm" onClick={handleDownloadPdf} className="text-muted-foreground hover:text-foreground text-xs whitespace-nowrap px-2 sm:px-3">
                                    <Download className="w-4 h-4 sm:w-3 sm:h-3 sm:mr-1.5" /><span className="hidden sm:inline">PDF</span>
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => navigate('/sessions')}
                                    className="bg-primary/5 border-primary/20 text-primary hover:bg-primary/10 text-xs whitespace-nowrap px-2 sm:px-3"
                                >
                                    <HistoryIcon className="w-4 h-4 sm:w-3 sm:h-3 sm:mr-1.5" /> <span className="hidden sm:inline">Sessions</span>
                                </Button>
                            </div>
                        )}
                    </motion.div>
                </div>

                <div className="flex-1 flex flex-col xl:flex-row max-w-[1400px] mx-auto w-full gap-6 lg:gap-8 p-4 sm:p-6 lg:p-10">
                    <div className="w-full xl:w-1/2 space-y-6">

                        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
                            <div className="relative rounded-3xl overflow-hidden glass-strong border border-border/50 shadow-2xl shadow-primary/5">
                                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-accent/5 pointer-events-none" />

                                {showInput && !result ? (
                                    <div className="p-8 space-y-8">
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-2 text-foreground font-semibold">
                                                <Youtube className="w-5 h-5 text-red-500" /><span>YouTube URL</span>
                                            </div>
                                            <Input value={youtubeUrl} onChange={(e) => { setYoutubeUrl(e.target.value); if (e.target.value) setFile(null); }}
                                                placeholder="Paste YouTube link here..." className="bg-background/50 border-border text-foreground placeholder:text-muted-foreground/40 h-14 rounded-2xl focus:ring-primary/50" />
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="h-px flex-1 bg-border/50" /><span className="text-muted-foreground/40 text-xs font-bold uppercase tracking-widest">OR</span><div className="h-px flex-1 bg-border/50" />
                                        </div>
                                        <div {...getRootProps()} className={`border-2 border-dashed rounded-3xl p-10 transition-all cursor-pointer text-center ${isDragActive ? 'border-primary bg-primary/10' : 'border-border/50 hover:border-primary/50 hover:bg-muted/50'} ${file ? 'border-green-500/50 bg-green-500/5' : ''}`}>
                                            <input {...getInputProps()} />
                                            <div className="flex flex-col items-center gap-4">
                                                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-2">
                                                    {file ? <CheckCircle2 className="w-8 h-8 text-green-500" /> : <Upload className="w-8 h-8 text-primary" />}
                                                </div>
                                                <div>
                                                    <p className="text-foreground font-bold text-lg">{file ? file.name : (isDragActive ? 'Drop it here!' : 'Upload Video or Audio')}</p>
                                                    <p className="text-muted-foreground text-sm mt-1">MP4, MKV, MP3, WAV supported</p>
                                                </div>
                                            </div>
                                        </div>
                                        <Button onClick={handleProcess} disabled={!file && !youtubeUrl}
                                            className="w-full h-14 gradient-primary hover:opacity-90 text-white font-bold text-lg rounded-2xl shadow-xl shadow-primary/20 transition-all active:scale-[0.98]">
                                            <Sparkles className="w-5 h-5 mr-3" />Generate AI Study Notes
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="p-0">
                                        <div ref={videoContainerRef} className="relative aspect-video w-full bg-black rounded-t-3xl overflow-hidden group shadow-inner">
                                            {youtubeId ? (
                                                <div id="youtube-player-container" className="w-full h-full absolute inset-0"></div>
                                            ) : videoSource ? (
                                                <video ref={videoElementRef} src={videoSource} className="w-full h-full object-contain"
                                                    onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                                                    onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                                                    onPlay={() => setIsPlaying(true)}
                                                    onPause={() => setIsPlaying(false)}
                                                    onEnded={() => setIsPlaying(false)} />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-muted-foreground/20"><FileVideo className="w-20 h-20" /></div>
                                            )}

                                            {/* Fullscreen Button */}
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={toggleFullscreen}
                                                className="absolute top-4 right-4 text-white/70 hover:text-white hover:bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity z-10 backdrop-blur-md bg-black/20"
                                            >
                                                {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                                            </Button>
                                        </div>

                                        <div className="p-6 space-y-6 bg-background/50 backdrop-blur-md rounded-b-3xl">
                                            <div className="space-y-4">
                                                <Slider value={[currentTime]} max={duration || 100} step={1} className="cursor-pointer"
                                                    onValueChange={(val) => {
                                                        const time = val[0];
                                                        const videoEl = videoElementRef.current;
                                                        const ytPlayer = youtubePlayerRef.current;
                                                        if (videoEl) videoEl.currentTime = time;
                                                        if (ytPlayer && ytPlayer.seekTo) ytPlayer.seekTo(time, true);
                                                        setCurrentTime(time);
                                                    }} />
                                                <div className="flex justify-between text-muted-foreground font-mono text-xs">
                                                    <span>{Math.floor(currentTime / 60)}:{Math.floor(currentTime % 60).toString().padStart(2, '0')}</span>
                                                    <span>{Math.floor(duration / 60)}:{Math.floor(duration % 60).toString().padStart(2, '0')}</span>
                                                </div>
                                            </div>

                                            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                                                <div className="flex items-center justify-center gap-1 bg-muted/30 p-1 rounded-xl w-full sm:w-auto">
                                                    <Button variant="ghost" size="icon" onClick={skipBackward} className="text-foreground hover:bg-primary/10 hover:text-primary rounded-lg transition-colors">
                                                        <SkipBack className="w-5 h-5" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" onClick={togglePlay} className="text-foreground hover:bg-primary/10 hover:text-primary rounded-lg transition-colors">
                                                        {isPlaying ? <Pause className="w-7 h-7" /> : <Play className="w-7 h-7" />}
                                                    </Button>
                                                    <Button variant="ghost" size="icon" onClick={skipForward} className="text-foreground hover:bg-primary/10 hover:text-primary rounded-lg transition-colors">
                                                        <SkipForward className="w-5 h-5" />
                                                    </Button>
                                                </div>

                                                <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-6 w-full sm:w-auto">
                                                    <div className="flex items-center gap-2 sm:gap-3">
                                                        <Button variant="ghost" size="icon" onClick={toggleMute} className="text-muted-foreground hover:text-foreground">
                                                            {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                                                        </Button>
                                                        <Slider value={[isMuted ? 0 : volume * 100]} max={100} step={1} className="w-16 sm:w-24 cursor-pointer" onValueChange={handleVolumeChange} />
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        {/* Quality Selector */}
                                                        <div className="relative">
                                                            <Button
                                                                variant="secondary"
                                                                size="sm"
                                                                onClick={() => setShowQualityMenu(!showQualityMenu)}
                                                                className="text-muted-foreground hover:text-foreground text-[10px] sm:text-xs h-8 px-2 sm:px-3 rounded-lg bg-muted/50 border-0"
                                                            >
                                                                {videoQuality === 'auto' ? 'Auto' : videoQuality}
                                                                <ChevronDown className="w-3 h-3 ml-1 sm:ml-2" />
                                                            </Button>
                                                            {showQualityMenu && (
                                                                <div className="absolute bottom-full mb-3 right-0 glass-strong rounded-2xl shadow-2xl py-2 min-w-[120px] z-50 overflow-hidden border border-border/50">
                                                                    {qualities.map((q) => (
                                                                        <button
                                                                            key={q.value}
                                                                            onClick={() => changeVideoQuality(q.value)}
                                                                            className={`w-full text-left px-4 py-2 text-xs hover:bg-primary/10 transition-colors ${videoQuality === q.value ? 'text-primary font-bold' : 'text-foreground/70'}`}
                                                                        >
                                                                            {q.label}
                                                                        </button>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="hidden md:flex flex-wrap items-center gap-1 bg-muted/50 p-1 rounded-xl">
                                                            {[0.75, 1, 1.25, 1.5, 2].map((speed) => (
                                                                <Button
                                                                    key={speed}
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => handleSpeedChange(speed)}
                                                                    className={`text-[10px] px-2 h-7 rounded-lg transition-all ${playbackSpeed === speed ? 'bg-primary text-white shadow-md' : 'text-muted-foreground hover:text-foreground hover:bg-primary/5'}`}
                                                                >
                                                                    {speed}x
                                                                </Button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="p-6 pt-0 flex flex-col sm:flex-row gap-4">
                                            <Button onClick={handleDownloadPdf} variant="outline" className="flex-1 h-12 border-border/50 hover:bg-muted font-semibold rounded-2xl whitespace-nowrap">
                                                <Download className="w-4 h-4 mr-2" />PDF Report
                                            </Button>
                                            <Button
                                                onClick={handleGenerateQuiz}
                                                disabled={quizLoading}
                                                className="flex-1 h-12 bg-green-600 hover:bg-green-500 text-white font-semibold rounded-2xl shadow-lg shadow-green-500/10 whitespace-nowrap"
                                            >
                                                {quizLoading ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                                                {quizLoading ? 'Generating...' : 'Start Knowledge Quiz'}
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => { setShowInput(true); setResult(null); setNotes(null); setQuizQuestions([]); setShowQuiz(false); setShowResults(false); setSelectedAnswers({}); }}
                                                className="h-12 w-full sm:w-12 shrink-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-2xl"
                                            >
                                                <RefreshCw className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </div>

                    <motion.div ref={notesRef} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="w-full xl:w-1/2">
                        <div className="sticky top-24">
                            {processing ? (
                                <div className="rounded-3xl glass-strong border border-border/50 p-12 min-h-[500px] flex flex-col items-center justify-center text-center">
                                    <div className="relative w-40 h-40 mb-10">
                                        <motion.div animate={{ rotate: 360 }} transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                                            className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-primary" />
                                        <motion.div animate={{ rotate: -360 }} transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
                                            className="absolute inset-3 rounded-full border-[3px] border-transparent border-b-accent" />
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <div className="w-20 h-20 rounded-3xl gradient-primary flex items-center justify-center shadow-2xl shadow-primary/20">
                                                <Sparkles className="w-10 h-10 text-white animate-pulse" />
                                            </div>
                                        </div>
                                    </div>
                                    <h3 className="text-foreground text-2xl font-bold mb-3 tracking-tight">{statusMessage}</h3>
                                    <p className="text-muted-foreground max-w-sm mb-10 leading-relaxed font-medium">Sit back while our advanced AI models deconstruct the video and synthesize structured learning assets for you.</p>
                                    <div className="w-full max-w-sm space-y-4">
                                        <Progress value={progress} className="h-3 bg-muted/40 rounded-full overflow-hidden" indicatorClassName="gradient-primary" />
                                        <div className="flex justify-between items-center text-sm font-bold text-primary">
                                            <span>{progress < 100 ? 'Uploading Intelligence' : 'Analyzing Content (This might take a few minutes)'}</span>
                                            <span>{progress}%</span>
                                        </div>
                                    </div>
                                </div>
                            ) : notes ? (
                                <div className="rounded-[2.5rem] premium-card overflow-hidden shadow-2xl">
                                    <div className="p-8 border-b border-border/50 bg-muted/5 relative overflow-hidden">
                                        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-[100px] -mr-48 -mt-48" />
                                        <div className="absolute bottom-0 left-0 w-64 h-64 bg-accent/5 rounded-full blur-[80px] -ml-32 -mb-32" />
                                        
                                        <div className="flex flex-col gap-6 relative z-10">
                                            <div className="space-y-1">
                                                <h2 className="text-4xl font-black text-foreground tracking-tight leading-tight">{notes.title}</h2>
                                                <p className="text-muted-foreground text-sm font-medium opacity-70">Synthesized from video content with high-fidelity deconstruction</p>
                                            </div>
                                            
                                            <div className="flex flex-col sm:flex-row gap-2 p-1.5 bg-background/40 backdrop-blur-xl rounded-[1.25rem] w-full sm:w-fit border border-border/40 shadow-inner">
                                                <Button
                                                    onClick={() => setShowQuiz(false)}
                                                    variant={!showQuiz ? "default" : "ghost"}
                                                    className={`flex-1 sm:flex-none h-11 px-8 rounded-xl transition-all font-bold ${!showQuiz ? "bg-primary text-white shadow-xl shadow-primary/30" : "text-muted-foreground hover:text-foreground hover:bg-muted/30"}`}
                                                >
                                                    <FileText className="w-4 h-4 mr-2" />Structured Notes
                                                </Button>
                                                <Button
                                                    onClick={() => setShowQuiz(true)}
                                                    variant={showQuiz ? "default" : "ghost"}
                                                    className={`flex-1 sm:flex-none h-11 px-8 rounded-xl transition-all font-bold ${showQuiz ? "bg-green-600 text-white shadow-xl shadow-green-500/30" : "text-muted-foreground hover:text-foreground hover:bg-muted/30"}`}
                                                >
                                                    <Sparkles className="w-4 h-4 mr-2" />Dynamic Quiz
                                                </Button>
                                            </div>
                                        </div>
                                    </div>

                                    {!showQuiz ? (
                                        <div className="p-6 space-y-6 max-h-[calc(100vh-350px)] overflow-y-auto custom-scrollbar">
                                            {notes.sections.map((section, index) => (
                                                <motion.div key={section.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.08, type: "spring", stiffness: 100 }}
                                                    className={`rounded-[2rem] border transition-all duration-500 overflow-hidden ${section.expanded ? 'bg-primary/[0.03] border-primary/30 shadow-2xl shadow-primary/5 ring-1 ring-primary/10' : 'bg-muted/5 border-border/20 hover:border-primary/20 hover:bg-muted/10'}`}>
                                                    <div onClick={() => toggleSection(section.id)} className="w-full p-6 flex items-center justify-between text-left group cursor-pointer">
                                                        <div className="flex items-center gap-5">
                                                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-xl ${section.expanded ? 'bg-gradient-to-br from-primary to-accent shadow-primary/40 rotate-[10deg] scale-110' : 'bg-muted/50 group-hover:bg-primary/10 group-hover:scale-105'}`}>
                                                                <section.icon className={`w-7 h-7 transition-all duration-500 ${section.expanded ? 'text-white' : 'text-muted-foreground/60 group-hover:text-primary group-hover:rotate-12'}`} />
                                                            </div>
                                                            <div className="space-y-1">
                                                                <span className={`font-black tracking-tighter block transition-all duration-500 ${section.expanded ? 'text-foreground text-2xl' : 'text-foreground/70 text-xl group-hover:text-foreground capitalize'}`}>{section.title}</span>
                                                                {!section.expanded && <span className="text-[10px] text-primary/40 uppercase tracking-[0.3em] font-black opacity-0 group-hover:opacity-100 transition-all duration-500 transform translate-x-1">Expand Insights</span>}
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-4">
                                                            {section.expanded && (
                                                                <Button 
                                                                    variant="ghost" 
                                                                    size="icon" 
                                                                    onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(section.content); toast({ title: "Section Copied", description: `Copied ${section.title} to clipboard.` }); }}
                                                                    className="h-10 w-10 rounded-xl bg-primary/5 hover:bg-primary/20 text-primary opacity-50 hover:opacity-100 transition-all"
                                                                >
                                                                    <Copy className="w-4 h-4" />
                                                                </Button>
                                                            )}
                                                            <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-700 ${section.expanded ? 'bg-primary/10 rotate-[540deg]' : 'bg-muted/20 group-hover:bg-primary/10 group-hover:rotate-90'}`}>
                                                                <ChevronDown className={`w-5 h-5 ${section.expanded ? 'text-primary' : 'text-muted-foreground/40 group-hover:text-primary'}`} />
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <AnimatePresence>
                                                        {section.expanded && (
                                                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.5, ease: "circOut" }} className="overflow-hidden">
                                                                <div className="px-8 pb-10 pt-2">
                                                                    <div className="h-px w-full bg-gradient-to-r from-primary/30 to-transparent mb-8" />
                                                                    <div className="prose prose-slate dark:prose-invert max-w-none text-foreground/85 text-lg leading-[1.8] font-medium selection:bg-primary/30">
                                                                        <ReactMarkdown
                                                                            components={{
                                                                                h1: ({ node, ...props }) => <h1 className="text-3xl font-black text-foreground mt-10 mb-6 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent" {...props} />,
                                                                                h2: ({ node, ...props }) => <h2 className="text-2xl font-black text-primary mt-8 mb-5 border-l-4 border-primary pl-4" {...props} />,
                                                                                h3: ({ node, ...props }) => <h3 className="text-xl font-bold text-foreground mt-6 mb-4 flex items-center gap-2"> <CheckCircle2 className="w-5 h-5 text-primary" /> {props.children}</h3>,
                                                                                p: ({ node, ...props }) => <p className="mb-6 opacity-80" {...props} />,
                                                                                ul: ({ node, ...props }) => <ul className="list-none mb-8 space-y-4" {...props} />,
                                                                                ol: ({ node, ...props }) => <ol className="list-decimal ml-8 mb-8 space-y-4 text-primary font-bold" {...props} />,
                                                                                li: ({ node, ...props }) => (
                                                                                    <li className="text-foreground/80 flex items-start gap-3">
                                                                                        <span className="w-2 h-2 rounded-full bg-primary mt-3 shrink-0 shadow-[0_0_10px_rgba(var(--primary),0.5)]" />
                                                                                        <span className="flex-1">{props.children}</span>
                                                                                    </li>
                                                                                ),
                                                                                strong: ({ node, ...props }) => <strong className="text-primary font-black underline decoration-primary/20 underline-offset-4" {...props} />,
                                                                                blockquote: ({ node, ...props }) => (
                                                                                    <blockquote className="border-l-[6px] border-primary/40 pl-6 py-4 italic bg-primary/[0.03] rounded-2xl mb-8 relative">
                                                                                        <div className="absolute top-0 left-0 w-8 h-8 opacity-10"><Sparkles className="w-full h-full text-primary" /></div>
                                                                                        {props.children}
                                                                                    </blockquote>
                                                                                ),
                                                                            }}
                                                                        >
                                                                            {section.content}
                                                                        </ReactMarkdown>
                                                                    </div>
                                                                </div>
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                </motion.div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-6 max-h-[calc(100vh-350px)] overflow-y-auto custom-scrollbar">
                                            {quizQuestions.length > 0 ? (
                                                <div className="space-y-6">
                                                    {/* Progress */}
                                                    <div className="flex justify-between items-center text-sm font-bold bg-muted/20 p-4 rounded-xl border border-border/30 mb-6">
                                                        <span className="text-muted-foreground uppercase tracking-widest">Question {currentQuestionIndex + 1} - {Math.min(currentQuestionIndex + 5, quizQuestions.length)} <span className="text-primary/40">/ {quizQuestions.length}</span></span>
                                                        <span className="px-3 py-1 rounded-full bg-primary/10 text-primary">{Object.keys(selectedAnswers).length} Answered</span>
                                                    </div>

                                                    {/* Questions */}
                                                    {quizQuestions.slice(currentQuestionIndex, currentQuestionIndex + 5).map((q, idx) => {
                                                        const actualIdx = currentQuestionIndex + idx;
                                                        const isAnswered = selectedAnswers[q.id] !== undefined;
                                                        const isCorrect = showResults && selectedAnswers[q.id]?.toUpperCase() === q.correctAnswer.toUpperCase();
                                                        const isWrong = showResults && selectedAnswers[q.id]?.toUpperCase() !== q.correctAnswer.toUpperCase();

                                                        return (
                                                            <div key={q.id} className={`p-6 rounded-2xl border transition-all ${isCorrect ? 'bg-green-500/10 border-green-500 shadow-lg shadow-green-500/10' : isWrong ? 'bg-destructive/5 border-destructive shadow-lg shadow-destructive/10' : 'bg-muted/10 border-border/50 hover:border-primary/30'}`}>
                                                                <p className="text-foreground text-lg font-bold mb-5 flex gap-3">
                                                                    <span className="text-primary font-mono">{actualIdx + 1}.</span>
                                                                    {q.question}
                                                                </p>
                                                                <div className="grid grid-cols-1 gap-3">
                                                                    {q.options.map((option, optIdx) => {
                                                                        const optionLetter = String.fromCharCode(65 + optIdx);
                                                                        const isSelected = selectedAnswers[q.id] === optionLetter;
                                                                        const isCorrectOption = showResults && optionLetter.toUpperCase() === q.correctAnswer.toUpperCase();

                                                                        return (
                                                                            <button
                                                                                key={optIdx}
                                                                                onClick={() => !showResults && setSelectedAnswers({ ...selectedAnswers, [q.id]: optionLetter })}
                                                                                disabled={showResults}
                                                                                className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center gap-4 ${isSelected && !showResults ? 'border-primary bg-primary/10 text-foreground font-bold shadow-md shadow-primary/10' :
                                                                                    isSelected && isCorrect ? 'border-green-500 bg-green-500/20 text-green-700 dark:text-green-300 font-bold' :
                                                                                        isSelected && isWrong ? 'border-destructive bg-destructive/10 text-destructive font-bold' :
                                                                                            isCorrectOption && showResults ? 'border-green-500 bg-green-500/20 text-green-700 dark:text-green-300 font-bold' :
                                                                                                'border-border/30 hover:border-primary/30 hover:bg-muted/30 text-foreground/70'
                                                                                    }`}
                                                                            >
                                                                                <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold transition-colors ${isSelected ? 'bg-primary text-white' : 'bg-muted/50 text-muted-foreground'}`}>
                                                                                    {optionLetter}
                                                                                </span>
                                                                                <span className="flex-1">{option}</span>
                                                                                {isCorrectOption && showResults && <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />}
                                                                            </button>
                                                                        );
                                                                    })}
                                                                </div>
                                                                {showResults && isAnswered && (
                                                                    <motion.div initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className={`mt-5 p-3 rounded-xl text-sm font-bold text-center ${isCorrect ? 'bg-green-500/20 text-green-600 dark:text-green-400' : 'bg-destructive/10 text-destructive'}`}>
                                                                        {isCorrect ? 'Brilliant! You mastered this concept.' : `Not quite. The correct concept was ${q.correctAnswer}.`}
                                                                    </motion.div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}

                                                    {/* Navigation */}
                                                    <div className="flex flex-col sm:flex-row flex-wrap gap-4 pt-6 border-t border-border/50">
                                                        {currentQuestionIndex > 0 && (
                                                            <Button onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 5))} variant="outline" className="h-12 w-full sm:w-auto px-8 border-border/50 hover:bg-muted font-bold rounded-xl whitespace-nowrap">
                                                                Previous
                                                            </Button>
                                                        )}
                                                        {currentQuestionIndex + 5 < quizQuestions.length ? (
                                                            <Button onClick={() => setCurrentQuestionIndex(currentQuestionIndex + 5)} className="flex-1 min-w-[140px] h-12 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl shadow-lg shadow-primary/20 whitespace-nowrap">
                                                                Next Page
                                                            </Button>
                                                        ) : null}
                                                        {!showResults ? (
                                                            <Button onClick={() => setShowResults(true)} className="flex-1 min-w-[140px] h-12 bg-primary hover:bg-primary/90 text-white font-bold rounded-xl shadow-lg shadow-primary/20 whitespace-nowrap">
                                                                Verify Knowledge
                                                            </Button>
                                                        ) : (
                                                            <Button onClick={() => { setShowResults(false); setSelectedAnswers({}); setCurrentQuestionIndex(0); }} className="flex-1 min-w-[140px] h-12 bg-accent hover:bg-accent/90 text-white font-bold rounded-xl shadow-lg shadow-accent/20 whitespace-nowrap">
                                                                Restart Session
                                                            </Button>
                                                        )}
                                                    </div>

                                                    {/* More Questions */}
                                                    <Button onClick={handleMoreQuestions} disabled={quizLoading} variant="ghost" className="w-full h-12 border-2 border-dashed border-border/50 hover:border-primary/50 text-muted-foreground hover:text-primary transition-all rounded-xl font-bold">
                                                        {quizLoading ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <PlusCircle className="w-4 h-4 mr-2" />}
                                                        {quizLoading ? 'Generating Intelligence...' : 'Generate 5 More Questions'}
                                                    </Button>
                                                </div>
                                            ) : (
                                                <div className="text-center py-20 bg-muted/5 rounded-3xl border-2 border-dashed border-border/50">
                                                    <div className="w-20 h-20 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-6">
                                                        <Sparkles className="w-10 h-10 text-green-500" />
                                                    </div>
                                                    <h3 className="text-foreground text-2xl font-bold mb-3 tracking-tight">Knowledge Check</h3>
                                                    <p className="text-muted-foreground max-w-xs mx-auto mb-8 font-medium leading-relaxed">Let our AI challenge your understanding of this video with a dynamically generated quiz.</p>
                                                    <Button
                                                        onClick={handleGenerateQuiz}
                                                        disabled={quizLoading}
                                                        className="h-14 px-10 bg-green-600 hover:bg-green-500 text-white font-bold rounded-2xl shadow-xl shadow-green-500/30 transition-all active:scale-[0.98]"
                                                    >
                                                        {quizLoading ? <RefreshCw className="w-5 h-5 mr-3 animate-spin" /> : <Play className="w-5 h-5 mr-3" />}
                                                        {quizLoading ? 'Architecting Quiz...' : 'Generate New Quiz'}
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="rounded-3xl glass-strong border border-border/50 p-16 min-h-[500px] flex flex-col items-center justify-center text-center shadow-2xl shadow-primary/5">
                                    <div className="w-24 h-24 rounded-[2rem] gradient-primary flex items-center justify-center mb-10 shadow-2xl shadow-primary/20 animate-bounce-slow">
                                        <FileText className="w-12 h-12 text-white" />
                                    </div>
                                    <h3 className="text-foreground text-3xl font-extrabold mb-4 tracking-tight">Ready to Evolve?</h3>
                                    <p className="text-muted-foreground max-w-md mx-auto text-lg leading-relaxed font-medium">Elevate your learning by processing any video into high-fidelity notes and interactive quizzes. Intelligence starts here.</p>
                                    <div className="grid grid-cols-2 gap-4 w-full max-w-sm mt-12">
                                        <div className="p-4 rounded-2xl bg-muted/30 border border-border/50">
                                            <div className="text-primary font-bold mb-1">AI Powered</div>
                                            <div className="text-xs text-muted-foreground">Advanced Synthesis</div>
                                        </div>
                                        <div className="p-4 rounded-2xl bg-muted/30 border border-border/50">
                                            <div className="text-primary font-bold mb-1">Interactive</div>
                                            <div className="text-xs text-muted-foreground">Dynamic Retention</div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </motion.div>
                </div>
            </div>
        </AppLayout >
    );
};

export default VideoToNotes;
