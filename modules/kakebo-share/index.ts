// Re-export the native module. On web, it will be resolved to KakeboShareModule.web.ts
// and on native platforms to KakeboShareModule.ts
export { default } from './src/KakeboShareModule';
export * from './src/KakeboShare.types';
