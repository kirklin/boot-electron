import { useCallback, useRef, useState } from "react";
import { AudioProcessor } from "~/renderer/utils/audio-processor";

export interface AudioDevice {
  deviceId: string;
  label: string;
  kind: MediaDeviceKind;
  groupId: string;
}

export interface AudioRecordingConfig {
  volume: number;
  isMuted: boolean;
  selectedDevice?: string;
}

export interface AudioRecordingState {
  isRecording: boolean;
  duration: number;
  isProcessing: boolean;
  savedFilePath?: string;
}

export function useAudioRecording() {
  const [devices, setDevices] = useState<AudioDevice[]>([]);
  const [config, setConfig] = useState<AudioRecordingConfig>({
    volume: 100,
    isMuted: false,
  });
  const [state, setState] = useState<AudioRecordingState>({
    isRecording: false,
    duration: 0,
    isProcessing: false,
  });

  // Audio recording refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioDataRef = useRef<Blob[]>([]);

  /**
   * @en Initialize audio devices
   * @zh 初始化音频设备
   */
  const initializeDevices = useCallback(async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
      const deviceList = await navigator.mediaDevices.enumerateDevices();
      const audioDevices = deviceList.filter(device => device.kind === "audioinput");
      setDevices(audioDevices);

      if (audioDevices.length > 0 && !config.selectedDevice) {
        setConfig(prev => ({ ...prev, selectedDevice: audioDevices[0].deviceId }));
      }
    } catch (error) {
      console.error("Error accessing audio devices:", error);
    }
  }, [config.selectedDevice]);

  /**
   * @en Start audio recording
   * @zh 开始音频录制
   */
  const startRecording = useCallback(async () => {
    if (!config.selectedDevice) {
      return;
    }

    try {
      // Clear previous saved file path when starting new recording
      setState(prev => ({ ...prev, savedFilePath: undefined }));

      const constraints: MediaStreamConstraints = {
        audio: { deviceId: config.selectedDevice },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      // Create audio context for analysis and processing
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;

      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.3;
      analyser.minDecibels = -90;
      analyser.maxDecibels = -10;
      analyserRef.current = analyser;

      // Create gain node for volume control
      const gainNode = audioContext.createGain();
      gainNode.gain.value = config.isMuted ? 0 : config.volume / 100;
      gainNodeRef.current = gainNode;

      // Create destination node for processed audio recording
      const destination = audioContext.createMediaStreamDestination();

      const source = audioContext.createMediaStreamSource(stream);
      source.connect(gainNode);
      gainNode.connect(analyser);
      gainNode.connect(destination);

      // Use processed stream for recording
      const processedStream = destination.stream;

      // Setup MediaRecorder
      const mediaRecorder = new MediaRecorder(processedStream, {
        mimeType: "audio/webm",
      });
      mediaRecorderRef.current = mediaRecorder;
      audioDataRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioDataRef.current.push(event.data);
        }
      };

      mediaRecorder.start(100);
      setState(prev => ({ ...prev, isRecording: true, savedFilePath: undefined }));

      // Start duration timer
      let duration = 0;
      recordingIntervalRef.current = setInterval(() => {
        duration += 1;
        setState(prev => ({ ...prev, duration }));
      }, 1000);

      console.log("Audio recording started");
    } catch (error) {
      console.error("Error starting recording:", error);
    }
  }, [config]);

  /**
   * @en Stop recording and process audio
   * @zh 停止录制并处理音频
   */
  const stopRecording = useCallback(async () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }

    analyserRef.current = null;

    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }

    setState(prev => ({ ...prev, isRecording: false, duration: 0 }));

    console.log("Audio recording stopped");

    // Process audio data
    if (audioDataRef.current.length > 0) {
      setState(prev => ({ ...prev, isProcessing: true }));

      try {
        const wavArrayBuffer = await AudioProcessor.processAudioToWAV(audioDataRef.current);

        if (window.api?.file) {
          const savedPath = await window.api.file.saveAudioFile(wavArrayBuffer, "wav");
          if (savedPath) {
            console.log("Audio saved as WAV to:", savedPath);
            setState(prev => ({ ...prev, savedFilePath: savedPath }));
          }
        }
      } catch (error) {
        console.error("Error processing audio data:", error);
        // Fallback: save as WebM
        const audioBlob = new Blob(audioDataRef.current, { type: "audio/webm" });
        const arrayBuffer = await audioBlob.arrayBuffer();

        if (window.api?.file) {
          const savedPath = await window.api.file.saveAudioFile(arrayBuffer, "webm");
          if (savedPath) {
            console.log("Audio saved as WebM fallback to:", savedPath);
            setState(prev => ({ ...prev, savedFilePath: savedPath }));
          }
        }
      } finally {
        setState(prev => ({ ...prev, isProcessing: false }));
        // Close audio context
        if (audioContextRef.current) {
          await audioContextRef.current.close();
          audioContextRef.current = null;
        }
      }
    }
  }, []);

  /**
   * @en Update volume
   * @zh 更新音量
   */
  const setVolume = useCallback((volume: number) => {
    setConfig(prev => ({ ...prev, volume }));
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = config.isMuted ? 0 : volume / 100;
    }
  }, [config.isMuted]);

  /**
   * @en Toggle mute
   * @zh 切换静音
   */
  const toggleMute = useCallback(() => {
    const newMuted = !config.isMuted;
    setConfig(prev => ({ ...prev, isMuted: newMuted }));
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = newMuted ? 0 : config.volume / 100;
    }
  }, [config.isMuted, config.volume]);

  /**
   * @en Set selected device
   * @zh 设置选中的设备
   */
  const setSelectedDevice = useCallback((deviceId: string) => {
    setConfig(prev => ({ ...prev, selectedDevice: deviceId }));
  }, []);

  /**
   * @en Get audio analyser for visualization
   * @zh 获取音频分析器用于可视化
   */
  const getAnalyser = useCallback(() => {
    return analyserRef.current;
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
    devices,
    config,
    state,
    initializeDevices,
    startRecording,
    stopRecording,
    setVolume,
    toggleMute,
    setSelectedDevice,
    getAnalyser,
    openFileInFolder,
  };
}
