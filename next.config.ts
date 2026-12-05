import type { NextConfig } from "next";
import webpack from "webpack";

const nextConfig: NextConfig = {
  devIndicators: false,
  webpack: (config) => {
    // Browser polyfills required by @solana/web3.js (Buffer / process).
    // The pm-AMM adapter chunk loads lazily; the polyfills apply only to it.
    config.resolve.fallback = {
      ...(config.resolve.fallback ?? {}),
      buffer: require.resolve("buffer/"),
      process: require.resolve("process/browser.js"),
    };
    config.plugins.push(
      new webpack.ProvidePlugin({
        Buffer: ["buffer", "Buffer"],
        process: "process/browser.js",
      }),
    );
    return config;
  },
};

export default nextConfig;
