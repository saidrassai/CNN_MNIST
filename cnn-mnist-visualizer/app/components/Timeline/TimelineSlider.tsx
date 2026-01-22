'use client';

import { useState, useEffect } from 'react';

interface TimelineSliderProps {
    currentEpoch: number;
    onEpochChange: (epoch: number) => void;
    maxEpochs: number;
}

export function TimelineSlider({ currentEpoch, onEpochChange, maxEpochs }: TimelineSliderProps) {
    const [isPlaying, setIsPlaying] = useState(false);

    useEffect(() => {
        if (!isPlaying) return;

        const interval = setInterval(() => {
            onEpochChange(currentEpoch === maxEpochs - 1 ? 0 : currentEpoch + 1);
        }, 300); // 300ms per frame

        return () => clearInterval(interval);
    }, [isPlaying, maxEpochs, onEpochChange, currentEpoch]);

    return (
        <div className="space-y-4">
            {/* Controls */}
            <div className="flex items-center gap-3">
                <button
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="px-4 py-2 border border-blue-500/50 bg-blue-600/20 hover:bg-blue-600/40 text-blue-200 font-semibold rounded-lg transition flex items-center gap-2 backdrop-blur-sm shadow-sm"
                >
                    {isPlaying ? '⏸' : '▶'} {isPlaying ? 'Pause' : 'Play'}
                </button>

                <div className="flex-1 flex items-center gap-3">
                    <span className="text-sm text-slate-300 whitespace-nowrap">Epoch:</span>
                    <input
                        type="range"
                        min="0"
                        max={maxEpochs - 1}
                        value={currentEpoch}
                        onChange={(e) => {
                            setIsPlaying(false);
                            onEpochChange(parseInt(e.target.value));
                        }}
                        className="flex-1 cursor-pointer accent-blue-500"
                    />
                    <span className="text-lg font-semibold text-blue-300 min-w-12 text-right">
                        {currentEpoch}/{maxEpochs - 1}
                    </span>
                </div>
            </div>

            {/* Progress bars */}
            <div className="space-y-2">
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                        className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-200"
                        style={{ width: `${(currentEpoch / (maxEpochs - 1)) * 100}%` }}
                    />
                </div>

                {/* Milestone indicators */}
                <div className="text-xs text-slate-500 flex justify-between px-1">
                    <span>Epoch 0 (Init)</span>
                    <span>Epoch {Math.floor((maxEpochs - 1) / 2)} (Mid)</span>
                    <span>Epoch {maxEpochs - 1} (Final)</span>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div className="bg-slate-700/50 rounded p-2">
                    <div className="text-slate-400">Training</div>
                    <div className="text-blue-400 font-semibold">In Progress</div>
                </div>
                <div className="bg-slate-700/50 rounded p-2">
                    <div className="text-slate-400">Current</div>
                    <div className="text-blue-400 font-semibold">Epoch {currentEpoch}</div>
                </div>
                <div className="bg-slate-700/50 rounded p-2">
                    <div className="text-slate-400">Remaining</div>
                    <div className="text-blue-400 font-semibold">{maxEpochs - 1 - currentEpoch}</div>
                </div>
            </div>
        </div>
    );
}
