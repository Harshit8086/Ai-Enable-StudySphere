import { useState, useEffect, useRef, useCallback } from 'react';

// ─── Types ──────────────────────────────────────────────────
type VoiceState = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking';
type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

interface WsMessage {
    event: string;
    state?: string;
    text?: string;
    audioBase64?: string;
    audioFormat?: string;
    message?: string;
}

interface UseWebSocketVoiceChatProps {
    sessionId: string;
    tutorInstructions?: string;
    videoTitle?: string;
    notes?: string;
    quizJson?: string;
    onAiSpeaking?: (speaking: boolean) => void;
    onAiSubtitle?: (subtitle: string | null) => void;
    isActive?: boolean;
}

// ─── Constants ──────────────────────────────────────────────
const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000';
const THRESHOLD = 0.015;           // VAD volume threshold
const SILENCE_DURATION = 1500;     // ms of silence before sending
const RECONNECT_BASE_DELAY = 1000; // ms
const RECONNECT_MAX_DELAY = 16000; // ms
const KEEPALIVE_INTERVAL = 25000;  // ms

// ─── Hook ───────────────────────────────────────────────────
export const useWebSocketVoiceChat = ({
    sessionId,
    tutorInstructions,
    videoTitle,
    notes,
    quizJson,
    onAiSpeaking,
    onAiSubtitle,
    isActive = true,
}: UseWebSocketVoiceChatProps) => {
    const [voiceState, setVoiceState] = useState<VoiceState>('idle');
    const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
    const [error, setError] = useState<string | null>(null);

    // Refs for mutable state
    const wsRef = useRef<WebSocket | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const analyserRef = useRef<AnalyserNode | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const rafRef = useRef<number | null>(null);
    const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
    const keepaliveRef = useRef<NodeJS.Timeout | null>(null);
    const currentAudioRef = useRef<HTMLAudioElement | null>(null);
    const reconnectAttemptRef = useRef(0);
    const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null);

    const isRecordingRef = useRef(false);
    const isAiSpeakingRef = useRef(false);
    const isActiveRef = useRef(isActive);
    const sessionConfigSentRef = useRef(false);

    // Keep isActive ref in sync
    useEffect(() => {
        isActiveRef.current = isActive;
    }, [isActive]);

    // ─── Audio Playback ─────────────────────────────────────
    const playAudio = useCallback(async (base64Audio: string, format: string = 'mp3') => {
        if (!base64Audio || !isActiveRef.current) return;

        onAiSpeaking?.(true);
        isAiSpeakingRef.current = true;
        setVoiceState('speaking');

        const mimeType = format === 'mp3' ? 'audio/mpeg' : 'audio/wav';
        const audioSrc = `data:${mimeType};base64,${base64Audio}`;
        const audio = new Audio(audioSrc);
        currentAudioRef.current = audio;

        return new Promise<void>((resolve) => {
            const cleanup = () => {
                onAiSpeaking?.(false);
                isAiSpeakingRef.current = false;
                currentAudioRef.current = null;
                if (isActiveRef.current) {
                    setVoiceState('listening');
                }
                resolve();
            };
            audio.onended = cleanup;
            audio.onerror = cleanup;
            audio.play().catch((err) => {
                console.error('[WS] Audio playback failed', err);
                cleanup();
            });
        });
    }, [onAiSpeaking]);

    // ─── WebSocket Message Handler ──────────────────────────
    const handleWsMessage = useCallback((event: MessageEvent) => {
        try {
            const data: WsMessage = JSON.parse(event.data);

            switch (data.event) {
                case 'ready':
                    console.log('[WS] Server ready');
                    break;

                case 'state':
                    if (data.state === 'listening') setVoiceState('listening');
                    if (data.state === 'thinking') setVoiceState('thinking');
                    if (data.state === 'speaking') setVoiceState('speaking');
                    break;

                case 'transcript':
                    console.log('[WS] Transcript:', data.text);
                    break;

                case 'answer':
                    if (data.text) {
                        onAiSubtitle?.(data.text);
                    }
                    if (data.audioBase64) {
                        playAudio(data.audioBase64, data.audioFormat || 'mp3').then(() => {
                            onAiSubtitle?.(null);
                        });
                    } else {
                        setTimeout(() => onAiSubtitle?.(null), 3000);
                    }
                    break;

                case 'error':
                    console.error('[WS] Server error:', data.message);
                    setError(data.message || 'AI processing error');
                    onAiSubtitle?.("Sorry, I couldn't process that.");
                    setTimeout(() => onAiSubtitle?.(null), 3000);
                    setVoiceState('listening');
                    break;

                case 'pong':
                    break;

                default:
                    console.log('[WS] Unknown event:', data.event);
            }
        } catch {
            console.error('[WS] Failed to parse message');
        }
    }, [onAiSubtitle, playAudio]);

    // ─── Send Config to WebSocket ───────────────────────────
    const sendConfig = useCallback(() => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                event: 'config',
                sessionId,
                videoTitle,
                notes,
                quizJson,
                tutorInstructions,
            }));
            sessionConfigSentRef.current = true;
            console.log('[WS] Config sent');
        }
    }, [sessionId, videoTitle, notes, quizJson, tutorInstructions]);

    // ─── Audio Streaming (ScriptProcessor) ──────────────────
    const startAudioCapture = useCallback(async () => {
        if (!isActiveRef.current) return;

        try {
            console.log('[WS] Starting audio capture...');
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    sampleRate: 16000,
                    channelCount: 1,
                    echoCancellation: true,
                    noiseSuppression: true,
                },
            });

            if (!isActiveRef.current) {
                stream.getTracks().forEach(t => t.stop());
                return;
            }

            streamRef.current = stream;

            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            const audioContext = new AudioContextClass({ sampleRate: 16000 });
            audioContextRef.current = audioContext;

            const source = audioContext.createMediaStreamSource(stream);

            const analyser = audioContext.createAnalyser();
            analyser.fftSize = 256;
            source.connect(analyser);
            analyserRef.current = analyser;

            const processor = audioContext.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = (e: AudioProcessingEvent) => {
                if (!isRecordingRef.current || isAiSpeakingRef.current) return;
                if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

                const inputData = e.inputBuffer.getChannelData(0);
                const pcm16 = new Int16Array(inputData.length);
                for (let i = 0; i < inputData.length; i++) {
                    const s = Math.max(-1, Math.min(1, inputData[i]));
                    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
                }
                wsRef.current.send(pcm16.buffer);
            };

            source.connect(processor);
            processor.connect(audioContext.destination);

            checkSilence();
            console.log('[WS] Audio capture started');
        } catch (err) {
            console.error('[WS] Audio init failed', err);
            setError('Could not access microphone');
        }
    }, []);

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
                console.log('🎤 [WS] Speech detected, streaming...');
                isRecordingRef.current = true;
            }
            if (silenceTimerRef.current) {
                clearTimeout(silenceTimerRef.current);
                silenceTimerRef.current = null;
            }
        } else {
            if (isRecordingRef.current && !silenceTimerRef.current) {
                silenceTimerRef.current = setTimeout(() => {
                    console.log('🛑 [WS] Silence detected, sending speech_end');
                    isRecordingRef.current = false;
                    silenceTimerRef.current = null;
                    if (wsRef.current?.readyState === WebSocket.OPEN) {
                        wsRef.current.send(JSON.stringify({ event: 'speech_end' }));
                    }
                }, SILENCE_DURATION);
            }
        }

        rafRef.current = requestAnimationFrame(checkSilence);
    }, []);

    const connectWebSocket = useCallback(() => {
        if (!isActiveRef.current || !sessionId) return;

        setConnectionState('connecting');
        setVoiceState('connecting');

        const wsUrl = `${WS_BASE_URL}/ws/ai-tutor`;
        console.log('[WS] Connecting to', wsUrl);

        const ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
            console.log('[WS] Connected');
            setConnectionState('connected');
            setError(null);
            reconnectAttemptRef.current = 0;
            sendConfig();
            startAudioCapture();
            keepaliveRef.current = setInterval(() => {
                if (ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify({ event: 'ping' }));
                }
            }, KEEPALIVE_INTERVAL);
        };

        ws.onmessage = handleWsMessage;

        ws.onclose = (e) => {
            console.log('[WS] Disconnected', e.code, e.reason);
            setConnectionState('disconnected');
            setVoiceState('idle');
            if (keepaliveRef.current) {
                clearInterval(keepaliveRef.current);
                keepaliveRef.current = null;
            }
            if (isActiveRef.current && e.code !== 1000) {
                const delay = Math.min(
                    RECONNECT_BASE_DELAY * Math.pow(2, reconnectAttemptRef.current),
                    RECONNECT_MAX_DELAY
                );
                reconnectAttemptRef.current++;
                setConnectionState('reconnecting');
                reconnectTimerRef.current = setTimeout(() => {
                    sessionConfigSentRef.current = false;
                    connectWebSocket();
                }, delay);
            }
        };

        ws.onerror = (e) => {
            console.error('[WS] Error', e);
            setError('WebSocket connection error');
        };
    }, [sessionId, sendConfig, startAudioCapture, handleWsMessage]);

    const cleanup = useCallback(() => {
        isRecordingRef.current = false;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        if (keepaliveRef.current) clearInterval(keepaliveRef.current);
        if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
        if (processorRef.current) { processorRef.current.disconnect(); processorRef.current = null; }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => { track.stop(); track.enabled = false; });
            streamRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close().catch(console.error);
            audioContextRef.current = null;
        }
        if (currentAudioRef.current) {
            currentAudioRef.current.pause();
            currentAudioRef.current.src = '';
            currentAudioRef.current = null;
        }
        if (wsRef.current) {
            wsRef.current.close(1000, 'Session ended');
            wsRef.current = null;
        }
        setVoiceState('idle');
        setConnectionState('disconnected');
    }, []);

    useEffect(() => {
        if (sessionId && isActive) {
            connectWebSocket();
        }
        return () => {
            isActiveRef.current = false;
            cleanup();
        };
    }, [sessionId, isActive, connectWebSocket, cleanup]);

    useEffect(() => {
        if (!isActive) {
            cleanup();
        }
    }, [isActive, cleanup]);

    return {
        voiceState,
        connectionState,
        isListening: voiceState === 'listening',
        isThinking: voiceState === 'thinking',
        isSpeaking: voiceState === 'speaking',
        error,
    };
};
