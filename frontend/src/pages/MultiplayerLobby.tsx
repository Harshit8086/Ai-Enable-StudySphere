import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Plus,
  LogIn,
  Loader2,
  Crown,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import confetti from "canvas-confetti";
import AppLayout from "@/components/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { RoomCard } from "@/components/multiplayer";
import {
  multiplayerApi,
  RoomResponse,
  CreateRoomRequest,
} from "@/lib/api/multiplayer";
import { subjectApi, Subject } from "@/lib/api";
import { cn } from "@/lib/utils";

type Mode = "home" | "create" | "join";

export default function MultiplayerLobby() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("home");
  const [waitingRooms, setWaitingRooms] = useState<RoomResponse[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(false);
  const [joiningRoom, setJoiningRoom] = useState<string | null>(null);

  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [selectedTopics, setSelectedTopics] = useState<number[]>([]);
  const [difficulty, setDifficulty] = useState("MEDIUM");
  const [questionCount, setQuestionCount] = useState(10);
  const [joinCode, setJoinCode] = useState("");

  useEffect(() => {
    fetchWaitingRooms();
    fetchSubjects();
  }, []);

  const fetchWaitingRooms = async () => {
    try {
      const res = await multiplayerApi.getWaitingRooms();
      setWaitingRooms(res.data);
    } catch (e) {
      console.error("Error fetching rooms:", e);
    }
  };

  const fetchSubjects = async () => {
    try {
      const res = await subjectApi.getAll();
      setSubjects(res.data);
    } catch (e) {
      toast.error("Failed to load subjects");
    }
  };

  const handleCreateRoom = async () => {
    if (!selectedSubject) {
      toast.error("Please select a subject");
      return;
    }
    setLoading(true);
    try {
      const res = await multiplayerApi.createRoom({
        subjectId: Number(selectedSubject),
        topicIds: selectedTopics,
        difficulty,
        numberOfQuestions: questionCount,
      } as CreateRoomRequest);
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
      navigate(`/multiplayer/room/${res.data.roomId}`);
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Failed to create room");
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (roomId?: string) => {
    const code = roomId || joinCode;
    if (!code) {
      toast.error("Please enter a room code");
      return;
    }
    setLoading(true);
    try {
      await multiplayerApi.joinRoom(code);
      navigate(`/multiplayer/room/${code}`);
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Failed to join room");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto py-8 px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 mb-6 shadow-lg shadow-purple-500/25">
            <Users className="text-white" size={40} />
          </div>
          <h1 className="text-4xl font-bold gradient-text mb-3">
            Multiplayer Quiz
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            Challenge up to 50 players in real-time quiz battles. Create a room or join
            an existing one!
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
          {mode === "home" && (
            <motion.div
              key="home"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-8"
            >
              <div className="grid md:grid-cols-2 gap-6">
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setMode("create")}
                  className="glass-strong cursor-pointer rounded-2xl p-8 border border-border/50 text-center group"
                >
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Plus className="text-white" size={32} />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Create Room</h3>
                  <p className="text-muted-foreground">
                    Start a new quiz room and invite others to join
                  </p>
                </motion.div>

                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setMode("join")}
                  className="glass-strong cursor-pointer rounded-2xl p-8 border border-border/50 text-center group"
                >
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <LogIn className="text-white" size={32} />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">Join Room</h3>
                  <p className="text-muted-foreground">
                    Enter a room code to join an existing game
                  </p>
                </motion.div>
              </div>

              {waitingRooms.length > 0 && (
                <div className="mt-12">
                  <div className="flex items-center gap-2 mb-6">
                    <Sparkles className="text-primary" size={20} />
                    <h2 className="text-xl font-semibold">Available Rooms</h2>
                  </div>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {waitingRooms.map((room) => (
                      <RoomCard
                        key={room.roomId}
                        room={room}
                        onJoin={handleJoinRoom}
                        isJoining={joiningRoom === room.roomId}
                      />
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {mode === "create" && (
            <motion.div
              key="create"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-xl mx-auto"
            >
              <div className="glass-strong rounded-2xl p-6 border border-border/50 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold flex items-center gap-2">
                    <Crown className="text-yellow-500" size={20} />
                    Create Room
                  </h2>
                  <Button variant="ghost" size="sm" onClick={() => setMode("home")}>
                    Back
                  </Button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-2 block">Subject</label>
                    <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select subject" />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.map((s) => (
                          <SelectItem key={s.id} value={String(s.id)}>
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-2 block">Difficulty</label>
                      <Select value={difficulty} onValueChange={setDifficulty}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="EASY">Easy</SelectItem>
                          <SelectItem value="MEDIUM">Medium</SelectItem>
                          <SelectItem value="HARD">Hard</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-2 block">Questions</label>
                      <Select
                        value={String(questionCount)}
                        onValueChange={(v) => setQuestionCount(Number(v))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="5">5 Questions</SelectItem>
                          <SelectItem value="10">10 Questions</SelectItem>
                          <SelectItem value="15">15 Questions</SelectItem>
                          <SelectItem value="20">20 Questions</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={handleCreateRoom}
                  disabled={loading || !selectedSubject}
                  className="w-full"
                  size="lg"
                >
                  {loading ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <>
                      Create Room
                      <ArrowRight size={18} />
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          )}

          {mode === "join" && (
            <motion.div
              key="join"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="max-w-md mx-auto"
            >
              <div className="glass-strong rounded-2xl p-6 border border-border/50 space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold flex items-center gap-2">
                    <LogIn className="text-blue-500" size={20} />
                    Join Room
                  </h2>
                  <Button variant="ghost" size="sm" onClick={() => setMode("home")}>
                    Back
                  </Button>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">Room Code</label>
                  <Input
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    placeholder="Enter room code (e.g., ABC12345)"
                    className="text-center text-lg tracking-widest font-mono"
                  />
                </div>

                <Button
                  onClick={() => handleJoinRoom()}
                  disabled={loading || !joinCode}
                  className="w-full"
                  size="lg"
                >
                  {loading ? (
                    <Loader2 className="animate-spin" />
                  ) : (
                    <>
                      Join Game
                      <ArrowRight size={18} />
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
