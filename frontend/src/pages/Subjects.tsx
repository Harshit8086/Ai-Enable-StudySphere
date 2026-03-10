import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import AppLayout from "@/components/AppLayout";
import { subjectApi, Subject } from "@/lib/api";

const colorOptions = [
  "hsl(190, 90%, 50%)", "hsl(270, 80%, 60%)", "hsl(150, 80%, 50%)",
  "hsl(30, 90%, 55%)", "hsl(210, 85%, 55%)", "hsl(330, 80%, 60%)",
  "hsl(50, 85%, 55%)", "hsl(0, 75%, 55%)",
];

interface SubjectWithProgress extends Subject {
  progress: number;
  completedTopics: number;
  totalTopics: number;
  studyHours: number;
  targetDate: string;
}

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<SubjectWithProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", color: colorOptions[0], targetDate: "" });

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      const response = await subjectApi.getAll();
      const subjectsData = response.data.map((s: Subject) => ({
        ...s,
        progress: s.completionPercentage || 0,
        completedTopics: 0,
        totalTopics: 0,
        studyHours: 0,
      }));
      setSubjects(subjectsData);
    } catch (error) {
      console.error("Failed to fetch subjects:", error);
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => { setEditId(null); setForm({ name: "", color: colorOptions[0], targetDate: "" }); setShowModal(true); };
  const openEdit = (s: SubjectWithProgress) => { setEditId(s.id); setForm({ name: s.name, color: s.color || colorOptions[0], targetDate: s.targetDate || "" }); setShowModal(true); };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    try {
      if (editId) {
        await subjectApi.update(editId, { name: form.name, color: form.color, targetDate: form.targetDate });
      } else {
        await subjectApi.create({ name: form.name, color: form.color, targetDate: form.targetDate });
      }
      await fetchSubjects();
      setShowModal(false);
    } catch (error) {
      console.error("Failed to save subject:", error);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await subjectApi.delete(id);
      setSubjects((prev) => prev.filter((s) => s.id !== id));
    } catch (error) {
      console.error("Failed to delete subject:", error);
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
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Subjects</h1>
            <p className="text-muted-foreground text-sm mt-1">Manage your study subjects</p>
          </div>
          <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2 rounded-lg gradient-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity">
            <Plus size={16} /> Add Subject
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {subjects.map((subject, i) => (
            <motion.div
              key={subject.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass-strong rounded-xl p-5 border border-border/50 group"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: subject.color || colorOptions[0] }} />
                  <h3 className="font-semibold text-foreground">{subject.name}</h3>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(subject)} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => handleDelete(subject.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div className="h-2 rounded-full bg-secondary overflow-hidden mb-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${subject.progress}%` }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: subject.color || colorOptions[0] }}
                />
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{Math.round(subject.progress)}% complete</span>
                <span>{subject.completedTopics}/{subject.totalTopics} topics</span>
              </div>
              {subject.targetDate && (
                <p className="text-xs text-muted-foreground mt-2">Target: {subject.targetDate}</p>
              )}
            </motion.div>
          ))}
        </div>

        {subjects.length === 0 && (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No subjects yet. Create your first subject!</p>
          </div>
        )}

        <AnimatePresence>
          {showModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm"
              onClick={() => setShowModal(false)}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="glass-strong rounded-xl p-6 w-full max-w-md mx-4 border border-border/50"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-foreground">{editId ? "Edit Subject" : "Add Subject"}</h3>
                  <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground"><X size={18} /></button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Subject Name</label>
                    <input
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                      placeholder="e.g., Machine Learning"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Color</label>
                    <div className="flex gap-2 flex-wrap">
                      {colorOptions.map((c) => (
                        <button
                          key={c}
                          onClick={() => setForm({ ...form, color: c })}
                          className={`w-8 h-8 rounded-full border-2 transition-all ${form.color === c ? "border-foreground scale-110" : "border-transparent"}`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-1.5 block">Target Date</label>
                    <input
                      type="date"
                      value={form.targetDate}
                      onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                      className="w-full px-4 py-2.5 rounded-lg bg-secondary border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </div>
                  <button onClick={handleSave} className="w-full py-2.5 rounded-lg gradient-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity">
                    {editId ? "Save Changes" : "Add Subject"}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
