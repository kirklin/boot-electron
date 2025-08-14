import React, { useEffect, useRef } from "react";
import { Button } from "~/renderer/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "~/renderer/components/ui/card";
import { Label } from "~/renderer/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/renderer/components/ui/select";
import { Slider } from "~/renderer/components/ui/slider";
import { useAudioRecording } from "~/renderer/hooks/useAudioRecording";
import { useSystemAudio } from "~/renderer/hooks/useSystemAudio";
import { usePageHeader } from "~/renderer/layout/main";
import { AudioProcessor } from "~/renderer/utils/audio-processor";

export default function AudioPage() {
  const { setHeaderData } = usePageHeader();

  const audioRecording = useAudioRecording();
  const systemAudio = useSystemAudio();

  // Canvas refs for waveform visualization
  const audioCanvasRef = useRef<HTMLCanvasElement>(null);
  const systemAudioCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setHeaderData({
      title: "Audio Capture",
      subtitle: "Advanced audio recording and analysis",
    });

    // Initialize audio devices
    audioRecording.initializeDevices();

    return () => {
      setHeaderData({});
    };
  }, [setHeaderData, audioRecording.initializeDevices]);

  // Audio waveform visualization
  useEffect(() => {
    const updateAudioWaveform = () => {
      const analyser = audioRecording.getAnalyser();
      if (analyser && audioCanvasRef.current && audioRecording.state.isRecording) {
        AudioProcessor.drawWaveform(audioCanvasRef.current, analyser, "#22c55e");
      }
      requestAnimationFrame(updateAudioWaveform);
    };

    if (audioRecording.state.isRecording) {
      updateAudioWaveform();
    }
  }, [audioRecording.state.isRecording, audioRecording.getAnalyser]);

  // System audio waveform visualization
  useEffect(() => {
    const updateSystemWaveform = () => {
      const analyser = systemAudio.getAnalyser();
      if (analyser && systemAudioCanvasRef.current && systemAudio.state.isEnabled) {
        AudioProcessor.drawWaveform(systemAudioCanvasRef.current, analyser, "#3b82f6");
        systemAudio.updateLevel();
      }
      requestAnimationFrame(updateSystemWaveform);
    };

    if (systemAudio.state.isEnabled) {
      updateSystemWaveform();
    }
  }, [systemAudio.state.isEnabled, systemAudio.getAnalyser, systemAudio.updateLevel]);

  const handleSystemAudioToggle = () => {
    systemAudio.toggleSystemAudio(audioRecording.config.volume, audioRecording.config.isMuted);
  };

  const handleVolumeChange = (value: number[]) => {
    const volume = value[0];
    audioRecording.setVolume(volume);
    systemAudio.setVolume(volume, audioRecording.config.isMuted);
  };

  const handleMuteToggle = () => {
    audioRecording.toggleMute();
    systemAudio.setVolume(audioRecording.config.volume, !audioRecording.config.isMuted);
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-4xl mx-auto p-6 space-y-6">

        {/* Recording Cards */}
        <div className="grid md:grid-cols-2 gap-6">

          {/* Microphone Recording */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                </svg>
                Microphone
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">

              <div className="space-y-2">
                <Label>Input Device</Label>
                <Select value={audioRecording.config.selectedDevice} onValueChange={audioRecording.setSelectedDevice}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select microphone" />
                  </SelectTrigger>
                  <SelectContent>
                    {audioRecording.devices.map(device => (
                      <SelectItem key={device.deviceId} value={device.deviceId}>
                        {device.label || `Device ${device.deviceId.slice(0, 8)}...`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <Button
                  onClick={audioRecording.state.isRecording ? audioRecording.stopRecording : audioRecording.startRecording}
                  variant={audioRecording.state.isRecording ? "destructive" : "default"}
                  disabled={!audioRecording.config.selectedDevice || audioRecording.state.isProcessing}
                >
                  {audioRecording.state.isRecording ? "Stop Recording" : "Start Recording"}
                </Button>

                {audioRecording.state.isRecording && (
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    <span className="font-mono">{formatDuration(audioRecording.state.duration)}</span>
                  </div>
                )}

                {audioRecording.state.isProcessing && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Processing
                  </div>
                )}
              </div>

              {audioRecording.state.isRecording && (
                <div className="space-y-2">
                  <Label className="text-xs">Audio Level</Label>
                  <div className="border rounded p-2 bg-muted/50">
                    <canvas
                      ref={audioCanvasRef}
                      width={400}
                      height={40}
                      className="w-full h-10"
                    />
                  </div>
                </div>
              )}

            </CardContent>
          </Card>

          {/* System Audio Recording */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                System Audio
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">

              <p className="text-sm text-muted-foreground">
                Record system sounds and application audio
              </p>

              <div className="flex items-center justify-between">
                <Button
                  onClick={handleSystemAudioToggle}
                  variant={systemAudio.state.isEnabled ? "destructive" : "default"}
                  disabled={systemAudio.state.isProcessing}
                >
                  {systemAudio.state.isEnabled ? "Stop Recording" : "Start Recording"}
                </Button>

                {systemAudio.state.isEnabled && (
                  <div className="flex items-center gap-2 text-sm">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    <span>Recording</span>
                  </div>
                )}

                {systemAudio.state.isProcessing && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Processing
                  </div>
                )}
              </div>

              {systemAudio.state.source && (
                <div className="text-xs text-muted-foreground">
                  Source:
                  {" "}
                  {systemAudio.state.source}
                </div>
              )}

              {systemAudio.state.isEnabled && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs">Audio Level</Label>
                    <span className="text-xs text-muted-foreground">
                      {Math.round((systemAudio.state.level / 255) * 100)}
                      %
                    </span>
                  </div>
                  <div className="border rounded p-2 bg-muted/50">
                    <canvas
                      ref={systemAudioCanvasRef}
                      width={400}
                      height={40}
                      className="w-full h-10"
                    />
                  </div>
                </div>
              )}

              <div className="bg-muted/50 rounded p-3 text-xs space-y-1">
                <p>1. Click Start</p>
                <p>2. Select screen/window to share</p>
                <p className="font-medium">3. Enable "Share audio" option</p>
                <p>4. Click Share</p>
              </div>

            </CardContent>
          </Card>

        </div>

        {/* Audio Controls */}
        <Card>
          <CardHeader>
            <CardTitle>Audio Controls</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>
                  Volume:
                  {audioRecording.config.volume}
                  %
                </Label>
                <Slider
                  value={[audioRecording.config.volume]}
                  onValueChange={handleVolumeChange}
                  max={100}
                  step={1}
                  className="w-full"
                />
              </div>
              <div className="space-y-2">
                <Label>Output</Label>
                <Button
                  onClick={handleMuteToggle}
                  variant={audioRecording.config.isMuted ? "destructive" : "outline"}
                  className="w-full"
                >
                  {audioRecording.config.isMuted ? "Unmute" : "Mute"}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Recording Saved */}
        {(audioRecording.state.savedFilePath || systemAudio.state.savedFilePath) && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Recording Saved
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="p-2 bg-muted rounded text-sm font-mono break-all">
                {audioRecording.state.savedFilePath || systemAudio.state.savedFilePath}
              </div>
              <Button
                onClick={() => {
                  const filePath = audioRecording.state.savedFilePath || systemAudio.state.savedFilePath;
                  if (filePath) {
                    if (audioRecording.state.savedFilePath) {
                      audioRecording.openFileInFolder(filePath);
                    } else {
                      systemAudio.openFileInFolder(filePath);
                    }
                  }
                }}
                variant="outline"
                className="w-full"
              >
                Show in Folder
              </Button>
            </CardContent>
          </Card>
        )}

      </div>
    </div>
  );
}
