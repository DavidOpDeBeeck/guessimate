declare module '*.wav' {
  const url: import('./app/shared/sound-url').SoundUrl;
  export default url;
}
