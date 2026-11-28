import { pad } from './utils';

export class VideoRecorder {
  private recorder?: MediaRecorder;
  private chunks: Blob[] = [];

  constructor(private readonly canvas: HTMLCanvasElement) {}

  get isSupported() {
    return typeof MediaRecorder !== 'undefined' && typeof this.canvas.captureStream === 'function';
  }

  get isRecording() {
    return this.recorder?.state === 'recording';
  }

  async start() {
    if (this.isRecording) return;
    if (!this.isSupported) throw new Error('이 브라우저에서는 화면 녹화를 지원하지 않습니다.');

    const stream = this.canvas.captureStream(30);
    try {
      const mimeType = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((type) =>
        MediaRecorder.isTypeSupported(type)
      );
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6000000 });
      this.recorder = recorder;
      this.chunks = [];
      recorder.ondataavailable = ({ data }) => {
        if (data.size) this.chunks.push(data);
      };
      await new Promise<void>((resolve, reject) => {
        recorder.onstart = () => resolve();
        recorder.onerror = () => reject(new Error('화면 녹화를 시작하지 못했습니다.'));
        recorder.start();
      });
    } catch (error) {
      stream.getTracks().forEach((track) => track.stop());
      this.recorder = undefined;
      throw error;
    }
  }

  stop(): Promise<File | undefined> {
    const recorder = this.recorder;
    if (recorder?.state !== 'recording') return Promise.resolve(undefined);

    return new Promise((resolve, reject) => {
      recorder.onstop = () => {
        recorder.stream.getTracks().forEach((track) => track.stop());
        this.recorder = undefined;
        const chunks = this.chunks;
        this.chunks = [];
        if (!chunks.length) {
          reject(new Error('저장할 녹화 데이터가 없습니다.'));
          return;
        }
        const type = chunks[0].type || recorder.mimeType;
        const extension = type.startsWith('video/mp4') ? 'mp4' : 'webm';
        const date = new Date();
        const stamp = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
        const filename = `marble_roulette_${stamp}.${extension}`;
        resolve(new File(chunks, filename, { type }));
      };
      recorder.stop();
    });
  }
}
