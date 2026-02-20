/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import GameCanvas from './components/GameCanvas';

export default function App() {
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4">
      <GameCanvas />
      
      <div className="mt-8 text-zinc-500 font-mono text-xs text-center max-w-md">
        <p className="mb-2">CONTROLS</p>
        <div className="flex justify-center gap-8">
          <div className="flex flex-col items-center gap-1">
            <div className="w-8 h-8 rounded border border-zinc-700 flex items-center justify-center">🖱️</div>
            <span>MOUSE MOVE</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-8 h-8 rounded border border-zinc-700 flex items-center justify-center">👆</div>
            <span>TOUCH DRAG</span>
          </div>
        </div>
      </div>
    </div>
  );
}

