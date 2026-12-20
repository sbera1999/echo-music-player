import React, { useEffect, useState } from 'react';
import { HandheldDevice } from './components/HandheldDevice';
import { StampWall } from './components/StampWall';
import { ChangelogWidget } from './components/ChangelogWidget';
import { playerService } from './services/playerService';

export const App: React.FC = () => {
  const [isMuted, setIsMuted] = useState<boolean>(playerService.getMuted());

  useEffect(() => {
    return playerService.subscribe(() => setIsMuted(playerService.getMuted()));
  }, []);

  const handleToggleMute = () => {
    playerService.toggleMute();
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center p-4 md:p-8 overflow-hidden select-none">
      <StampWall />
      <HandheldDevice isMuted={isMuted} onToggleMute={handleToggleMute} />
      <ChangelogWidget />
      <h1 className="sr-only">Echo — Backend Music Console</h1>
    </div>
  );
};

export default App;
