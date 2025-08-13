import React, { useEffect, useRef } from "react";
import { Button } from "~/renderer/components/ui/button";
import { usePageHeader } from "~/renderer/layout/main";

export default function MediaPage() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const { setHeaderData } = usePageHeader();

  useEffect(() => {
    setHeaderData({
      title: "Media Capture",
      subtitle: "Capture and view display media",
    });

    return () => {
      setHeaderData({});
    };
  }, [setHeaderData]);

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
    <div className="p-6 h-full overflow-auto">
      <div className="space-y-4">
        <Button onClick={handleStartCapture}>Start Capture</Button>
        <video ref={videoRef} className="w-full bg-black" controls />
      </div>
    </div>
  );
}
