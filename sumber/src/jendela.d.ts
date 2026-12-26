/// <reference types="vite/client" />
/* Hal di luar kode kita yang menempel di window. */
interface Window {
  /* ada kalau game dibuka sebagai artifact Claude */
  claude?: any;
  /* pustaka PeerJS, dimuat hanya saat main dengan teman */
  Peer?: any;
  webkitAudioContext?: typeof AudioContext;
  webkitOfflineAudioContext?: typeof OfflineAudioContext;
  /* isi permainan, untuk mencoba-coba lewat konsol dan alat uji */
  rts: any;
}
interface EventTarget {
  closest?(s: string): any;
}
