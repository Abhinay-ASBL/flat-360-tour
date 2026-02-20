import type { NextConfig } from 'next';
import path from 'path';

const nextConfig: NextConfig = {
  // Fix workspace root detection when other lockfiles exist higher up the tree
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;
