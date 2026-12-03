/** @type {import('next').NextConfig} */
const nextConfig = {
  // A static export: `next build` writes plain HTML, CSS and JS to `out/`.
  // There is no server, so hosting costs nothing and all data stays in the
  // browser's localStorage.
  // https://nextjs.org/docs/app/guides/static-exports
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
}

export default nextConfig
