import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
    PlusCircle, Youtube, Upload, X, CheckCircle2, Sparkles, BookOpen, Layers,
    Search, Play, ListVideo, Clock, User, ChevronRight, Loader2, AlertCircle
} from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import AppLayout from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { studySessionApi } from '@/lib/api/studySession';
import { youtubeApi, YouTubeVideo } from '@/lib/api/youtube';

// ─── types ────────────────────────────────────────────────────────────────────
type PlaylistMode = 'entire' | 'selected' | 'none';

// ─── helper: guess subject from title ─────────────────────────────────────────
function guessSubject(title: string): string {
    const lower = title.toLowerCase();
    const map: Record<string, string> = {
        'machine learning': 'Machine Learning', 'deep learning': 'Deep Learning',
        'neural network': 'Neural Networks', 'python': 'Python Programming',
        'javascript': 'JavaScript', 'java ': 'Java Programming',
        'data structure': 'Data Structures', 'algorithm': 'Algorithms',
        'calculus': 'Calculus', 'physics': 'Physics', 'chemistry': 'Chemistry',
        'biology': 'Biology', 'history': 'History', 'economics': 'Economics',
        'react': 'React.js', 'node': 'Node.js', 'database': 'Database Systems',
        'sql': 'SQL & Databases', 'statistics': 'Statistics',
    };
    for (const [kw, subj] of Object.entries(map)) {
        if (lower.includes(kw)) return subj;
    }
    // Fallback: capitalise first 3 words
    return title.split(' ').slice(0, 3).join(' ');
}

// ─── helper: extract youtube video id from url ────────────────────────────────
function extractVideoId(url: string): string | null {
    const r = /(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/;
    const m = url.match(r);
    return m ? m[1] : null;
}

// ── card wrapper with fade-in ──────────────────────────────────────────────────
const SectionCard: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
    <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className={`glass-strong rounded-3xl p-6 md:p-8 border border-border/50 shadow-xl shadow-primary/5 ${className}`}
    >
        {children}
    </motion.div>
);

const SectionTitle: React.FC<{ icon: React.ReactNode; label: string }> = ({ icon, label }) => (
    <div className="flex items-center gap-2 mb-5">
        <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-primary/10 text-primary">{icon}</span>
        <h2 className="text-foreground font-bold text-base tracking-wide">{label}</h2>
    </div>
);

// ─── main component ────────────────────────────────────────────────────────────
const CreateSession: React.FC = () => {
    const navigate = useNavigate();
    const { toast } = useToast();

    // ── form state ──────────────────────────────────────────────────────────────
    const [subject, setSubject] = useState('');
    const [topicInput, setTopicInput] = useState('');
    const [topics, setTopics] = useState<string[]>([]);
    const [youtubeUrl, setYoutubeUrl] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(false);

    // ── youtube search state ────────────────────────────────────────────────────
    const [searchQuery, setSearchQuery] = useState('');
    const [searching, setSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<YouTubeVideo[]>([]);
    const [searchError, setSearchError] = useState('');

    // ── selected video state ────────────────────────────────────────────────────
    const [selectedVideo, setSelectedVideo] = useState<YouTubeVideo | null>(null);

    // ── playlist state ──────────────────────────────────────────────────────────
    const [loadingPlaylist, setLoadingPlaylist] = useState(false);
    const [playlistTitle, setPlaylistTitle] = useState('');
    const [playlistVideos, setPlaylistVideos] = useState<YouTubeVideo[]>([]);
    const [playlistMode, setPlaylistMode] = useState<PlaylistMode>('none');
    const [selectedPlaylistIds, setSelectedPlaylistIds] = useState<Set<string>>(new Set());
    const [showPlaylistView, setShowPlaylistView] = useState(false);

    // ── multi-session creation progress ────────────────────────────────────────
    const [creatingProgress, setCreatingProgress] = useState<{ current: number; total: number } | null>(null);

    // ── dropzone ────────────────────────────────────────────────────────────────
    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop: (files: File[]) => {
            if (files.length > 0) { setFile(files[0]); setYoutubeUrl(''); setSelectedVideo(null); }
        },
        accept: {
            'video/*': ['.mp4', '.mkv', '.avi', '.mov'],
            'audio/*': ['.mp3', '.wav', '.m4a', '.aac'],
        },
        multiple: false,
    });

    // ── topic helpers ───────────────────────────────────────────────────────────
    const addTopic = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const t = topicInput.trim();
            if (t && !topics.includes(t)) setTopics(prev => [...prev, t]);
            setTopicInput('');
        }
    };
    const removeTopic = (t: string) => setTopics(prev => prev.filter(x => x !== t));

    // ── youtube search ──────────────────────────────────────────────────────────
    const handleSearch = async () => {
        if (!searchQuery.trim()) return;
        setSearching(true);
        setSearchError('');
        setSearchResults([]);
        setShowPlaylistView(false); // Reset to search view on new search
        try {
            const res = await youtubeApi.search(searchQuery.trim());
            setSearchResults(res.videos);
            if (res.videos.length === 0) setSearchError('No results found. Try a different query.');
        } catch {
            setSearchError('Search failed. Make sure the backend is running with a valid YouTube API key.');
        } finally {
            setSearching(false);
        }
    };

    // ── select video ────────────────────────────────────────────────────────────
    const handleSelectVideo = (video: YouTubeVideo) => {
        setSelectedVideo(video);
        const url = `https://www.youtube.com/watch?v=${video.videoId}`;
        setYoutubeUrl(url);
        setFile(null);
        // Auto-fill subject & topics
        if (!subject) setSubject(guessSubject(video.title));
        const guessedTopic = video.channel ? video.channel : '';
        if (guessedTopic && !topics.includes(guessedTopic)) {
            setTopics(prev => [...prev, guessedTopic]);
        }
        // Clear playlist state
        setPlaylistVideos([]);
        setPlaylistMode('none');
        setSelectedPlaylistIds(new Set());
        // Scroll to preview
        setTimeout(() => document.getElementById('video-preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    };

    // ── load playlist ───────────────────────────────────────────────────────────
    const handleLoadPlaylist = async (video: YouTubeVideo) => {
        if (!video.playlistId) return;
        setLoadingPlaylist(true);
        try {
            const res = await youtubeApi.getPlaylist(video.playlistId);
            setPlaylistTitle(res.playlistTitle);
            setPlaylistVideos(res.videos);
            setPlaylistMode('selected'); // Default to 'selected' but with none selected initially
            setSelectedPlaylistIds(new Set()); 
            setSelectedVideo(null);
            setYoutubeUrl('');
            setShowPlaylistView(true);
        } catch {
            toast({ title: 'Failed to load playlist', variant: 'destructive' });
        } finally {
            setLoadingPlaylist(false);
        }
    };

    // ── toggle individual playlist video checkbox ───────────────────────────────
    const togglePlaylistVideo = (videoId: string) => {
        setSelectedPlaylistIds(prev => {
            const next = new Set(prev);
            if (next.has(videoId)) next.delete(videoId); else next.add(videoId);
            return next;
        });
    };

    // ── submit ──────────────────────────────────────────────────────────────────
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Finalize topics
        let currentTopics = [...topics];
        if (topicInput.trim() && !currentTopics.includes(topicInput.trim())) {
            currentTopics.push(topicInput.trim());
            setTopics(currentTopics);
            setTopicInput('');
        }

        if (!subject.trim()) {
            return toast({ title: 'Subject Required', description: 'Please enter a subject.', variant: 'destructive' });
        }
        if (currentTopics.length === 0) {
            return toast({ title: 'Topics Required', description: 'Please add at least one topic.', variant: 'destructive' });
        }

        // ── Playlist multi-session path ─────────────────────────────────────────
        if (playlistVideos.length > 0 && playlistMode !== 'none') {
            const videosToProcess = playlistMode === 'entire'
                ? playlistVideos
                : playlistVideos.filter(v => v.videoId && selectedPlaylistIds.has(v.videoId));

            if (videosToProcess.length === 0) {
                return toast({ title: 'No videos selected', description: 'Select at least one video from the playlist.', variant: 'destructive' });
            }

            setLoading(true);
            setCreatingProgress({ current: 0, total: videosToProcess.length });

            let lastSessionId: number | null = null;
            let failCount = 0;
            for (let i = 0; i < videosToProcess.length; i++) {
                const v = videosToProcess[i];
                setCreatingProgress({ current: i + 1, total: videosToProcess.length });
                try {
                    const session = await studySessionApi.create({
                        subject,
                        topics: currentTopics,
                        youtubeUrl: `https://www.youtube.com/watch?v=${v.videoId}`,
                    });
                    lastSessionId = session.id;
                } catch {
                    failCount++;
                }
            }

            setLoading(false);
            setCreatingProgress(null);

            if (failCount === videosToProcess.length) {
                return toast({ title: 'All sessions failed', variant: 'destructive' });
            }
            toast({
                title: 'Playlist sessions created!',
                description: `${videosToProcess.length - failCount} of ${videosToProcess.length} sessions created successfully.`,
            });
            if (lastSessionId) navigate(`/study-flow?sessionId=${lastSessionId}`);
            return;
        }

        // ── Single session path ─────────────────────────────────────────────────
        if (!youtubeUrl && !file) {
            return toast({ title: 'Source Required', description: 'Select a YouTube video or upload a file.', variant: 'destructive' });
        }

        setLoading(true);
        try {
            const session = await studySessionApi.create({
                subject,
                topics: currentTopics,
                youtubeUrl: youtubeUrl || undefined,
                uploadFile: file || undefined,
            });
            toast({ title: 'Session Created!', description: 'Redirecting to Study Flow...' });
            navigate(`/study-flow?sessionId=${session.id}`);
        } catch (err: any) {
            toast({
                title: 'Creation Failed',
                description: err.response?.data?.message || 'Could not create session.',
                variant: 'destructive',
            });
        } finally {
            setLoading(false);
        }
    };

    // ── derived ─────────────────────────────────────────────────────────────────
    const previewVideoId = selectedVideo?.videoId ?? extractVideoId(youtubeUrl);
    const hasPlaylist = playlistVideos.length > 0;

    return (
        <AppLayout>
            <div className="max-w-4xl mx-auto space-y-6 py-8 px-4 sm:px-6">

                {/* ── Header ──────────────────────────────────────────────── */}
                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center space-y-3">
                    <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-primary/10 mb-1">
                        <PlusCircle className="w-8 h-8 text-primary" />
                    </div>
                    <h1 className="text-4xl font-extrabold text-foreground tracking-tight">Create Study Session</h1>
                    <p className="text-muted-foreground text-lg">Set up your next AI-powered learning journey</p>
                </motion.div>

                <form onSubmit={handleSubmit} className="space-y-6">

                    {/* ── Section 1: Subject + Topics ───────────────────── */}
                    <SectionCard>
                        <SectionTitle icon={<BookOpen className="w-4 h-4" />} label="Subject & Topics" />
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            {/* Subject */}
                            <div className="space-y-3">
                                <label className="text-foreground font-semibold text-sm flex items-center gap-1.5">
                                    <BookOpen className="w-3.5 h-3.5 text-primary" /> Subject
                                </label>
                                <Input
                                    value={subject}
                                    onChange={e => setSubject(e.target.value)}
                                    placeholder="e.g. Machine Learning, Physics..."
                                    className="bg-background/50 border-border h-12 rounded-xl text-foreground"
                                />
                            </div>
                            {/* Topics */}
                            <div className="space-y-3">
                                <label className="text-foreground font-semibold text-sm flex items-center gap-1.5">
                                    <Layers className="w-3.5 h-3.5 text-primary" /> Topics
                                </label>
                                <Input
                                    value={topicInput}
                                    onChange={e => setTopicInput(e.target.value)}
                                    onKeyDown={addTopic}
                                    placeholder="Type a topic and press Enter..."
                                    className="bg-background/50 border-border h-12 rounded-xl text-foreground"
                                />
                                <div className="flex flex-wrap gap-2">
                                    {topics.map(t => (
                                        <span key={t} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-sm font-medium border border-primary/20">
                                            {t}
                                            <button type="button" onClick={() => removeTopic(t)} className="hover:text-foreground transition-colors">
                                                <X size={13} />
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </SectionCard>

                    {/* ── Section 2: YouTube Search ─────────────────────── */}
                    <SectionCard>
                        <SectionTitle icon={<Search className="w-4 h-4" />} label="YouTube Search" />

                        {/* Search bar row */}
                        <div className="flex gap-3">
                            <Input
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleSearch())}
                                placeholder="Search YouTube courses or lectures..."
                                className="bg-background/50 border-border h-12 rounded-xl text-foreground flex-1"
                            />
                            <Button
                                type="button"
                                onClick={handleSearch}
                                disabled={searching || !searchQuery.trim()}
                                className="h-12 px-5 rounded-xl bg-primary hover:opacity-90 text-white font-semibold gap-2 shrink-0"
                            >
                                {searching
                                    ? <Loader2 className="w-4 h-4 animate-spin" />
                                    : <Search className="w-4 h-4" />
                                }
                                <span className="hidden sm:inline">{searching ? 'Searching…' : 'Search'}</span>
                            </Button>
                        </div>

                        {/* Loading skeleton */}
                        <AnimatePresence>
                            {searching && (
                                <motion.div
                                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                    className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                                >
                                    {Array.from({ length: 6 }).map((_, i) => (
                                        <div key={i} className="rounded-2xl overflow-hidden border border-border/40 bg-muted/30 animate-pulse">
                                            <div className="h-32 bg-muted/50" />
                                            <div className="p-3 space-y-2">
                                                <div className="h-3 bg-muted/60 rounded w-3/4" />
                                                <div className="h-3 bg-muted/40 rounded w-1/2" />
                                            </div>
                                        </div>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Error */}
                        {searchError && !searching && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                                <AlertCircle className="w-4 h-4 text-destructive" />
                                {searchError}
                            </motion.div>
                        )}

                        {/* Results grid / Playlist View Container */}
                        <AnimatePresence mode="wait">
                            {!searching && !showPlaylistView && searchResults.length > 0 && (
                                <motion.div
                                    key="search-results"
                                    initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                                    className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                                >
                                    {searchResults.map((video, idx) => (
                                        <motion.div
                                            key={video.videoId ?? video.playlistId ?? idx}
                                            initial={{ opacity: 0, y: 12 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: idx * 0.04 }}
                                            className={`group rounded-2xl overflow-hidden border transition-all cursor-pointer
                                                ${(selectedVideo?.videoId && video.videoId && selectedVideo.videoId === video.videoId)
                                                    ? 'border-primary/60 ring-2 ring-primary/30 bg-primary/5'
                                                    : 'border-border/40 hover:border-primary/40 bg-background/40 hover:bg-muted/30'
                                                }`}
                                            onClick={() => video.isPlaylist ? handleLoadPlaylist(video) : handleSelectVideo(video)}
                                        >
                                            {/* Thumbnail */}
                                            <div className="relative overflow-hidden h-36">
                                                {video.thumbnail
                                                    ? <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                                    : <div className="w-full h-full bg-muted/40 flex items-center justify-center"><Youtube className="w-8 h-8 text-muted-foreground/40" /></div>
                                                }
                                                {/* Duration pill */}
                                                {video.duration && (
                                                    <span className="absolute bottom-2 right-2 text-xs bg-black/75 text-white px-1.5 py-0.5 rounded font-mono">
                                                        {video.duration}
                                                    </span>
                                                )}
                                                {/* Playlist badge */}
                                                {video.isPlaylist && (
                                                    <span className="absolute top-2 left-2 text-xs bg-primary/90 text-white px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
                                                        <ListVideo className="w-3 h-3" /> Playlist
                                                    </span>
                                                )}
                                            </div>

                                            {/* Info */}
                                            <div className="p-3 space-y-1.5">
                                                <p className="text-foreground text-sm font-semibold line-clamp-2 leading-tight">{video.title}</p>
                                                <div className="flex items-center gap-1 text-muted-foreground text-xs">
                                                    <User className="w-3 h-3 shrink-0" />
                                                    <span className="truncate">{video.channel}</span>
                                                </div>
                                                {!video.isPlaylist && video.duration && (
                                                    <div className="flex items-center gap-1 text-muted-foreground text-xs">
                                                        <Clock className="w-3 h-3" />
                                                        <span>{video.duration}</span>
                                                    </div>
                                                )}
                                                {/* Action button */}
                                                <div className="pt-1">
                                                    {video.isPlaylist ? (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            disabled={loadingPlaylist}
                                                            onClick={(e) => { e.stopPropagation(); handleLoadPlaylist(video); }}
                                                            className="w-full h-8 text-xs rounded-lg bg-accent/20 hover:bg-accent/40 text-accent-foreground border border-accent/30 gap-1"
                                                            variant="outline"
                                                        >
                                                            {loadingPlaylist ? <Loader2 className="w-3 h-3 animate-spin" /> : <ListVideo className="w-3 h-3" />}
                                                            Load Playlist
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            onClick={(e) => { e.stopPropagation(); handleSelectVideo(video); }}
                                                            className="w-full h-8 text-xs rounded-lg gap-1"
                                                            variant={selectedVideo?.videoId && video.videoId && selectedVideo.videoId === video.videoId ? 'default' : 'outline'}
                                                        >
                                                            {selectedVideo?.videoId && video.videoId && selectedVideo.videoId === video.videoId
                                                                ? <><CheckCircle2 className="w-3 h-3" /> Selected</>
                                                                : <><ChevronRight className="w-3 h-3" /> Select</>
                                                            }
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                        </motion.div>
                                    ))}
                                </motion.div>
                            )}

                            {showPlaylistView && hasPlaylist && (
                                <motion.div
                                    key="playlist-view"
                                    initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                                    className="mt-5 space-y-4"
                                >
                                    {/* Playlist Header */}
                                    <div className="flex items-center justify-between pb-2 border-b border-border/40">
                                        <div className="flex items-center gap-3">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setShowPlaylistView(false)}
                                                className="h-8 px-2 hover:bg-muted font-bold text-xs gap-1"
                                            >
                                                <X className="w-3.5 h-3.5" /> Back
                                            </Button>
                                            <div>
                                                <h3 className="text-foreground font-bold text-sm line-clamp-1">{playlistTitle}</h3>
                                                <p className="text-muted-foreground text-[10px]">{playlistVideos.length} videos found</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Playlist Mode selector */}
                                    <div className="flex flex-col sm:flex-row gap-3">
                                        {(['entire', 'selected'] as const).map(mode => (
                                            <button
                                                key={mode}
                                                type="button"
                                                onClick={() => {
                                                    setPlaylistMode(mode);
                                                    if (mode === 'entire') {
                                                        setSelectedPlaylistIds(new Set(playlistVideos.map(v => v.videoId!).filter(Boolean)));
                                                    } else {
                                                        setSelectedPlaylistIds(new Set());
                                                    }
                                                }}
                                                className={`flex-1 p-3 rounded-xl border text-sm font-medium transition-all text-left
                                                    ${playlistMode === mode
                                                        ? 'border-primary bg-primary/10 text-primary'
                                                        : 'border-border/50 text-muted-foreground hover:border-primary/40'
                                                    }`}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${playlistMode === mode ? 'border-primary' : 'border-muted-foreground/40'}`}>
                                                        {playlistMode === mode && <div className="w-2 h-2 rounded-full bg-primary" />}
                                                    </div>
                                                    {mode === 'entire' ? 'Entire playlist' : 'Select videos'}
                                                </div>
                                                <p className="text-xs mt-1 opacity-70 ml-6">
                                                    {mode === 'entire' ? `Create ${playlistVideos.length} study sessions` : `${selectedPlaylistIds.size} selected`}
                                                </p>
                                            </button>
                                        ))}
                                    </div>

                                    {playlistMode === 'selected' && (
                                        <div className="flex gap-2">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setSelectedPlaylistIds(new Set(playlistVideos.map(v => v.videoId!).filter(Boolean)))}
                                                className="text-[10px] uppercase tracking-wider font-bold h-7 px-3 bg-muted/30 hover:bg-muted/50 rounded-lg"
                                            >
                                                Select All
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setSelectedPlaylistIds(new Set())}
                                                className="text-[10px] uppercase tracking-wider font-bold h-7 px-3 bg-muted/30 hover:bg-muted/50 rounded-lg"
                                            >
                                                Clear All
                                            </Button>
                                        </div>
                                    )}

                                    {/* Playlist Video list */}
                                    <div className="max-h-[450px] overflow-y-auto space-y-2 pr-1 scrollbar-thin">
                                        {playlistVideos.map((v, i) => (
                                            <div
                                                key={v.videoId ?? i}
                                                onClick={() => {
                                                    if (v.videoId) {
                                                        togglePlaylistVideo(v.videoId);
                                                        handleSelectVideo(v);
                                                    }
                                                }}
                                                className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer
                                                    ${(playlistMode === 'entire' || (v.videoId && selectedPlaylistIds.has(v.videoId)))
                                                        ? 'border-primary bg-primary/5 shadow-inner'
                                                        : 'border-border/30 hover:border-border/60 hover:bg-muted/20'
                                                    }
                                                    ${selectedVideo?.videoId === v.videoId ? 'ring-1 ring-primary/40' : ''}`}
                                            >
                                                <div className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border-2 transition-all
                                                    ${playlistMode === 'entire' || (v.videoId && selectedPlaylistIds.has(v.videoId))
                                                        ? 'border-primary bg-primary'
                                                        : 'border-muted-foreground/40'
                                                    }`}>
                                                    {(playlistMode === 'entire' || (v.videoId && selectedPlaylistIds.has(v.videoId))) && (
                                                        <CheckCircle2 className="w-3 h-3 text-white" />
                                                    )}
                                                </div>
                                                <div className="w-14 h-10 rounded-lg overflow-hidden shrink-0 bg-muted/30">
                                                    {v.thumbnail
                                                        ? <img src={v.thumbnail} alt={v.title} className="w-full h-full object-cover" />
                                                        : <div className="w-full h-full flex items-center justify-center"><Youtube className="w-4 h-4 text-muted-foreground/30" /></div>
                                                    }
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-foreground text-xs font-semibold line-clamp-2 leading-tight">{v.title}</p>
                                                    <div className="flex items-center flex-wrap gap-x-3 mt-1 opacity-70">
                                                        {v.duration && (
                                                            <span className="text-muted-foreground text-[10px] flex items-center gap-1">
                                                                <Clock className="w-2.5 h-2.5" />{v.duration}
                                                            </span>
                                                        )}
                                                        {v.videoId && (
                                                            <span className="text-primary/60 text-[10px] font-mono">
                                                                ID: {v.videoId}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </SectionCard>

                    {/* ── Section 3: Selected Video Preview ── */}
                    <AnimatePresence>
                        {previewVideoId && !showPlaylistView && (
                            <motion.div id="video-preview" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}>
                                <SectionCard>
                                    <SectionTitle icon={<Play className="w-4 h-4" />} label="Video Preview" />
                                    <div className="space-y-3">
                                        {selectedVideo && (
                                            <div className="flex items-start gap-3">
                                                <div className="flex-1 min-w-0">
                                                    <p className="text-foreground font-semibold text-sm line-clamp-2">{selectedVideo.title}</p>
                                                    <p className="text-muted-foreground text-xs flex items-center gap-1 mt-0.5">
                                                        <User className="w-3 h-3" />{selectedVideo.channel}
                                                        {selectedVideo.duration && <><Clock className="w-3 h-3 ml-2" />{selectedVideo.duration}</>}
                                                    </p>
                                                </div>
                                                <button type="button" onClick={() => { setSelectedVideo(null); setYoutubeUrl(''); }}
                                                    className="text-muted-foreground hover:text-foreground transition-colors mt-0.5">
                                                    <X size={16} />
                                                </button>
                                            </div>
                                        )}
                                        <div className="relative w-full rounded-2xl overflow-hidden bg-black aspect-video">
                                            <iframe
                                                src={`https://www.youtube.com/embed/${previewVideoId}?modestbranding=1&rel=0`}
                                                title="YouTube preview"
                                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                allowFullScreen
                                                className="absolute inset-0 w-full h-full"
                                            />
                                        </div>
                                    </div>

                                    {/* Manual URL fallback */}
                                    <div className="mt-5 space-y-2 pt-4 border-t border-border/40">
                                        <label className="flex items-center gap-2 text-foreground font-semibold text-sm">
                                            <Youtube className="w-4 h-4 text-red-500" /> YouTube URL
                                        </label>
                                        <Input
                                            value={youtubeUrl}
                                            onChange={e => { setYoutubeUrl(e.target.value); if (e.target.value) setFile(null); }}
                                            placeholder="https://youtube.com/watch?v=..."
                                            className="bg-background/50 border-border h-11 rounded-xl text-foreground"
                                        />
                                    </div>
                                </SectionCard>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* YouTube URL card (shown when no video selected/playlist) */}
                    <AnimatePresence>
                        {!previewVideoId && !hasPlaylist && (
                            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                                <SectionCard>
                                    <SectionTitle icon={<Youtube className="w-4 h-4 text-red-500" />} label="YouTube URL" />
                                    <Input
                                        value={youtubeUrl}
                                        onChange={e => { setYoutubeUrl(e.target.value); if (e.target.value) setFile(null); }}
                                        placeholder="https://youtube.com/watch?v=..."
                                        className="bg-background/50 border-border h-12 rounded-xl text-foreground"
                                    />
                                    <p className="text-muted-foreground text-xs mt-2">Or use the YouTube Search above to find and select a video.</p>
                                </SectionCard>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* ── Section 4: Upload Local File ──────────────────── */}
                    <SectionCard>
                        <SectionTitle icon={<Upload className="w-4 h-4 text-cyan-500" />} label="Upload Local File" />
                        <div
                            {...getRootProps()}
                            className={`border-2 border-dashed rounded-2xl p-8 transition-all cursor-pointer text-center
                                ${isDragActive ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50 hover:bg-muted/30'}
                                ${file ? 'border-green-500/50 bg-green-500/5' : ''}`}
                        >
                            <input {...getInputProps()} />
                            <div className="flex flex-col items-center gap-3">
                                {file
                                    ? <CheckCircle2 className="w-10 h-10 text-green-500" />
                                    : <Upload className="w-10 h-10 text-muted-foreground/25" />
                                }
                                <div>
                                    <p className="text-foreground/80 text-sm font-medium">
                                        {file ? file.name : (isDragActive ? 'Drop it!' : 'Select or drag a file here')}
                                    </p>
                                    <p className="text-muted-foreground text-xs mt-1">MP4, MKV, AVI, MOV, MP3, WAV, M4A</p>
                                </div>
                            </div>
                        </div>
                        {file && (
                            <button type="button" onClick={() => setFile(null)}
                                className="mt-2 flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors">
                                <X size={12} /> Remove file
                            </button>
                        )}
                    </SectionCard>

                    {/* ── Section 5: Submit ─────────────────────────────── */}
                    <Button
                        disabled={loading}
                        type="submit"
                        className="w-full h-14 bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white text-lg font-bold rounded-2xl shadow-xl shadow-primary/20 transition-all active:scale-[0.98]"
                    >
                        {loading ? (
                            <span className="flex items-center gap-3">
                                <motion.div
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                    className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                                />
                                {creatingProgress
                                    ? `Creating session ${creatingProgress.current} of ${creatingProgress.total}…`
                                    : 'Creating session…'
                                }
                            </span>
                        ) : (
                            <span className="flex items-center gap-2">
                                <Sparkles className="w-5 h-5" />
                                {hasPlaylist && playlistMode !== 'none'
                                    ? `Start AI Processing — ${playlistMode === 'entire' ? playlistVideos.length : selectedPlaylistIds.size} sessions`
                                    : 'Start AI Processing'
                                }
                            </span>
                        )}
                    </Button>

                </form>
            </div>
        </AppLayout>
    );
};

export default CreateSession;
