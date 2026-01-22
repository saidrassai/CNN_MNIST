import Link from 'next/link';

export default function Home() {
    return (
        <main className="flex flex-col items-center justify-center min-h-screen px-4 py-8">
            <div className="max-w-2xl w-full space-y-8 text-center text-slate-950">
                {/* Hero Section */}
                <div className="space-y-4">
                    <h1 className="text-5xl md:text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400">
                        CNN Feature Visualization
                    </h1>
                    <p className="text-xl text-slate-900">
                        Interactive exploration of a CNN trained on MNIST across 45 epochs
                    </p>
                </div>

                {/* Features */}
                <div className="grid md:grid-cols-3 gap-4 py-8">
                    {[
                        {
                            title: 'Draw Digits',
                            description: 'Sketch numbers with your mouse and watch the network react',
                            icon: '✏️',
                        },
                        {
                            title: 'Feature Maps',
                            description: 'Visualize internal layer activations as heatmaps',
                            icon: '🔥',
                        },
                        {
                            title: 'Timeline',
                            description: 'Scrub through 45 epochs of training progress',
                            icon: '⏱️',
                        },
                    ].map((feature) => (
                        <div
                            key={feature.title}
                            className="bg-slate-800/50 border border-slate-700 rounded-lg p-4 hover:border-slate-600 transition"
                        >
                            <div className="text-4xl mb-2">{feature.icon}</div>
                            <h3 className="font-semibold text-slate-100">{feature.title}</h3>
                            <p className="text-sm text-slate-400 mt-2">{feature.description}</p>
                        </div>
                    ))}
                </div>

                {/* CTA Button */}
                <div className="pt-8">
                    <Link
                        href="/visualizer"
                        className="inline-block px-8 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white font-semibold rounded-lg hover:shadow-lg hover:shadow-purple-500/50 transition transform hover:scale-105"
                    >
                        Launch Visualizer →
                    </Link>
                </div>

                {/* Info Section */}
                <div className="bg-slate-800/30 border border-slate-700 rounded-lg p-6 text-left space-y-4 mt-12">
                    <h2 className="text-2xl font-bold text-slate-100">About This Project</h2>
                    <div className="space-y-3 text-slate-300 text-sm">
                        <p>
                            <strong>Model:</strong> CNN with 2 convolutional layers (16 and 32 filters), max pooling, and
                            fully connected layers trained on MNIST.
                        </p>
                        <p>
                            <strong>Data:</strong> 45 model checkpoints captured throughout training, allowing you to
                            explore how the network evolves.
                        </p>
                        <p>
                            <strong>Visualization:</strong> Feature maps are rendered as 2D heatmaps using the Viridis
                            colormap for optimal perception.
                        </p>
                        <p>
                            <strong>Technology:</strong> Built with Next.js 15, React 18, TensorFlow.js, and Canvas API.
                        </p>
                    </div>
                </div>

                {/* Footer */}
                <div className="pt-8 text-slate-400 text-sm border-t border-slate-700">
                    <p>
                        Created with <span className="text-red-400">❤</span> for neural network visualization
                    </p>
                </div>
            </div>
        </main>
    );
}
