"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RecorderErrorCode } from "@/lib/i18n";

export const MAX_RECORDING_SECONDS = 180; // 3 minutes (fits well under Vercel 4.5 MB limit)

export interface RecordedAudio {
  blob: Blob;
  mimeType: string;
  extension: string;
  durationSec: number;
  idempotencyKey: string;
  autoStopped?: boolean;
}

interface UseAudioRecorderOptions {
  onAutoStop?: (recorded: RecordedAudio) => void;
}

const DEFAULT_BARS = [0.15, 0.2, 0.25, 0.3, 0.25, 0.2, 0.15];

function extensionForMimeType(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes("mp4") || lower.includes("m4a") || lower.includes("aac")) {
    return "m4a";
  }
  if (lower.includes("ogg")) return "ogg";
  if (lower.includes("wav")) return "wav";
  return "webm";
}

function getPreferredMimeType(): { mimeType: string; extension: string } {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return { mimeType: "", extension: "webm" };
  }

  // Exact priority: audio/webm;codecs=opus -> audio/webm -> audio/mp4 -> browser default
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
  ];

  if (typeof MediaRecorder.isTypeSupported === "function") {
    for (const mimeType of candidates) {
      try {
        if (MediaRecorder.isTypeSupported(mimeType)) {
          return { mimeType, extension: extensionForMimeType(mimeType) };
        }
      } catch {
        // Ignore unsupported mimeType checks
      }
    }
  }

  return { mimeType: "", extension: "m4a" };
}

export function useAudioRecorder(options?: UseAudioRecorderOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [audioBars, setAudioBars] = useState<number[]>(DEFAULT_BARS);
  const [errorCode, setErrorCode] = useState<RecorderErrorCode | null>(null);
  const [isSupported, setIsSupported] = useState(true);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const isStoppingRef = useRef<boolean>(false);
  const onAutoStopRef = useRef<UseAudioRecorderOptions["onAutoStop"]>(
    options?.onAutoStop
  );
  onAutoStopRef.current = options?.onAutoStop;

  const mimeInfoRef = useRef<{ mimeType: string; extension: string }>({
    mimeType: "",
    extension: "webm",
  });

  // Web Audio visualizer refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const smoothedLevelRef = useRef<number>(0);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      setIsSupported(false);
    }
  }, []);

  const cleanupResources = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      streamRef.current = null;
    }
    smoothedLevelRef.current = 0;
    setAudioLevel(0);
    setAudioBars(DEFAULT_BARS);
  }, []);

  useEffect(() => {
    return () => {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore stop errors on unmount
        }
      }
      cleanupResources();
    };
  }, [cleanupResources]);

  const stopRecordingInternal = useCallback(
    (autoStopped: boolean): Promise<RecordedAudio | null> => {
      return new Promise((resolve) => {
        const recorder = mediaRecorderRef.current;
        if (!recorder || recorder.state === "inactive" || isStoppingRef.current) {
          if (!isStoppingRef.current) {
            cleanupResources();
            setIsRecording(false);
            setDurationSec(0);
          }
          resolve(null);
          return;
        }

        isStoppingRef.current = true;
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }

        const elapsedMs = Date.now() - startTimeRef.current;
        const finalDuration = Math.min(
          MAX_RECORDING_SECONDS,
          Math.max(1, Math.round(elapsedMs / 1000))
        );

        recorder.onstop = () => {
          const chunkType =
            chunksRef.current.find((chunk) => Boolean(chunk.type))?.type || "";
          const resolvedMime =
            recorder.mimeType || mimeInfoRef.current.mimeType || chunkType;

          const blob = resolvedMime
            ? new Blob(chunksRef.current, { type: resolvedMime })
            : new Blob(chunksRef.current);

          const effectiveMime = blob.type || resolvedMime || "audio/mp4";
          const extension = extensionForMimeType(effectiveMime);

          chunksRef.current = [];
          mediaRecorderRef.current = null;
          isStoppingRef.current = false;
          cleanupResources();
          setIsRecording(false);
          setDurationSec(0);

          if (blob.size === 0 || elapsedMs < 250) {
            setErrorCode("NO_SPEECH");
            resolve(null);
            return;
          }

          const idempotencyKey =
            typeof crypto !== "undefined" &&
            typeof crypto.randomUUID === "function"
              ? `voice:${crypto.randomUUID()}`
              : `voice:${Date.now()}_${blob.size}_${Math.random().toString(36).slice(2, 8)}`;

          resolve({
            blob,
            mimeType: effectiveMime,
            extension,
            durationSec: finalDuration,
            idempotencyKey,
            autoStopped,
          });
        };

        recorder.onerror = () => {
          chunksRef.current = [];
          mediaRecorderRef.current = null;
          isStoppingRef.current = false;
          cleanupResources();
          setIsRecording(false);
          setDurationSec(0);
          setErrorCode("SAVE_FAILED");
          resolve(null);
        };

        // Keep a brief 150ms tail buffer and explicitly requestData() before stop()
        // so the final spoken syllable and last audio chunk are never dropped.
        window.setTimeout(() => {
          if (recorder.state === "inactive") {
            isStoppingRef.current = false;
            return;
          }
          try {
            if (recorder.state === "recording") {
              recorder.requestData();
            }
          } catch {
            // Some browsers throw if requestData is unsupported in current state
          }
          try {
            recorder.stop();
          } catch {
            isStoppingRef.current = false;
            cleanupResources();
            setIsRecording(false);
            setDurationSec(0);
            resolve(null);
          }
        }, 150);
      });
    },
    [cleanupResources]
  );

  const stopRecording = useCallback(() => {
    return stopRecordingInternal(false);
  }, [stopRecordingInternal]);

  const startRecording = useCallback(async () => {
    setErrorCode(null);
    isStoppingRef.current = false;

    if (
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function" ||
      typeof MediaRecorder === "undefined"
    ) {
      setIsRecording(false);
      setDurationSec(0);
      setErrorCode("UNSUPPORTED");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;
      chunksRef.current = [];

      // Reset cleanly to idle if microphone disconnects or OS revokes permission mid-recording
      const audioTrack = stream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.onended = () => {
          if (mediaRecorderRef.current) {
            mediaRecorderRef.current.onstop = null;
            mediaRecorderRef.current.onerror = null;
            mediaRecorderRef.current = null;
          }
          chunksRef.current = [];
          isStoppingRef.current = false;
          cleanupResources();
          setIsRecording(false);
          setDurationSec(0);
          setErrorCode("DISCONNECTED");
        };
      }

      const preferred = getPreferredMimeType();
      mimeInfoRef.current = preferred;

      // Cap bitrate at 64 kbps so a full 3-minute recording stays ~1.4 MB (< 4.5 MB Vercel limit)
      let recorder: MediaRecorder;
      try {
        const recorderOptions: MediaRecorderOptions = {
          audioBitsPerSecond: 64000,
        };
        if (preferred.mimeType) {
          recorderOptions.mimeType = preferred.mimeType;
        }
        recorder = new MediaRecorder(stream, recorderOptions);
      } catch {
        recorder = preferred.mimeType
          ? new MediaRecorder(stream, { mimeType: preferred.mimeType })
          : new MediaRecorder(stream);
      }

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        chunksRef.current = [];
        mediaRecorderRef.current = null;
        isStoppingRef.current = false;
        cleanupResources();
        setIsRecording(false);
        setDurationSec(0);
        setErrorCode("RECORD_FAILED");
      };

      // Live voice level metering for reactive halo & equalizer bars
      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioContextClass) {
          const audioCtx = new AudioContextClass();
          if (audioCtx.state === "suspended") {
            audioCtx.resume().catch(() => {});
          }
          audioCtxRef.current = audioCtx;
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.78;
          source.connect(analyser);

          const timeData = new Uint8Array(analyser.frequencyBinCount);
          const freqData = new Uint8Array(analyser.frequencyBinCount);
          const weights = [0.6, 0.85, 1, 1.15, 1, 0.85, 0.6];

          const tickLevel = () => {
            analyser.getByteTimeDomainData(timeData);
            analyser.getByteFrequencyData(freqData);

            let sumSquares = 0;
            for (let i = 0; i < timeData.length; i++) {
              const normalized = (timeData[i] - 128) / 128;
              sumSquares += normalized * normalized;
            }
            const rms = Math.sqrt(sumSquares / timeData.length);
            const targetLevel = Math.min(1, rms * 4.5);
            smoothedLevelRef.current =
              smoothedLevelRef.current * 0.65 + targetLevel * 0.35;
            const currentLevel = smoothedLevelRef.current;
            setAudioLevel(currentLevel);

            const bandIndices = [2, 5, 9, 14, 20, 28, 38];
            const nextBars = bandIndices.map((bin, idx) => {
              const freqVal = (freqData[bin] ?? 0) / 255;
              return Math.max(
                0.14,
                Math.min(1, freqVal * 0.65 + currentLevel * weights[idx] * 0.85)
              );
            });
            setAudioBars(nextBars);

            rafRef.current = window.requestAnimationFrame(tickLevel);
          };
          rafRef.current = window.requestAnimationFrame(tickLevel);
        }
      } catch {
        // Fallback gracefully to CSS pulse if Web Audio API is blocked
      }

      // Collect chunks every 250ms so even short clips flush reliably across Chrome & iOS Safari
      recorder.start(250);
      startTimeRef.current = Date.now();
      setDurationSec(0);
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setDurationSec(Math.min(elapsed, MAX_RECORDING_SECONDS));

        if (elapsed >= MAX_RECORDING_SECONDS && !isStoppingRef.current) {
          void stopRecordingInternal(true).then((recorded) => {
            if (recorded && onAutoStopRef.current) {
              onAutoStopRef.current(recorded);
            }
          });
        }
      }, 250);
    } catch (err) {
      mediaRecorderRef.current = null;
      chunksRef.current = [];
      isStoppingRef.current = false;
      cleanupResources();
      setIsRecording(false);
      setDurationSec(0);

      const domErr = err as DOMException | undefined;
      if (
        domErr?.name === "NotAllowedError" ||
        domErr?.name === "PermissionDeniedError" ||
        domErr?.name === "SecurityError"
      ) {
        setErrorCode("PERMISSION_DENIED");
      } else if (
        domErr?.name === "NotFoundError" ||
        domErr?.name === "DevicesNotFoundError"
      ) {
        setErrorCode("NOT_FOUND");
      } else if (domErr?.name === "NotReadableError") {
        setErrorCode("IN_USE");
      } else {
        setErrorCode("START_FAILED");
      }
    }
  }, [cleanupResources, stopRecordingInternal]);

  const cancelRecording = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = null;
      recorder.onerror = null;
      try {
        recorder.stop();
      } catch {
        // Ignore
      }
    }
    chunksRef.current = [];
    mediaRecorderRef.current = null;
    isStoppingRef.current = false;
    cleanupResources();
    setIsRecording(false);
    setDurationSec(0);
    setErrorCode(null);
  }, [cleanupResources]);

  return {
    isRecording,
    durationSec,
    audioLevel,
    audioBars,
    errorCode,
    isSupported,
    clearError: () => setErrorCode(null),
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
