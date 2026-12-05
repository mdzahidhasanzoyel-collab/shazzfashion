import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  allowedDevOrigins: ["blimp-storable-outline.ngrok-free.dev"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "wpblslhqdvabymgqbhrx.supabase.co",
        pathname: "/storage/v1/**",
      },
    ],
  },
}

export default nextConfig
