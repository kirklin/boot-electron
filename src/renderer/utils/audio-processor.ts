/**
 * @en Audio processing utilities for renderer process
 * @zh 渲染进程音频处理工具
 */
export class AudioProcessor {
  /**
   * @en Create WAV file from PCM data using proper encoding
   * @zh 使用正确编码从 PCM 数据创建 WAV 文件
   */
  static createWAVFromPCM(pcmData: Float32Array[], config: { sampleRate: number; numberOfChannels: number }): ArrayBuffer {
    const { sampleRate, numberOfChannels } = config;

    if (pcmData.length === 0) {
      throw new Error("No PCM data to convert");
    }

    const totalFrames = pcmData[0].length;
    const totalSamples = totalFrames * numberOfChannels;

    // Convert float32 PCM to int16 PCM
    const int16Data = new Int16Array(totalSamples);

    for (let frame = 0; frame < totalFrames; frame++) {
      for (let channel = 0; channel < numberOfChannels; channel++) {
        const channelIndex = Math.min(channel, pcmData.length - 1);
        const floatSample = pcmData[channelIndex][frame] || 0;
        // Convert float (-1 to 1) to int16 (-32768 to 32767)
        const int16Sample = Math.max(-32768, Math.min(32767, Math.floor(floatSample * 32767)));
        int16Data[frame * numberOfChannels + channel] = int16Sample;
      }
    }

    // Create WAV file with proper header
    const headerLength = 44;
    const dataLength = int16Data.length * 2; // 2 bytes per sample
    const buffer = new ArrayBuffer(headerLength + dataLength);
    const view = new DataView(buffer);

    // WAV header
    const writeString = (offset: number, string: string) => {
      for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
      }
    };

    writeString(0, "RIFF");
    view.setUint32(4, headerLength - 8 + dataLength, true); // File size
    writeString(8, "WAVE");
    writeString(12, "fmt ");
    view.setUint32(16, 16, true); // Format chunk size
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, numberOfChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate * numberOfChannels * 2, true); // Byte rate
    view.setUint16(32, numberOfChannels * 2, true); // Block align
    view.setUint16(34, 16, true); // bits per sample
    writeString(36, "data");
    view.setUint32(40, dataLength, true);

    // Copy PCM data
    const int16View = new Int16Array(buffer, headerLength);
    int16View.set(int16Data);

    return buffer;
  }

  /**
   * @en Draw real-time waveform visualization on canvas
   * @zh 在画布上绘制实时波形可视化
   */
  static drawWaveform(canvas: HTMLCanvasElement, analyser: AnalyserNode, color: string): void {
    const ctx = canvas.getContext("2d");
    if (!ctx || !analyser) {
      return;
    }

    const bufferLength = analyser.fftSize;
    const dataArray = new Float32Array(bufferLength);
    analyser.getFloatTimeDomainData(dataArray);

    // Clear canvas
    ctx.fillStyle = "rgb(250, 250, 250)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw waveform
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = color;
    ctx.beginPath();

    const sliceWidth = canvas.width / bufferLength;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
      const v = dataArray[i] * 0.5;
      const y = (v + 1) * canvas.height / 2;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }

      x += sliceWidth;
    }

    ctx.stroke();

    // Draw center line
    ctx.strokeStyle = "rgba(200, 200, 200, 0.5)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height / 2);
    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();

    // Calculate and display RMS level
    let rms = 0;
    for (let i = 0; i < bufferLength; i++) {
      rms += dataArray[i] * dataArray[i];
    }
    rms = Math.sqrt(rms / bufferLength);

    // Display level percentage
    ctx.fillStyle = color;
    ctx.font = "12px monospace";
    ctx.fillText(`Level: ${Math.round(rms * 100)}%`, 10, 20);
  }

  /**
   * @en Process WebM audio data to WAV format
   * @zh 处理 WebM 音频数据转换为 WAV 格式
   */
  static async processAudioToWAV(audioChunks: Blob[]): Promise<ArrayBuffer> {
    if (audioChunks.length === 0) {
      throw new Error("No audio data to process");
    }

    // Combine all audio chunks into a single blob
    const audioBlob = new Blob(audioChunks, { type: "audio/webm" });

    // Create temporary audio context for decoding
    const tempAudioContext = new AudioContext();
    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioBuffer = await tempAudioContext.decodeAudioData(arrayBuffer);

    // Extract PCM data from decoded audio buffer
    const pcmData: Float32Array[] = [];
    for (let channel = 0; channel < audioBuffer.numberOfChannels; channel++) {
      pcmData.push(audioBuffer.getChannelData(channel));
    }

    const audioConfig = {
      sampleRate: audioBuffer.sampleRate,
      numberOfChannels: audioBuffer.numberOfChannels,
    };

    // Create WAV file from extracted PCM data
    const wavArrayBuffer = AudioProcessor.createWAVFromPCM(pcmData, audioConfig);

    await tempAudioContext.close();
    return wavArrayBuffer;
  }
}
