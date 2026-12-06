// A la web no hi ha fitxers compartits.
export default null as null | {
  takeSharedFile(): { name?: string; text?: string; error?: string } | null;
  addListener(event: 'onSharedFile', cb: () => void): { remove(): void };
};
