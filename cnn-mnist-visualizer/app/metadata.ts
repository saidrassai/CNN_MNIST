import { Metadata } from 'next';

export const sharedMetadata: Metadata = {
    title: {
        template: '%s | CNN MNIST Visualizer',
        default: 'CNN MNIST Feature Visualization',
    },
    description: 'Interactive visualization of CNN training across 45 epochs with feature map heatmaps',
    viewport: 'width=device-width, initial-scale=1',
    robots: 'index, follow',
    openGraph: {
        type: 'website',
        url: 'https://cnn-mnist-visualizer.vercel.app',
        title: 'CNN MNIST Feature Visualization',
        description: 'Explore neural network learning through interactive feature map visualization',
    },
};

export const pageConfig = {
    maxDuration: 60, // Vercel timeout
    revalidate: 3600, // ISR revalidation
};
