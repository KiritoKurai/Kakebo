export type KakeboShareModuleEvents = {
  onSharedFile: (params: { pending: boolean }) => void;
};

export type SharedFile = { name?: string; text?: string; error?: string };
