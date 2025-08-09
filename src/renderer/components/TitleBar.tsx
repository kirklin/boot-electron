import React from "react";

export const TitleBar: React.FC = () => {
  return (
    <div
      className="fixed top-0 left-0 right-0 h-8 bg-transparent"
      style={{ WebkitAppRegion: "drag" }}
    />
  );
};
