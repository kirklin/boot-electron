import { useCallback, useRef, useState } from "react";
import { AudioProcessor } from "~/renderer/utils/audio-processor";

export interface SystemAudioState {
  isEnabled: boolean;
  source?: string;
  stream: MediaStream | null;
  level: number;
  isProcessing: boolean;
  savedFilePath?: string;
}

export function useSystemAudio() {
  const [state, setState] = useState<SystemAudioState>({
    isEnabled: false,
    stream: null,
    level: 0,
    isProcessing: false,
  });

  // System audio refs
  const systemMediaRecorderRef = useRef<MediaRecorder | null>(null);
  const systemAudioContextRef = useRef<AudioContext | null>(null);
  const systemAnalyserRef = useRef<AnalyserNode | null>(null);
  const systemGainNodeRef = useRef<GainNode | null>(null);
  const systemAudioDataRef = useRef<Blob[]>([]);

  /**
   * @en Process system audio data and save
   * @zh 处理系统音频数据并保存
   */
  const processSystemAudioData = useCallback(async () => {
    if (systemAudioDataRef.current.length === 0) {
      console.log("No system audio data to process");
      return;
    }

    try {
      setState(prev => ({ ...prev, isProcessing: true }));

      const wavArrayBuffer = await AudioProcessor.processAudioToWAV(systemAudioDataRef.current);

      if (window.api?.file) {
        const savedPath = await window.api.file.saveAudioFile(wavArrayBuffer, "wav");
        if (savedPath) {
          console.log("System audio saved as WAV to:", savedPath);
          setState(prev => ({ ...prev, savedFilePath: savedPath }));
        }
      }
    } catch (decodeError) {
      console.error("Failed to decode system audio data:", decodeError);

      // WebM fallback
      const systemAudioBlob = new Blob(systemAudioDataRef.current, { type: "audio/webm" });
      const arrayBuffer = await systemAudioBlob.arrayBuffer();

      if (window.api?.file) {
        const savedPath = await window.api.file.saveAudioFile(arrayBuffer, "webm");
        if (savedPath) {
          console.log("System audio saved as WebM fallback to:", savedPath);
          setState(prev => ({ ...prev, savedFilePath: savedPath }));
        }
      }
    } finally {
      setState(prev => ({ ...prev, isProcessing: false }));
      systemAudioDataRef.current = [];
    }
  }, []);

  /**
   * @en Toggle system audio capture
   * @zh 切换系统音频捕获
   */
  const toggleSystemAudio = useCallback(async (volume: number = 100, isMuted: boolean = false) => {
    try {
      if (state.isEnabled && state.source) {
        // Stop system audio capture
        if (state.stream) {
          state.stream.getTracks().forEach(track => track.stop());
          setState(prev => ({ ...prev, stream: null }));
        }
        if (systemMediaRecorderRef.current && systemMediaRecorderRef.current.state !== "inactive") {
          systemMediaRecorderRef.current.stop();
        }

        if (systemAudioContextRef.current) {
          await systemAudioContextRef.current.close();
          systemAudioContextRef.current = null;
        }
        systemAnalyserRef.current = null;
        setState(prev => ({ ...prev, level: 0, isEnabled: false, source: undefined }));
      } else {
        // Start system audio capture
        console.log("Starting system audio capture...");

        // Clear previous saved file path when starting new recording
        setState(prev => ({ ...prev, savedFilePath: undefined }));

        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: false,
          audio: true,
        });

        const audioTracks = stream.getAudioTracks();
        if (audioTracks.length === 0) {
          stream.getTracks().forEach(track => track.stop());
          throw new Error("No audio tracks found. Please check 'Share audio' option.");
        }

        setState(prev => ({ ...prev, stream }));

        // Create audio context for visualization
        const systemAudioContext = new AudioContext();
        systemAudioContextRef.current = systemAudioContext;

        const systemAnalyser = systemAudioContext.createAnalyser();
        systemAnalyser.fftSize = 2048;
        systemAnalyser.smoothingTimeConstant = 0.2;
        systemAnalyser.minDecibels = -80;
        systemAnalyser.maxDecibels = -5;
        systemAnalyserRef.current = systemAnalyser;

        // Create gain node for volume control
        const systemGainNode = systemAudioContext.createGain();
        systemGainNode.gain.value = isMuted ? 0 : volume / 100;
        systemGainNodeRef.current = systemGainNode;

        // Create destination for recording
        const systemDestination = systemAudioContext.createMediaStreamDestination();

        const systemAudioSource = systemAudioContext.createMediaStreamSource(stream);
        systemAudioSource.connect(systemGainNode);
        systemGainNode.connect(systemAnalyser);
        systemGainNode.connect(systemDestination);

        const processedSystemStream = systemDestination.stream;

        // Setup MediaRecorder
        const systemRecorder = new MediaRecorder(processedSystemStream, {
          mimeType: "audio/webm",
        });
        systemMediaRecorderRef.current = systemRecorder;
        systemAudioDataRef.current = [];

        systemRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            systemAudioDataRef.current.push(event.data);
          }
        };

        systemRecorder.onstop = async () => {
          console.log("System audio recording stopped");
          setState(prev => ({ ...prev, level: 0 }));
          if (systemAudioContextRef.current) {
            await systemAudioContextRef.current.close();
            systemAudioContextRef.current = null;
          }
          systemAnalyserRef.current = null;
          await processSystemAudioData();
        };

        systemRecorder.start(1000);

        const sourceId = `system-audio-${Date.now()}`;
        setState(prev => ({ ...prev, isEnabled: true, source: sourceId }));
      }
    } catch (error) {
      console.error("Error toggling system audio:", error);
      console.warn(`System audio error: ${error instanceof Error ? error.message : String(error)}`);
    }
  }, [state.isEnabled, state.source, state.stream, processSystemAudioData]);

  /**
   * @en Update volume for system audio
   * @zh 更新系统音频音量
   */
  const setVolume = useCallback((volume: number, isMuted: boolean = false) => {
    if (systemGainNodeRef.current) {
      systemGainNodeRef.current.gain.value = isMuted ? 0 : volume / 100;
    }
  }, []);

  /**
   * @en Get system audio analyser for visualization
   * @zh 获取系统音频分析器用于可视化
   */
  const getAnalyser = useCallback(() => {
    return systemAnalyserRef.current;
  }, []);

  /**
   * @en Update audio level for visualization
   * @zh 更新音频电平用于可视化
   */
  const updateLevel = useCallback(() => {
    if (systemAnalyserRef.current) {
      const dataArray = new Uint8Array(systemAnalyserRef.current.frequencyBinCount);
      systemAnalyserRef.current.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
      setState(prev => ({ ...prev, level: average }));
    }

    if (systemMediaRecorderRef.current && systemMediaRecorderRef.current.state === "recording") {
      requestAnimationFrame(updateLevel);
    }
  }, []);

  /**
   * @en Open saved file in folder
   * @zh 在文件夹中打开保存的文件
   */
  const openFileInFolder = useCallback((filePath: string) => {
    if (window.api?.file) {
      window.api.file.openFileInFolder(filePath);
    }
  }, []);

  return {
    state,
    toggleSystemAudio,
    setVolume,
    getAnalyser,
    updateLevel,
    openFileInFolder,
  };
}
