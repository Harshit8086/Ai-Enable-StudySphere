import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
    History,
    Search,
    Calendar,
    Play,
    FileText,
    FileQuestion,
    Download,
    Filter,
    ChevronRight,
    Youtube,
    BookOpen,
    Pencil,
    Check,
    X as X2
} from 'lucide-react';
import AppLayout from '@/components/AppLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { studySessionApi, StudySession } from '@/lib/api/studySession';
import { videoApi } from '@/lib/api/video';

const Sessions: React.FC = () => {
    const [sessions, setSessions] = useState<StudySession[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [filterTopic, setFilterTopic] = useState('');
    const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
    const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
    // Inline rename state
    const [editingSubject, setEditingSubject] = useState<string | null>(null); // key being edited
    const [editValue, setEditValue] = useState('');
    const [savingRename, setSavingRename] = useState(false);
    const navigate = useNavigate();
    const { toast } = useToast();

    useEffect(() => {
        fetchSessions();
    }, []);

    const fetchSessions = async () => {
        try {
            const data = await studySessionApi.getAll();
            setSessions(data);
        } catch (err) {
            toast({ title: "Error", description: "Failed to fetch sessions.", variant: "destructive" });
        } finally {
            setLoading(false);
        }
    };

    // Group sessions by subject (normalized to avoid duplicates from spaces/casing)
    const subjectGroups = sessions.reduce((acc, session) => {
        const rawSubject = session.subject || "Untitled";
        const normalizedKey = rawSubject.trim().toUpperCase();

        if (!acc[normalizedKey]) {
            acc[normalizedKey] = {
                subject: rawSubject.trim(), // Use trimmed version for display
                sessions: [],
                lastDate: session.createdAt,
                topics: new Set<string>()
            };
        }
        acc[normalizedKey].sessions.push(session);
        session.topics.forEach(t => acc[normalizedKey].topics.add(t));
        if (new Date(session.createdAt) > new Date(acc[normalizedKey].lastDate)) {
            acc[normalizedKey].lastDate = session.createdAt;
        }
        return acc;
    }, {} as Record<string, { subject: string, sessions: StudySession[], lastDate: string, topics: Set<string> }>);

    const sortedSubjects = Object.values(subjectGroups).sort((a, b) =>
        new Date(b.lastDate).getTime() - new Date(a.lastDate).getTime()
    );

    const filteredSessions = sessions
        .filter(s => {
            const normalizedSessionSubject = (s.subject || "Untitled").trim().toUpperCase();
            const normalizedSelectedSubject = selectedSubject ? selectedSubject.trim().toUpperCase() : null;

            const matchesSubject = !selectedSubject || normalizedSessionSubject === normalizedSelectedSubject;
            const matchesSearch = s.subject.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesTopic = !filterTopic || s.topics.some(t => t.toLowerCase().includes(filterTopic.toLowerCase()));
            return matchesSubject && matchesSearch && matchesTopic;
        })
        .sort((a, b) => {
            const dateA = new Date(a.createdAt).getTime();
            const dateB = new Date(b.createdAt).getTime();
            return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
        });

    const getYoutubeThumbnail = (url?: string) => {
        if (!url) return null;
        const match = url.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
        return match ? `https://img.youtube.com/vi/${match[1]}/mqdefault.jpg` : null;
    };

    const handleRenameSubject = async (oldSubject: string) => {
        const newName = editValue.trim();
        if (!newName || newName === oldSubject) {
            setEditingSubject(null);
            return;
        }
        setSavingRename(true);
        try {
            // Find all sessions that belong to this subject group and update them
            const group = sortedSubjects.find(g => g.subject === oldSubject);
            if (group) {
                await Promise.all(
                    group.sessions.map(s => studySessionApi.update(s.id, { subject: newName }))
                );
                setSessions(prev =>
                    prev.map(s =>
                        s.subject.trim().toUpperCase() === oldSubject.trim().toUpperCase()
                            ? { ...s, subject: newName }
                            : s
                    )
                );
                if (selectedSubject?.trim().toUpperCase() === oldSubject.trim().toUpperCase()) {
                    setSelectedSubject(newName);
                }
                toast({ title: 'Subject renamed', description: `"${oldSubject}" → "${newName}"` });
            }
        } catch {
            toast({ title: 'Rename failed', variant: 'destructive' });
        } finally {
            setSavingRename(false);
            setEditingSubject(null);
        }
    };

    const handleDownloadPdf = async (e: React.MouseEvent, session: StudySession) => {
        e.stopPropagation();
        if (!session.pdfPath) {
            toast({ title: "No PDF", description: "This session doesn't have a generated PDF yet.", variant: "destructive" });
            return;
        }

        try {
            const match = session.pdfPath.match(/\/api\/video\/(\d+)\/download-pdf/);
            const videoId = match ? Number(match[1]) : null;

            if (!videoId) {
                toast({ title: "Error", description: "Invalid PDF download link.", variant: "destructive" });
                return;
            }

            const data = await videoApi.downloadPdf(videoId);
            const blob = new Blob([data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `StudyNotes_${session.subject.replace(/\s+/g, '_')}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode?.removeChild(link);
        } catch (err) {
            toast({ title: "Failed", description: "Could not download PDF.", variant: "destructive" });
        }
    };

    return (
        <AppLayout>
            <div className="max-w-7xl mx-auto space-y-8 py-8 px-4 sm:px-6">
                <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2 mb-1">
                            <Button
                                variant="ghost"
                                size="sm"
                                className={`p-0 h-auto text-muted-foreground hover:text-foreground transition-colors ${!selectedSubject && 'hidden'}`}
                                onClick={() => setSelectedSubject(null)}
                            >
                                Sessions
                            </Button>
                            {selectedSubject && (
                                <>
                                    <ChevronRight className="w-4 h-4 text-muted-foreground/30" />
                                    <span className="text-sm font-medium text-primary">{selectedSubject}</span>
                                </>
                            )}
                        </div>
                        <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
                            <History className="text-primary" />
                            {selectedSubject ? `${selectedSubject} History` : "Study Sessions"}
                        </h1>
                        <p className="text-muted-foreground">
                            {selectedSubject
                                ? `Review your sessions for ${selectedSubject}`
                                : "Organize your learning history by subject"}
                        </p>
                    </div>

                    {!selectedSubject && (
                        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                            <div className="relative group flex-1 sm:w-64">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40 group-focus-within:text-primary transition-colors" />
                                <Input
                                    placeholder="Search by subject..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="pl-10 bg-background/50 border-border text-foreground rounded-xl focus:ring-primary/50"
                                />
                            </div>
                            <div className="relative group flex-1 sm:w-64">
                                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground/40 group-focus-within:text-primary transition-colors" />
                                <Input
                                    placeholder="Filter by topic..."
                                    value={filterTopic}
                                    onChange={(e) => setFilterTopic(e.target.value)}
                                    className="pl-10 bg-background/50 border-border text-foreground rounded-xl focus:ring-primary/50"
                                />
                            </div>
                        </div>
                    )}

                    {selectedSubject && (
                        <Button
                            variant="outline"
                            onClick={() => setSelectedSubject(null)}
                            className="border-border text-foreground hover:bg-muted"
                        >
                            Back to Subjects
                        </Button>
                    )}
                </header>

                {loading ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-64 rounded-2xl bg-muted/30 animate-pulse border border-border/50" />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        <AnimatePresence mode="popLayout">
                            {!selectedSubject ? (
                                // SUBJECT VIEW
                                sortedSubjects.map((group, idx) => (
                                    <motion.div
                                        key={group.subject}
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ delay: idx * 0.05 }}
                                        onClick={() => setSelectedSubject(group.subject)}
                                        className="group cursor-pointer relative glass-card p-6 rounded-2xl border border-border/50 hover:border-primary/50 transition-all hover:shadow-2xl hover:shadow-primary/5 overflow-hidden"
                                    >
                                        <div className="flex justify-between items-start mb-6">
                                            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                                                <BookOpen className="w-6 h-6 text-primary" />
                                            </div>
                                            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-[0.2em] opacity-50">
                                                {group.sessions.length} Sessions
                                            </span>
                                        </div>

                                        <div className="space-y-4">
                                            <div className="space-y-1">
                                                {editingSubject === group.subject ? (
                                                    // ── Inline rename input ──────────────────
                                                    <div
                                                        className="flex items-center gap-1.5"
                                                        onClick={e => e.stopPropagation()}
                                                    >
                                                        <input
                                                            autoFocus
                                                            value={editValue}
                                                            onChange={e => setEditValue(e.target.value)}
                                                            onKeyDown={e => {
                                                                if (e.key === 'Enter') handleRenameSubject(group.subject);
                                                                if (e.key === 'Escape') setEditingSubject(null);
                                                            }}
                                                            className="flex-1 text-lg font-bold bg-background/70 border border-primary/60 rounded-lg px-2 py-0.5 text-foreground outline-none focus:ring-2 focus:ring-primary/30 min-w-0"
                                                        />
                                                        <button
                                                            disabled={savingRename}
                                                            onClick={() => handleRenameSubject(group.subject)}
                                                            className="p-1 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary transition-colors disabled:opacity-50"
                                                        >
                                                            <Check className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => setEditingSubject(null)}
                                                            className="p-1 rounded-lg hover:bg-muted text-muted-foreground transition-colors"
                                                        >
                                                            <X2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    // ── Static subject name + pencil ─────────
                                                    <div className="flex items-center gap-1.5 group/title">
                                                        <h3 className="text-xl font-bold text-foreground truncate group-hover:text-primary transition-colors flex-1">
                                                            {group.subject}
                                                        </h3>
                                                        <button
                                                            onClick={e => {
                                                                e.stopPropagation();
                                                                setEditValue(group.subject);
                                                                setEditingSubject(group.subject);
                                                            }}
                                                            title="Rename subject"
                                                            className="opacity-0 group-hover/title:opacity-100 p-1 rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary transition-all shrink-0"
                                                        >
                                                            <Pencil className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                )}
                                                <p className="text-muted-foreground text-xs flex items-center gap-2">
                                                    <Calendar className="w-3 h-3" />
                                                    Last studied: {new Date(group.lastDate).toLocaleDateString()}
                                                </p>
                                            </div>

                                            <div className="flex flex-wrap gap-1.5 h-14 overflow-hidden">
                                                {Array.from(group.topics).slice(0, 4).map(topic => (
                                                    <span key={topic} className="px-2 py-1 rounded-md bg-muted/50 border border-border/50 text-[9px] text-muted-foreground">
                                                        {topic}
                                                    </span>
                                                ))}
                                                {group.topics.size > 4 && (
                                                    <span className="px-2 py-1 rounded-md bg-muted text-[9px] text-muted-foreground/50 truncate">
                                                        +{group.topics.size - 4} more
                                                    </span>
                                                )}
                                            </div>

                                            <div className="pt-2 flex items-center text-xs font-bold text-primary opacity-0 group-hover:opacity-100 transition-all transform translate-x-[-10px] group-hover:translate-x-0">
                                                VIEW HISTORY <ChevronRight className="w-4 h-4 ml-1" />
                                            </div>
                                        </div>

                                        {/* Decorative Background Element */}
                                        <div className="absolute -right-4 -bottom-4 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-all" />
                                    </motion.div>
                                ))
                            ) : (
                                // SESSION VIEW (FOR SELECTED SUBJECT)
                                filteredSessions.map((session, idx) => (
                                    <motion.div
                                        key={session.id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: idx * 0.05 }}
                                        className="group relative glass-card rounded-2xl border border-border/50 overflow-hidden hover:border-primary/50 transition-all hover:shadow-2xl hover:shadow-primary/5"
                                    >
                                        <div className="aspect-video relative overflow-hidden bg-muted">
                                            {getYoutubeThumbnail(session.youtubeUrl) ? (
                                                <img
                                                    src={getYoutubeThumbnail(session.youtubeUrl)!}
                                                    alt={session.subject}
                                                    className="w-full h-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10">
                                                    <Play className="w-12 h-12 text-primary/20" />
                                                </div>
                                            )}
                                            <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent opacity-60" />
                                            <div className="absolute top-3 left-3 px-2 py-1 rounded-md bg-background/50 backdrop-blur-md border border-border/50">
                                                <span className="text-[10px] font-bold text-foreground/70 uppercase tracking-wider flex items-center gap-1.5">
                                                    {session.youtubeUrl ? <Youtube className="w-3 h-3 text-red-500" /> : <Play className="w-3 h-3 text-primary" />}
                                                    {session.youtubeUrl ? 'YouTube' : 'Upload'}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="p-5 space-y-4">
                                            <div className="space-y-1">
                                                <h3 className="text-lg font-bold text-foreground truncate">
                                                    {session.topics.length > 0 ? session.topics.join(", ") : session.subject}
                                                </h3>
                                                <div className="flex items-center gap-2 text-muted-foreground text-xs">
                                                    <Calendar className="w-3 h-3" />
                                                    {new Date(session.createdAt).toLocaleDateString(undefined, {
                                                        year: 'numeric',
                                                        month: 'short',
                                                        day: 'numeric'
                                                    })}
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap gap-1.5 min-h-[52px]">
                                                {session.topics.slice(0, 3).map(topic => (
                                                    <span key={topic} className="px-2 py-1 rounded-md bg-muted/50 border border-border/50 text-[10px] text-muted-foreground">
                                                        {topic}
                                                    </span>
                                                ))}
                                                {session.topics.length > 3 && (
                                                    <span className="px-2 py-1 rounded-md bg-muted text-[10px] text-muted-foreground/40">
                                                        +{session.topics.length - 3} more
                                                    </span>
                                                )}
                                            </div>

                                            <div className="grid grid-cols-2 gap-2">
                                                <Button
                                                    onClick={() => navigate(`/study-flow?sessionId=${session.id}`)}
                                                    variant="secondary"
                                                    className="h-9 text-xs bg-primary/10 text-primary hover:bg-primary/20 border-0"
                                                >
                                                    <Play className="w-3 h-3 mr-1.5" /> Open
                                                </Button>

                                                <div className="flex gap-1">
                                                    <Button
                                                        onClick={(e) => { e.stopPropagation(); navigate(`/study-flow?sessionId=${session.id}&tab=notes`); }}
                                                        variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-foreground"
                                                    >
                                                        <FileText className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        onClick={(e) => { e.stopPropagation(); navigate(`/study-flow?sessionId=${session.id}&tab=quiz`); }}
                                                        variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-foreground"
                                                    >
                                                        <FileQuestion className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        onClick={(e) => handleDownloadPdf(e, session)}
                                                        variant="ghost" size="icon" className="h-9 w-9 text-muted-foreground hover:text-foreground"
                                                    >
                                                        <Download className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))
                            )}
                        </AnimatePresence>
                    </div>
                )}

                {!loading && !selectedSubject && sortedSubjects.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                        <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center">
                            <Search className="w-10 h-10 text-muted-foreground/30" />
                        </div>
                        <h3 className="text-foreground text-xl font-medium">No sessions found</h3>
                        <p className="text-muted-foreground">Try adjusting your filters or create a new session.</p>
                        <Button onClick={() => navigate('/create-session')} className="mt-4 bg-primary text-primary-foreground hover:bg-primary/90">
                            Create Session
                        </Button>
                    </div>
                )}
            </div>
        </AppLayout>
    );
};

export default Sessions;
