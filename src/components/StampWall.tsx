import React from 'react';

export const StampWall: React.FC = () => {
  return (
    <div
      id="stamp-wall-bg"
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
    >
      {/* Clean, static background without click highlight or stamp spawning */}
    </div>
  );
};
