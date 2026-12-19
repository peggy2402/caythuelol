'use client';

import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpegInstance: FFmpeg | null = null;
let ffmpegLoadPromise: Promise<FFmpeg> | null = null;

const CORE_BASE_URL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd';

async function getFFmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance && ffmpegInstance.loaded) {
    return ffmpegInstance;
  }
  if (ffmpegLoadPromise) {
    return ffmpegLoadPromise;
  }

  ffmpegLoadPromise = (async () => {
    const ffmpeg = new FFmpeg();
    await ffmpeg.load({
      coreURL: await toBlobURL(`${CORE_BASE_URL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${CORE_BASE_URL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
    ffmpegInstance = ffmpeg;
    return ffmpeg;
  })();

  try {
    return await ffmpegLoadPromise;
  } catch (err) {
    ffmpegLoadPromise = null;
    throw err;
  }
}

function getVideoDurationSeconds(file: File): Promise<number> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(60);
      return;
    }
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    const cleanup = () => {
      URL.revokeObjectURL(url);
      video.remove();
    };
    video.onloadedmetadata = () => {
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 60;
      cleanup();
      resolve(dur);
    };
    video.onerror = () => {
      cleanup();
      resolve(60);
    };
    video.src = url;
  });
}

/**
 * Nén video lớn (> 95MB, ví dụ .MOV quay từ iPhone) ngay trên trình duyệt sang MP4 H.264
 * để dung lượng nằm gọn dưới ngưỡng 100MB của Cloudinary Free mà vẫn giữ độ nét cao.
 */
export async function compressVideoForUpload(
  file: File,
  onProgress?: (percent: number) => void,
  targetSizeMb = 82,
): Promise<File> {
  const durationSec = await getVideoDurationSeconds(file);
  const ffmpeg = await getFFmpeg();

  const extMatch = file.name.match(/\.[a-z0-9]+$/i);
  const inputExt = extMatch ? extMatch[0].toLowerCase() : '.mov';
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const inputName = `input-${uniqueSuffix}${inputExt}`;
  const outputName = `output-${uniqueSuffix}.mp4`;

  // Tính bitrate video tối ưu để tổng dung lượng (~video + audio 128kbps) đạt ~targetSizeMb
  const targetTotalBits = targetSizeMb * 8 * 1024 * 1024;
  const audioBps = 128_000;
  const rawVideoKbps = Math.floor((targetTotalBits / Math.max(durationSec, 1) - audioBps) / 1000);
  const videoKbps = Math.max(600, Math.min(4500, rawVideoKbps));

  const progressHandler = ({ progress }: { progress: number }) => {
    if (!onProgress) return;
    const pct = Math.min(99, Math.max(0, Math.round((progress || 0) * 100)));
    onProgress(pct);
  };

  ffmpeg.on('progress', progressHandler);

  try {
    onProgress?.(1);
    await ffmpeg.writeFile(inputName, await fetchFile(file));

    const exitCode = await ffmpeg.exec([
      '-i',
      inputName,
      '-vf',
      "scale='min(1280,iw)':-2",
      '-r',
      '30',
      '-c:v',
      'libx264',
      '-preset',
      'ultrafast',
      '-tune',
      'fastdecode',
      '-pix_fmt',
      'yuv420p',
      '-b:v',
      `${videoKbps}k`,
      '-maxrate',
      `${Math.round(videoKbps * 1.25)}k`,
      '-bufsize',
      `${videoKbps * 2}k`,
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-movflags',
      '+faststart',
      outputName,
    ]);

    if (exitCode !== 0) {
      throw new Error(`Bộ nén trình duyệt thoát với mã lỗi ${exitCode}.`);
    }

    const data = await ffmpeg.readFile(outputName);
    const bytes = data instanceof Uint8Array ? new Uint8Array(data) : new Uint8Array();
    if (bytes.byteLength === 0) {
      throw new Error('Không đọc được dữ liệu video sau khi nén.');
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'video';
    onProgress?.(100);
    return new File([bytes], `${baseName}.mp4`, { type: 'video/mp4' });
  } finally {
    ffmpeg.off('progress', progressHandler);
    await ffmpeg.deleteFile(inputName).catch(() => {});
    await ffmpeg.deleteFile(outputName).catch(() => {});
  }
}
