import React, { useRef } from "react";
import { Button } from "~/renderer/components/ui/button";
import { ContentHeader } from "~/renderer/layout/main";
import { BuiltinCommands } from "~/shared/constants/commands";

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

  const handleOpenConfiguration = () => {
    window.api.commands.executeCommand(
      BuiltinCommands.OPEN_CONFIGURATION_WINDOW,
    );
  };

  return (
    <div className="flex flex-col h-full">
      <ContentHeader
        title="Media Capture"
        subtitle="Capture and view display media"
        onSettingsClick={handleOpenConfiguration}
      />

      <div className="flex-1 p-6 overflow-auto">
        <div className="space-y-4">
          <Button onClick={handleStartCapture}>Start Capture</Button>
          <video ref={videoRef} className="w-full bg-black" controls />
        </div>
      </div>
    </div>
  );
}
