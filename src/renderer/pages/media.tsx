import React, { useRef } from "react";
import { Button } from "~/renderer/components/ui/button";

export default function MediaPage() {
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleStartCapture = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (error) {
      console.error("Error accessing display media.", error);
    }
  };

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Media Capture</h1>
      <Button onClick={handleStartCapture}>Start Capture</Button>
      <video ref={videoRef} className="w-full bg-black mt-4" controls />
    </div>
  );
}
