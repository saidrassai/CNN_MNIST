/** @type {import('next').NextConfig} */
const nextConfig = {
    webpack: (config, { isServer }) => {
        config.experiments = {
            ...config.experiments,
            layers: true,
        };
        return config;
    },
    headers: async () => {
        return [
            {
                source: '/models/:path*',
                headers: [
                    {
                        key: 'Cache-Control',
                        value: 'public, max-age=31536000, immutable',
                    },
                    {
                        key: 'Content-Type',
                        value: 'application/octet-stream',
                    },
                ],
            },
        ];
    },
    staticPageGenerationTimeout: 300,
};

module.exports = nextConfig;
