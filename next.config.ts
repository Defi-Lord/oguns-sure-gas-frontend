import type { NextConfig } from 'next';
const nativeBuild=process.env.MYSUREGAS_NATIVE_EXPORT==='1';
const nextConfig:NextConfig={
 env:{NEXT_PUBLIC_MONITORING_RELEASE:process.env.VERCEL_GIT_COMMIT_SHA??'unknown'},
 ...(nativeBuild?{output:'export' as const,trailingSlash:true,images:{unoptimized:true}}:{}),
};
export default nextConfig;
