'use client';

interface NetworkInfoProps {
    epoch: number;
}

export function NetworkInfo({ epoch }: NetworkInfoProps) {
    const architectureInfo = [
        {
            layer: 'Input',
            shape: '[28, 28, 1]',
            params: 'N/A',
        },
        {
            layer: 'Conv2D',
            shape: '[26, 26, 16]',
            params: '160',
        },
        {
            layer: 'MaxPool',
            shape: '[13, 13, 16]',
            params: '0',
        },
        {
            layer: 'Conv2D',
            shape: '[11, 11, 32]',
            params: '4,640',
        },
        {
            layer: 'MaxPool',
            shape: '[5, 5, 32]',
            params: '0',
        },
        {
            layer: 'Flatten',
            shape: '[800]',
            params: '0',
        },
        {
            layer: 'Dense',
            shape: '[64]',
            params: '51,264',
        },
        {
            layer: 'Dense (Output)',
            shape: '[10]',
            params: '650',
        },
    ];

    return (
        <div className="space-y-4">
            <div>
                <h3 className="text-lg font-semibold text-slate-100 mb-2">Model Summary</h3>
                <div className="text-sm space-y-1 text-slate-300">
                    <p>
                        <span className="text-slate-400">Architecture:</span> CNN with 2 Conv layers
                    </p>
                    <p>
                        <span className="text-slate-400">Total Parameters:</span> <span className="text-blue-400 font-mono">56,714</span>
                    </p>
                    <p>
                        <span className="text-slate-400">Training:</span> Knowledge Distillation (15 teachers)
                    </p>
                    <p>
                        <span className="text-slate-400">Epoch:</span> <span className="text-blue-400 font-mono">{epoch}</span>
                    </p>
                </div>
            </div>

            <div className="border-t border-viz-panel-border/30 pt-4">
                <h4 className="text-sm font-semibold text-slate-200 mb-3">Layers</h4>
                <div className="text-xs space-y-1 max-h-64 overflow-y-auto">
                    {architectureInfo.map((info, i) => (
                        <div key={i} className="grid grid-cols-3 gap-2 bg-viz-grid-bg/50 p-2 rounded text-slate-300 border border-white/5">
                            <div className="font-mono">{info.layer}</div>
                            <div className="text-blue-400 text-center">{info.shape}</div>
                            <div className="text-right text-yellow-400">{info.params}</div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="bg-blue-600/10 border border-blue-400/20 rounded p-3 text-xs text-blue-200 backdrop-blur-sm">
                <p className="font-semibold mb-1">💡 Tip</p>
                <p>Scroll the timeline to see how these layers evolve during training</p>
            </div>
        </div>
    );
}
