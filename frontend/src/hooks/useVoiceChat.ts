import { useState, useEffect, useRef, useCallback } from 'react';
import { aiCallApi } from '@/lib/api/tutorSession';

interface UseVoiceChatProps {
    sessionId: string;
    tutorInstructions?: string;
    videoTitle?: string;
    notes?: string;
    quizJson?: string;
    onAiSpeaking?: (speaking: boolean) => void;
    onAiSubtitle?: (subtitle: string | null) => void;
}

export const useVoiceChat = ({
    sessionId,
    tutorInstructions,
    videoTitle,
    notes,
    quizJson,
    onAiSpeaking,
    onAiSubtitle,
    isActive = true,
}: UseVoiceChatProps & { isActive?: boolean }) => {
    const [isListening, setIsListening] = useState(false);
    const [isThinking, setIsThinking] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const rafRef = useRef<number | null>(null);
    const currentAudioRef = useRef<HTMLAudioElement | null>(null);

    const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
    const isRecordingRef = useRef(false);
    const isAiSpeakingRef = useRef(false);
    const isActiveRef = useRef(isActive);

    const playAudio = useCallback(async (base64Audio: string, format: string = 'wav') => {
        if (!base64Audio || !isActiveRef.current) return;

        onAiSpeaking?.(true);
        isAiSpeakingRef.current = true;

        const mimeType = format === 'mp3' ? 'audio/mpeg' : 'audio/wav';
        const audioSrc = `data:${mimeType};base64,${base64Audio}`;
        const audio = new Audio(audioSrc);
        currentAudioRef.current = audio;

        return new Promise<void>((resolve) => {
            audio.onended = () => {
                onAiSpeaking?.(false);
                isAiSpeakingRef.current = false;
                currentAudioRef.current = null;
                resolve();
            };
            audio.onerror = () => {
                onAiSpeaking?.(false);
                isAiSpeakingRef.current = false;
                currentAudioRef.current = null;
                resolve();
            };
            audio.play().catch(err => {
                console.error("Audio playback failed", err);
                onAiSpeaking?.(false);
                isAiSpeakingRef.current = false;
                currentAudioRef.current = null;
                resolve();
            });
        });
    }, [onAiSpeaking]);

    const startRecording = useCallback(() => {
        if (isRecordingRef.current || isAiSpeakingRef.current || !isActiveRef.current) return;

        console.log("🎤 Started recording...");
        isRecordingRef.current = true;
        audioChunksRef.current = [];

        if (mediaRecorderRef.current && mediaRecorderRef.current.state === "inactive") {
            mediaRecorderRef.current.start();
        }
    }, []);

    const stopRecording = useCallback(() => {
        if (!isRecordingRef.current) return;

        console.log("🛑 Stopped recording...");
        isRecordingRef.current = false;

        if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
            mediaRecorderRef.current.stop();
        }
    }, []);

    const sendAudioToAI = useCallback(async (audioBlob: Blob) => {
        if (isThinking || !isActiveRef.current) return;
        setIsThinking(true);
        onAiSubtitle?.("Thinking...");

        try {
            const response = await aiCallApi.sendAudio(sessionId, audioBlob);
            const { answerText, audioBase64, audioFormat } = response.data;

            if (isActiveRef.current) {
                onAiSubtitle?.(answerText);
                await playAudio(audioBase64, audioFormat);
                onAiSubtitle?.(null);
            }
        } catch (err) {
            console.error("Failed to send audio to AI", err);
            setError("Failed to get response from AI");
            onAiSubtitle?.("Sorry, I couldn't process that.");
            setTimeout(() => onAiSubtitle?.(null), 3000);
        } finally {
            setIsThinking(false);
        }
    }, [sessionId, isThinking, onAiSubtitle, playAudio]);

    useEffect(() => {
        isActiveRef.current = isActive;
        if (!isActive) {
            stopRecording();
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

            // Stop VAD stream tracks
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => {
                    track.stop();
                    track.enabled = false;
                });
                streamRef.current = null;
            }

            // Stop persistent audio
            if (currentAudioRef.current) {
                currentAudioRef.current.pause();
                currentAudioRef.current.src = "";
                currentAudioRef.current = null;
            }

            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
                audioContextRef.current.close().catch(console.error);
            }
        }
    }, [isActive, stopRecording]);

    const THRESHOLD = 0.015; // Volume threshold for VAD
    const SILENCE_DURATION = 1500; // Time in ms to wait before stopping recording

    const checkSilence = useCallback(() => {
        if (!isActiveRef.current || !analyserRef.current || isAiSpeakingRef.current) {
            rafRef.current = requestAnimationFrame(checkSilence);
            return;
        }

        const analyser = analyserRef.current;
        const bufferLength = analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        analyser.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
            sum += dataArray[i];
        }
        const average = sum / bufferLength / 255;

        if (average > THRESHOLD) {
            if (!isRecordingRef.current) {
                startRecording();
            }
            if (silenceTimerRef.current) {
                clearTimeout(silenceTimerRef.current);
                silenceTimerRef.current = null;
            }
        } else {
            if (isRecordingRef.current && !silenceTimerRef.current) {
                silenceTimerRef.current = setTimeout(() => {
                    stopRecording();
                    silenceTimerRef.current = null;
                }, SILENCE_DURATION);
            }
        }

        rafRef.current = requestAnimationFrame(checkSilence);
    }, [THRESHOLD, SILENCE_DURATION, startRecording, stopRecording]);

    const initAudio = useCallback(async () => {
        if (!isActiveRef.current) return;

        try {
            console.log("🎤 Initializing audio/VAD...");
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            if (!isActiveRef.current) {
                stream.getTracks().forEach(t => t.stop());
                return;
            }

            streamRef.current = stream;

            const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext);
            const audioContext = new AudioContextClass();
            audioContextRef.current = audioContext;

            const source = audioContext.createMediaStreamSource(stream);
            const analyser = audioContext.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            analyserRef.current = analyser;

            const recorder = new MediaRecorder(stream);
            mediaRecorderRef.current = recorder;

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) {
                    audioChunksRef.current.push(e.data);
                }
            };

            recorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
                if (audioBlob.size > 500 && isActiveRef.current) {
                    sendAudioToAI(audioBlob);
                }
            };

            setIsListening(true);
            checkSilence();

        } catch (err) {
            console.error("Audio init failed", err);
            setError("Could not access microphone");
        }
    }, [checkSilence, sendAudioToAI]);

    useEffect(() => {
        if (sessionId && isActive) {
            aiCallApi.startSession(sessionId, videoTitle, notes, quizJson, tutorInstructions)
                .then(() => {
                    console.log("AI session initialized");
                    initAudio();
                })
                .catch(err => console.error("Failed to init AI session:", err));
        }

        return () => {
            isActiveRef.current = false;
            stopRecording();
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);

            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
                streamRef.current = null;
            }
            if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
                audioContextRef.current.close().catch(console.error);
            }
            if (currentAudioRef.current) {
                currentAudioRef.current.pause();
                currentAudioRef.current.src = "";
                currentAudioRef.current = null;
            }
        };
    }, [sessionId, isActive, initAudio, stopRecording, videoTitle, notes, quizJson, tutorInstructions]);

    return {
        isListening,
        isThinking,
        error
    };
}
