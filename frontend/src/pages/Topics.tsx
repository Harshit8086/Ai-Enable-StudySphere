import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Check, StickyNote, X } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { subjectApi, topicApi, Subject, Topic, Difficulty } from "@/lib/api";

const difficultyColors = {
  EASY: "text-green-400 bg-green-400/10",
  MEDIUM: "text-orange-400 bg-orange-400/10",
  HARD: "text-pink-400 bg-pink-400/10",
};

export default function TopicsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTopic, setNewTopic] = useState({ name: "", difficulty: "MEDIUM" as Difficulty, notes: "" });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (subjects.length > 0 && !selectedSubject) {
      setSelectedSubject(subjects[0].id);
    }
  }, [subjects, selectedSubject]);

  useEffect(() => {
    if (selectedSubject) {
      fetchTopics(selectedSubject);
    }
  }, [selectedSubject]);

  const fetchData = async () => {
    try {
      const response = await subjectApi.getAll();
      setSubjects(response.data);
    } catch (error) {
      console.error("Failed to fetch subjects:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTopics = async (subjectId: number) => {
    try {
      const response = await topicApi.getBySubject(subjectId);
      setTopics(response.data);
    } catch (error) {
      console.error("Failed to fetch topics:", error);
    }
  };

  const subject = subjects.find((s) => s.id === selectedSubject);

  const toggleComplete = async (id: number) => {
    try {
      const topic = topics.find(t => t.id === id);
      if (!topic) return;

      if (topic.status !== "COMPLETED") {
        await topicApi.markComplete(id);
      }
      setTopics((prev) => prev.map((t) => t.id === id ? { ...t, status: t.status === "COMPLETED" ? "PENDING" : "COMPLETED" } : t));
    } catch (error) {
      console.error("Failed to toggle complete:", error);
    }
  };

  const addTopic = async () => {
    if (!newTopic.name.trim() || !selectedSubject) return;
    try {
      await topicApi.add(selectedSubject, {
        title: newTopic.name,
        difficulty: newTopic.difficulty,
        notes: newTopic.notes,
      });
      await fetchTopics(selectedSubject);
      setNewTopic({ name: "", difficulty: "MEDIUM", notes: "" });
      setShowAddModal(false);
    } catch (error) {
      console.error("Failed to add topic:", error);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Topics</h1>
            <p className="text-muted-foreground text-sm mt-1">Manage topics for each subject</p>
          </div>
          <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-4 py-2 rounded-lg gradient-primary text-primary-foreground text-sm font-medium hover:opacity-90">
            <Plus size={16} /> Add Topic
          </button>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2">
          {subjects.map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedSubject(s.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${selectedSubject === s.id ? "bg-primary/10 text-primary" : "glass-strong text-muted-foreground hover:text-foreground"
                }`}
            >
              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
              {s.name}
            </button>
          ))}
        </div>

        {subjects.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p>No subjects yet. Create a subject first!</p>
          </div>
        ) : (
          <div className="space-y-3">
            <AnimatePresence mode="popLayout">
              {topics.map((topic) => (
                <motion.div
                  key={topic.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="glass-strong rounded-xl p-4 border border-border/50 flex items-start gap-4"
                >
                  <button
                    onClick={() => toggleComplete(topic.id)}
                    className={`mt-0.5 flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${topic.status === "COMPLETED"
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground hover:border-primary"
                      }`}
                  >
                    {topic.status === "COMPLETED" && <Check size={14} />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`font-medium ${topic.status === "COMPLETED" ? "line-through text-muted-foreground" : "text-foreground"}`}>
                        {topic.title}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${difficultyColors[topic.difficulty]}`}>
                        {topic.difficulty}
                      </span>
                    </div>
                    {topic.notes && (
                      <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                        <StickyNote size={10} /> {topic.notes}
                      </p>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {topics.length === 0 && (
              <div className="text-center py-12 text-muted-foreground text-sm">
                No topics yet. Add your first topic!
              </div>
            )}
          </div>
        )}

        <AnimatePresence>
          {showAddModal && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm"
              onClick={() => setShowAddModal(false)}
            >
              <motion.div
                initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="glass-strong rounded-xl p-6 w-full max-w-md mx-4 border border-border/50"
              >
                <div className="flex justify-between mb-4">
                  <h3 className="font-semibold text-foreground">Add Topic to {subject?.name}</h3>
                  <button onClick={() => setShowAddModal(false)} className="text-muted-foreground hover:text-foreground"><X size={18} /></button>
                </div>
                <div className="space-y-4">
                  <input value={newTopic.name} onChange={(e) => setNewTopic({ ...newTopic, name: e.target.value })} placeholder="Topic name" className="w-full px-4 py-2.5 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50" />
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Difficulty</label>
                    <div className="flex gap-2">
                      {(["EASY", "MEDIUM", "HARD"] as const).map((d) => (
                        <button key={d} onClick={() => setNewTopic({ ...newTopic, difficulty: d })} className={`px-4 py-1.5 rounded-lg text-sm font-medium capitalize transition-all ${newTopic.difficulty === d ? difficultyColors[d] : "text-muted-foreground bg-secondary"}`}>
                          {d.toLowerCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea value={newTopic.notes} onChange={(e) => setNewTopic({ ...newTopic, notes: e.target.value })} placeholder="Notes (optional)" rows={3} className="w-full px-4 py-2.5 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none" />
                  <button onClick={addTopic} className="w-full py-2.5 rounded-lg gradient-primary text-primary-foreground font-semibold text-sm">Add Topic</button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
