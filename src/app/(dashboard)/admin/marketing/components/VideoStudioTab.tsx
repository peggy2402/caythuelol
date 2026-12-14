'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Play,
  Square,
  Download,
  UploadCloud,
  Sparkles,
  Volume2,
  Mic,
  Image as ImageIcon,
  Loader2,
  Subtitles,
  Wand2,
  Copy,
  ExternalLink,
  Send,
  RefreshCw,
  Bot,
  SlidersHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import type { GameDefinition } from '@/lib/games';
import GameGroupPicker from './GameGroupPicker';
import {
  VIDEO_TEMPLATE_PRESETS,
  type AiModelItem,
  type SocialMediaType,
  type VideoSceneScript,
} from '../types';

interface Props {
  onSendToScheduler: (payload: {
    title: string;
    caption: string;
    mediaUrl: string;
    mediaType: SocialMediaType;
  }) => void;
  onOpenAiConfig?: () => void;
}

const DURATION = 35.0;
const W = 1080;
const H = 1920;

const DEFAULT_IMAGES = {
  scene1: '/images/games/lol-card.jpg',
  scene2: '/images/games/val-card.jpg',
  scene3: '/images/games/aov-card.jpg',
  scene4: '/og-image.png',
  logo: '/logo.png',
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOutCubic = (t: number) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

const PARTICLES = Array.from({ length: 85 }, (_, i) => ({
  x: ((i * 197.3) % 1) * W,
  y: ((i * 313.7) % 1) * H,
  r: 1.6 + ((i * 17.1) % 3.6),
  vx: (((i * 29.7) % 1) - 0.5) * 34,
  vy: -24 - ((i * 43.3) % 72),
  alpha: 0.25 + ((i * 11.3) % 0.6),
  cyan: i % 2 === 0,
}));

export default function VideoStudioTab({ onSendToScheduler, onOpenAiConfig }: Props) {
  const [presetId, setPresetId] = useState(VIDEO_TEMPLATE_PRESETS[0].id);
  const [scenes, setScenes] = useState<VideoSceneScript[]>(VIDEO_TEMPLATE_PRESETS[0].scenes);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);
  const [scriptTitle, setScriptTitle] = useState(VIDEO_TEMPLATE_PRESETS[0].defaultTitle);
  const [scriptCaption, setScriptCaption] = useState(VIDEO_TEMPLATE_PRESETS[0].defaultCaption);
  const [genGameValue, setGenGameValue] = useState('Chung');
  const [genGameObj, setGenGameObj] = useState<GameDefinition | null>(null);
  const [genGoal, setGenGoal] = useState<
    'BRAND' | 'RANK_BOOST' | 'COACHING' | 'VIP_PROMO' | 'RECRUIT_BOOSTER' | 'TRENDING'
  >('BRAND');
  const [genTopic, setGenTopic] = useState('');
  const [aiModels, setAiModels] = useState<AiModelItem[]>([]);
  const [selectedModelId, setSelectedModelId] = useState<string>('AUTO');
  const [generating, setGenerating] = useState(false);
  const [lastGenBadge, setLastGenBadge] = useState<{ label: string; isAi: boolean } | null>(null);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [enableMusic, setEnableMusic] = useState(true);
  const [musicVolume, setMusicVolume] = useState(100);
  const [musicPreset, setMusicPreset] = useState<
    'esports' | 'cyberpunk' | 'phonk' | 'cinematic' | 'custom'
  >('esports');
  const [musicFileName, setMusicFileName] = useState('');
  const [voVolume, setVoVolume] = useState(130);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState('');
  const [voFileName, setVoFileName] = useState('');
  const [ttsVoice, setTtsVoice] = useState<
    'vi-VN-NamMinhNeural' | 'vi-VN-HoaiMyNeural' | 'google-fast'
  >('vi-VN-NamMinhNeural');
  const [ttsRate, setTtsRate] = useState<'+0%' | '+10%'>('+0%');
  const [generatingTts, setGeneratingTts] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioNodesRef = useRef<AudioNode[]>([]);
  const musicGainRef = useRef<GainNode | null>(null);
  const voGainRef = useRef<GainNode | null>(null);
  const customVoBufferRef = useRef<AudioBuffer | null>(null);
  const customMusicBufferRef = useRef<AudioBuffer | null>(null);
  const rafRef = useRef<number | null>(null);
  const isPlayingRef = useRef(false);
  const timelineTrackRef = useRef<HTMLDivElement | null>(null);

  const seekToRatio = useCallback(
    (clientX: number) => {
      if (isExporting || !timelineTrackRef.current) return;
      const rect = timelineTrackRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = clamp((clientX - rect.left) / rect.width, 0, 1);
      stopPreview();
      setCurrentTime(Math.round(ratio * DURATION * 10) / 10);
    },
    [isExporting],
  );

  useEffect(() => {
    let alive = true;
    apiFetch('/admin/ai/models')
      .then((res) => {
        if (alive && Array.isArray(res?.models)) {
          setAiModels(res.models.filter((m: AiModelItem) => m.isActive));
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const loadImage = useCallback((key: string, src: string, onReady?: () => void) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => {
      imagesRef.current[key] = im;
      onReady?.();
    };
    im.src = src;
  }, []);

  const renderFrame = useCallback(
    (t: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const imgs = imagesRef.current;

      const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      };

      const drawCover = (img: HTMLImageElement | undefined, scale = 1, ox = 0, oy = 0, alpha = 1) => {
        if (!img || !img.complete || !img.naturalWidth) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        const ir = img.naturalWidth / img.naturalHeight;
        const cr = W / H;
        let dw = W * scale;
        let dh = dw / ir;
        if (ir > cr) {
          dh = H * scale;
          dw = dh * ir;
        }
        ctx.drawImage(img, (W - dw) / 2 + ox, (H - dh) / 2 + oy, dw, dh);
        ctx.restore();
      };

      const drawParticles = (intensity = 1) => {
        ctx.save();
        for (const p of PARTICLES) {
          const px = (((p.x + p.vx * t) % W) + W) % W;
          const py = (((p.y + p.vy * t) % H) + H) % H;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.cyan
            ? `rgba(34,211,238,${p.alpha * intensity})`
            : `rgba(59,130,246,${p.alpha * intensity})`;
          ctx.fill();
        }
        ctx.restore();
      };

      const drawTopBrandBar = (alpha = 0.92) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        const y = 74;
        if (imgs.logo?.complete) {
          ctx.drawImage(imgs.logo, 64, y - 24, 52, 52);
        }
        ctx.font = '900 32px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'left';
        ctx.fillText('LEORANK', 128, y + 12);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('GG', 292, y + 12);

        ctx.fillStyle = 'rgba(6, 182, 212, 0.16)';
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
        ctx.lineWidth = 2;
        roundRect(W - 310, y - 20, 246, 44, 22);
        ctx.fill();
        ctx.stroke();
        ctx.font = '700 20px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillStyle = '#a5f3fc';
        ctx.textAlign = 'center';
        ctx.fillText('LEORANKGG.VN', W - 187, y + 8);
        ctx.restore();
      };

      const drawSubtitle = (text: string, progress: number) => {
        if (!showSubtitles || !text) return;
        const alpha = Math.min(clamp(progress * 8, 0, 1), clamp((1 - progress) * 10, 0, 1));
        if (alpha <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = alpha;
        const font = '700 36px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.font = font;
        const words = text.split(' ');
        const lines: string[] = [];
        let line = '';
        for (const w of words) {
          const test = line ? `${line} ${w}` : w;
          if (ctx.measureText(test).width > W - 160 && line) {
            lines.push(line);
            line = w;
          } else {
            line = test;
          }
        }
        if (line) lines.push(line);

        const lineH = 50;
        const boxH = lines.length * lineH + 44;
        const boxY = H - 170 - boxH;
        ctx.fillStyle = 'rgba(3, 7, 18, 0.8)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 2;
        roundRect(56, boxY, W - 112, boxH, 24);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        lines.forEach((ln, idx) => ctx.fillText(ln, W / 2, boxY + 52 + idx * lineH));
        ctx.restore();
      };

      // Clear background
      ctx.fillStyle = '#030712';
      ctx.fillRect(0, 0, W, H);

      const s1 = scenes[0];
      const s2 = scenes[1];
      const s3 = scenes[2];
      const s4 = scenes[3];
      const s5 = scenes[4];

      const drawFittedText = (
        text: string,
        x: number,
        y: number,
        maxWidth: number,
        weight: number,
        baseSize: number,
        minSize: number,
        maxLines = 2,
      ) => {
        const clean = String(text || '').trim();
        if (!clean) return;
        const family = '-apple-system, BlinkMacSystemFont, sans-serif';
        let size = baseSize;
        ctx.font = `${weight} ${size}px ${family}`;

        // 1. Try single line with gentle shrink down to ~72% of baseSize
        const singleLineFloor = Math.max(minSize, Math.round(baseSize * 0.72));
        while (ctx.measureText(clean).width > maxWidth && size > singleLineFloor) {
          size -= 2;
          ctx.font = `${weight} ${size}px ${family}`;
        }
        if (ctx.measureText(clean).width <= maxWidth || maxLines <= 1) {
          ctx.fillText(clean, x, y, maxWidth);
          return;
        }

        // 2. Wrap into balanced lines (up to maxLines)
        const words = clean.split(/\s+/);
        let lines: string[] = [];
        const wrapAtSize = (sz: number): string[] => {
          ctx.font = `${weight} ${sz}px ${family}`;
          const out: string[] = [];
          let cur = '';
          for (const w of words) {
            const test = cur ? `${cur} ${w}` : w;
            if (ctx.measureText(test).width > maxWidth && cur) {
              out.push(cur);
              cur = w;
            } else {
              cur = test;
            }
          }
          if (cur) out.push(cur);
          return out;
        };

        lines = wrapAtSize(size);
        while (lines.length > maxLines && size > minSize) {
          size -= 2;
          lines = wrapAtSize(size);
        }
        if (lines.length > maxLines) {
          lines = [...lines.slice(0, maxLines - 1), lines.slice(maxLines - 1).join(' ')];
        }

        const lineH = Math.round(size * 1.18);
        const startY = y - ((lines.length - 1) * lineH) / 2;
        lines.forEach((line, idx) => {
          ctx.fillText(line, x, startY + idx * lineH, maxWidth);
        });
      };

      const TEXT_MAX_W = W - 128; // 952px safe zone (64px margin each side)

      if (t < 5) {
        const p = t / 5;
        drawCover(imgs.scene1, lerp(1.04, 1.2, easeInOutCubic(p)), 0, lerp(10, -25, p), 0.9);
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, 'rgba(2,12,36,0.72)');
        g.addColorStop(0.5, 'rgba(0,40,100,0.22)');
        g.addColorStop(1, 'rgba(2,6,23,0.94)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        drawParticles(0.55);

        const a = easeOutCubic(clamp((t - 0.4) / 0.8, 0, 1));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        drawFittedText(s1.subline, W / 2, 300 + (1 - a) * 28, TEXT_MAX_W, 800, 32, 22, 2);
        ctx.fillStyle = '#ffffff';
        drawFittedText(s1.headline, W / 2, 405 + (1 - a) * 28, TEXT_MAX_W, 900, 68, 42, 2);
        ctx.restore();

        drawTopBrandBar(0.8);
        drawSubtitle(s1.vo, p);
      } else if (t < 12) {
        const lt = t - 5;
        const p = lt / 7;
        drawCover(imgs.scene2, lerp(1.22, 1.05, easeOutCubic(p)), 0, lerp(-25, 15, p), 0.9);
        ctx.save();
        ctx.translate(W / 2, H * 0.44);
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.rotate(lt * (i % 2 === 0 ? 0.55 : -0.4) + i);
          ctx.strokeStyle = i === 0 ? 'rgba(34,211,238,0.65)' : 'rgba(0,119,255,0.45)';
          ctx.lineWidth = 4 - i;
          ctx.setLineDash([80 + i * 40, 45]);
          ctx.beginPath();
          ctx.arc(0, 0, 290 + i * 56, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();

        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, 'rgba(2,10,30,0.75)');
        g.addColorStop(0.5, 'rgba(0,60,160,0.2)');
        g.addColorStop(1, 'rgba(2,6,23,0.94)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        drawParticles(0.95);

        const rev = easeOutCubic(clamp((lt - 0.6) / 1.0, 0, 1));
        ctx.save();
        ctx.globalAlpha = rev;
        const lSize = lerp(170, 220, rev);
        if (imgs.logo?.complete) {
          ctx.shadowColor = 'rgba(34,211,238,0.85)';
          ctx.shadowBlur = 45;
          ctx.drawImage(imgs.logo, W / 2 - lSize / 2, H * 0.44 - lSize / 2 - 20, lSize, lSize);
          ctx.shadowBlur = 0;
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        drawFittedText(s2.headline, W / 2, H * 0.44 + 170, TEXT_MAX_W, 900, 74, 42, 2);
        ctx.fillStyle = '#67e8f9';
        drawFittedText(s2.subline, W / 2, H * 0.44 + 255, TEXT_MAX_W, 700, 32, 22, 2);
        ctx.restore();

        drawTopBrandBar(0.95);
        drawSubtitle(s2.vo, p);
      } else if (t < 21) {
        const lt = t - 12;
        const p = lt / 9;
        drawCover(imgs.scene3, lerp(1.25, 1.06, easeOutCubic(p)), lerp(-50, 50, p), 0, 0.88);
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, 'rgba(2,8,28,0.82)');
        g.addColorStop(0.5, 'rgba(0,40,120,0.24)');
        g.addColorStop(1, 'rgba(2,6,23,0.95)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        drawParticles(0.8);

        const a = easeOutCubic(clamp(lt / 0.8, 0, 1));
        ctx.save();
        ctx.globalAlpha = a;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        drawFittedText(s3.headline, W / 2, 355, TEXT_MAX_W, 900, 58, 38, 2);
        ctx.fillStyle = '#38bdf8';
        drawFittedText(s3.subline, W / 2, 435, TEXT_MAX_W, 700, 30, 22, 2);
        ctx.restore();

        drawTopBrandBar(0.95);
        drawSubtitle(s3.vo, p);
      } else if (t < 29) {
        const lt = t - 21;
        const p = lt / 8;
        const bg = ctx.createRadialGradient(W / 2, H * 0.36, 40, W / 2, H * 0.4, H * 0.75);
        bg.addColorStop(0, '#0b2452');
        bg.addColorStop(0.5, '#051028');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        drawParticles(0.65);

        ctx.save();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        drawFittedText(s4.subline, W / 2, 220, TEXT_MAX_W, 800, 28, 20, 2);
        ctx.fillStyle = '#ffffff';
        drawFittedText(s4.headline, W / 2, 305, TEXT_MAX_W, 900, 56, 36, 2);
        ctx.restore();

        const frameW = 960;
        const frameH = 540;
        const fx = (W - frameW) / 2;
        const fy = 390 + Math.sin(lt * 2.2) * 10;
        ctx.save();
        ctx.shadowColor = 'rgba(0,119,255,0.45)';
        ctx.shadowBlur = 45;
        ctx.fillStyle = '#090d16';
        ctx.strokeStyle = 'rgba(56,189,248,0.6)';
        ctx.lineWidth = 3;
        roundRect(fx, fy, frameW, frameH, 28);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.save();
        roundRect(fx + 4, fy + 4, frameW - 8, frameH - 8, 24);
        ctx.clip();
        if (imgs.scene4?.complete) {
          ctx.drawImage(imgs.scene4, fx + 4, fy + 4, frameW - 8, frameH - 8);
        }
        ctx.restore();
        ctx.restore();

        const features = [
          { title: 'Đặt Dịch Vụ Dễ Dàng', desc: 'Chọn tựa game, bậc rank & Booster trực tiếp', delay: 0.7 },
          { title: 'Theo Dõi Tiến Độ Minh Bạch', desc: 'Cập nhật trực tiếp trên Dashboard & Chat 24/7', delay: 1.5 },
          { title: 'Cơ Chế Ký Quỹ Escrow', desc: 'Bảo vệ quyền lợi giao dịch cho cả hai bên', delay: 2.3 },
        ];
        features.forEach((f, idx) => {
          const fp = easeOutCubic(clamp((lt - f.delay) / 0.7, 0, 1));
          if (fp <= 0.01) return;
          const by = 1000 + idx * 145 + (1 - fp) * 35;
          ctx.save();
          ctx.globalAlpha = fp;
          ctx.fillStyle = 'rgba(15,23,42,0.9)';
          ctx.strokeStyle = idx === 2 ? 'rgba(34,211,238,0.7)' : 'rgba(59,130,246,0.45)';
          ctx.lineWidth = 2;
          roundRect(76, by, W - 152, 120, 22);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = idx === 2 ? '#22d3ee' : '#3b82f6';
          roundRect(96, by + 26, 8, 68, 4);
          ctx.fill();
          ctx.textAlign = 'left';
          ctx.font = '800 34px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(f.title, 128, by + 56);
          ctx.font = '500 26px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText(f.desc, 128, by + 95);
          ctx.restore();
        });

        drawTopBrandBar(0.95);
        drawSubtitle(s4.vo, p);
      } else {
        const lt = t - 29;
        const p = clamp(lt / 6, 0, 1);
        const bg = ctx.createRadialGradient(W / 2, H * 0.42, 20, W / 2, H * 0.42, H * 0.7);
        bg.addColorStop(0, '#0c2d6b');
        bg.addColorStop(0.45, '#051230');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        drawParticles(1.0);

        const rev = easeOutCubic(clamp(lt / 0.9, 0, 1));
        const lSize = 250 * (1 + Math.sin(lt * 3.5) * 0.025);
        ctx.save();
        ctx.globalAlpha = rev;
        if (imgs.logo?.complete) {
          ctx.shadowColor = 'rgba(34,211,238,0.9)';
          ctx.shadowBlur = 60;
          ctx.drawImage(imgs.logo, W / 2 - lSize / 2, H * 0.36 - lSize / 2, lSize, lSize);
          ctx.shadowBlur = 0;
        }
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        drawFittedText(s5.headline, W / 2, H * 0.36 + 225, TEXT_MAX_W, 900, 88, 46, 2);
        ctx.fillStyle = '#38bdf8';
        drawFittedText(s5.subline, W / 2, H * 0.36 + 315, TEXT_MAX_W, 800, 38, 24, 2);

        const pillW = 720;
        const pillH = 92;
        const px = (W - pillW) / 2;
        const py = H * 0.36 + 380;
        const pg = ctx.createLinearGradient(px, py, px + pillW, py);
        pg.addColorStop(0, '#0077ff');
        pg.addColorStop(1, '#06b6d4');
        ctx.fillStyle = pg;
        roundRect(px, py, pillW, pillH, 46);
        ctx.fill();
        ctx.font = '800 36px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('Khám phá ngay: www.leorankgg.vn', W / 2, py + 58);
        ctx.restore();

        drawSubtitle(s5.vo, p);
      }

      // Transition energy flashes
      [5, 12, 21, 29].forEach((mark) => {
        const dt = Math.abs(t - mark);
        if (dt < 0.32) {
          const a = Math.pow(1 - dt / 0.32, 2) * 0.8;
          ctx.fillStyle = `rgba(56, 189, 248, ${a})`;
          ctx.fillRect(0, 0, W, H);
        }
      });
    },
    [scenes, showSubtitles],
  );

  useEffect(() => {
    Object.entries(DEFAULT_IMAGES).forEach(([k, src]) => {
      loadImage(k, src, () => renderFrame(0));
    });
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      audioNodesRef.current.forEach((n) => {
        try {
          (n as any).stop?.();
        } catch {}
      });
      if (audioCtxRef.current) {
        try {
          audioCtxRef.current.close();
        } catch {}
      }
    };
  }, [loadImage, renderFrame]);

  useEffect(() => {
    if (!isPlaying && !isExporting) renderFrame(currentTime);
  }, [currentTime, renderFrame, isPlaying, isExporting]);

  const stopAudio = () => {
    audioNodesRef.current.forEach((n) => {
      try {
        (n as any).stop?.();
      } catch {}
      try {
        n.disconnect();
      } catch {}
    });
    audioNodesRef.current = [];
    musicGainRef.current = null;
    voGainRef.current = null;
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch {}
      audioCtxRef.current = null;
    }
  };

  const scheduleSoundtrack = (actx: AudioContext, dest: AudioNode, offset = 0) => {
    const now = actx.currentTime + 0.05;
    const master = actx.createGain();
    master.gain.value = 0.7;
    master.connect(dest);
    audioNodesRef.current.push(master);

    if (enableMusic) {
      const musicGain = actx.createGain();
      musicGain.gain.value = musicVolume / 100;
      musicGain.connect(master);
      musicGainRef.current = musicGain;
      audioNodesRef.current.push(musicGain);

      if (musicPreset === 'custom' && customMusicBufferRef.current) {
        const bgSrc = actx.createBufferSource();
        bgSrc.buffer = customMusicBufferRef.current;
        bgSrc.loop = true;
        bgSrc.connect(musicGain);
        const startPos = offset % customMusicBufferRef.current.duration;
        bgSrc.start(now, startPos, Math.max(0.1, DURATION - offset));
        audioNodesRef.current.push(bgSrc);
      } else if (musicPreset === 'cyberpunk') {
        const arp = [110, 130.81, 164.81, 196.0, 220.0, 196.0, 164.81, 130.81];
        for (let s = 0; s < DURATION; s += 0.25) {
          if (s < offset) continue;
          const t = now + (s - offset);
          const osc = actx.createOscillator();
          const g = actx.createGain();
          const filter = actx.createBiquadFilter();
          osc.type = 'triangle';
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1400, t);
          osc.frequency.setValueAtTime(arp[Math.floor(s * 4) % arp.length], t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.13, t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
          osc.connect(filter);
          filter.connect(g);
          g.connect(musicGain);
          osc.start(t);
          osc.stop(t + 0.24);
          audioNodesRef.current.push(osc);
        }
        const subNotes = [55, 43.65, 49, 41.2];
        for (let s = 0; s < DURATION; s += 2) {
          if (s < offset) continue;
          const t = now + (s - offset);
          const osc = actx.createOscillator();
          const g = actx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(subNotes[Math.floor(s / 2) % subNotes.length], t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.24, t + 0.15);
          g.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
          osc.connect(g);
          g.connect(musicGain);
          osc.start(t);
          osc.stop(t + 1.95);
          audioNodesRef.current.push(osc);
        }
      } else if (musicPreset === 'phonk') {
        const step = 60 / 136;
        const bassSeq = [49, 49, 55, 65.41, 49, 49, 61.74, 55];
        for (let i = 0; i * step < DURATION; i += 1) {
          const s = i * step;
          if (s < offset) continue;
          const t = now + (s - offset);
          const kick = actx.createOscillator();
          const kg = actx.createGain();
          kick.type = 'sine';
          kick.frequency.setValueAtTime(135, t);
          kick.frequency.exponentialRampToValueAtTime(42, t + 0.14);
          kg.gain.setValueAtTime(0.38, t);
          kg.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
          kick.connect(kg);
          kg.connect(musicGain);
          kick.start(t);
          kick.stop(t + 0.3);
          audioNodesRef.current.push(kick);

          const bass = actx.createOscillator();
          const bg = actx.createGain();
          const flt = actx.createBiquadFilter();
          bass.type = 'sawtooth';
          flt.type = 'lowpass';
          flt.frequency.setValueAtTime(480, t);
          bass.frequency.setValueAtTime(bassSeq[i % bassSeq.length], t);
          bg.gain.setValueAtTime(0.001, t);
          bg.gain.linearRampToValueAtTime(0.14, t + 0.02);
          bg.gain.exponentialRampToValueAtTime(0.001, t + step * 0.85);
          bass.connect(flt);
          flt.connect(bg);
          bg.connect(musicGain);
          bass.start(t);
          bass.stop(t + step * 0.9);
          audioNodesRef.current.push(bass);
        }
      } else if (musicPreset === 'cinematic') {
        const chords = [
          [110, 164.81, 220],
          [87.31, 130.81, 174.61],
          [98.0, 146.83, 196.0],
          [82.41, 123.47, 164.81],
        ];
        for (let s = 0; s < DURATION; s += 4) {
          if (s + 4 < offset) continue;
          const t = now + Math.max(0, s - offset);
          const dur = Math.min(4, DURATION - s);
          const chord = chords[Math.floor(s / 4) % chords.length];
          chord.forEach((freq) => {
            const osc = actx.createOscillator();
            const g = actx.createGain();
            const flt = actx.createBiquadFilter();
            osc.type = 'sawtooth';
            flt.type = 'lowpass';
            flt.frequency.setValueAtTime(520, t);
            osc.frequency.setValueAtTime(freq, t);
            g.gain.setValueAtTime(0.001, t);
            g.gain.linearRampToValueAtTime(0.06, t + 0.8);
            g.gain.exponentialRampToValueAtTime(0.001, t + dur);
            osc.connect(flt);
            flt.connect(g);
            g.connect(musicGain);
            osc.start(t);
            osc.stop(t + dur + 0.05);
            audioNodesRef.current.push(osc);
          });
        }
      } else {
        const bassNotes = [55, 55, 65.41, 49.0];
        for (let s = 0; s < DURATION; s += 0.5) {
          if (s < offset) continue;
          const t = now + (s - offset);
          const osc = actx.createOscillator();
          const g = actx.createGain();
          const filter = actx.createBiquadFilter();
          osc.type = 'sawtooth';
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(s >= 5 ? 360 : 180, t);
          osc.frequency.setValueAtTime(bassNotes[Math.floor(s / 4) % bassNotes.length], t);
          g.gain.setValueAtTime(0.001, t);
          g.gain.linearRampToValueAtTime(0.16, t + 0.04);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
          osc.connect(filter);
          filter.connect(g);
          g.connect(musicGain);
          osc.start(t);
          osc.stop(t + 0.48);
          audioNodesRef.current.push(osc);
        }
      }

      if (musicPreset !== 'custom') {
        [5, 12, 21, 29].forEach((mark) => {
          if (mark < offset) return;
          const t = now + (mark - offset);
          const sub = actx.createOscillator();
          const sg = actx.createGain();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(140, t);
          sub.frequency.exponentialRampToValueAtTime(36, t + 0.65);
          sg.gain.setValueAtTime(0.55, t);
          sg.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
          sub.connect(sg);
          sg.connect(musicGain);
          sub.start(t);
          sub.stop(t + 0.9);
          audioNodesRef.current.push(sub);
        });
      }
    }

    if (customVoBufferRef.current) {
      const voGain = actx.createGain();
      voGain.gain.value = voVolume / 100;
      voGain.connect(master);
      voGainRef.current = voGain;
      audioNodesRef.current.push(voGain);

      const src = actx.createBufferSource();
      src.buffer = customVoBufferRef.current;
      src.connect(voGain);
      src.start(now, Math.min(offset, customVoBufferRef.current.duration));
      audioNodesRef.current.push(src);
    }
  };

  const stopPreview = () => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    stopAudio();
  };

  const togglePreview = () => {
    if (isExporting) return;
    if (isPlaying) {
      stopPreview();
      return;
    }
    const startAt = currentTime >= DURATION ? 0 : currentTime;
    isPlayingRef.current = true;
    setIsPlaying(true);
    const actx = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioCtxRef.current = actx;
    scheduleSoundtrack(actx, actx.destination, startAt);

    const startWall = performance.now();
    const tick = () => {
      if (!isPlayingRef.current) return;
      const next = startAt + (performance.now() - startWall) / 1000;
      if (next >= DURATION) {
        setCurrentTime(DURATION);
        renderFrame(DURATION);
        stopPreview();
        return;
      }
      setCurrentTime(next);
      renderFrame(next);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const handleImageUpload = (key: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    loadImage(key, url, () => {
      renderFrame(currentTime);
      toast.success('Đã cập nhật hình ảnh cho cảnh!');
    });
  };

  const handleMusicUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const tmp = new (window.AudioContext || (window as any).webkitAudioContext)();
      const buf = await tmp.decodeAudioData(await file.arrayBuffer());
      await tmp.close();
      stopPreview();
      customMusicBufferRef.current = buf;
      setMusicFileName(file.name);
      setMusicPreset('custom');
      setEnableMusic(true);
      toast.success(`Đã nạp nhạc nền: ${file.name}`);
    } catch {
      toast.error('Không đọc được file nhạc nền. Chọn file .mp3 hoặc .wav hợp lệ.');
    }
  };

  const handleVoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const tmp = new (window.AudioContext || (window as any).webkitAudioContext)();
      const buf = await tmp.decodeAudioData(await file.arrayBuffer());
      await tmp.close();
      customVoBufferRef.current = buf;
      setVoFileName(file.name);
      toast.success(`Đã nạp file giọng đọc: ${file.name}`);
    } catch {
      toast.error('Không đọc được tệp âm thanh. Chọn file .mp3 hoặc .wav hợp lệ.');
    }
  };

  const handleGenerateAiVoice = async () => {
    const hasVo = scenes.some((s) => s.vo.trim().length > 0);
    if (!hasVo) {
      toast.error('Vui lòng nhập lời đọc (Voice-Over) ở ít nhất 1 cảnh trước.');
      return;
    }
    setGeneratingTts(true);
    try {
      const res = await apiFetch('/admin/marketing/tts', {
        method: 'POST',
        body: JSON.stringify({
          scenes: scenes.map((s) => ({ vo: s.vo })),
          voice: ttsVoice,
          rate: ttsRate,
        }),
      });
      if (!res?.audioBase64) {
        throw new Error('Không nhận được dữ liệu âm thanh.');
      }
      const binaryStr = atob(res.audioBase64);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i += 1) {
        bytes[i] = binaryStr.charCodeAt(i);
      }
      const tmp = new (window.AudioContext || (window as any).webkitAudioContext)();
      const buf = await tmp.decodeAudioData(bytes.buffer.slice(0));
      await tmp.close();
      // Dừng bản phát cũ ngay lập tức để lần bấm Xem trước tiếp theo dùng đúng giọng mới 100%
      stopPreview();
      customVoBufferRef.current = buf;
      setCurrentTime(0);
      renderFrame(0);
      const isGoogle = res?.provider === 'GOOGLE_TTS';
      const isFastMode = ttsVoice === 'google-fast';
      const label = isFastMode
        ? 'Siêu nhanh (Google)'
        : ttsVoice === 'vi-VN-NamMinhNeural'
          ? 'Nam trầm (Gemini)'
          : 'Nữ sáng (Gemini)';
      const cachedTag = res?.cached ? ' • Cache' : '';
      setVoFileName(
        isGoogle && !isFastMode
          ? `AI Voice • Google TTS dự phòng (${buf.duration.toFixed(1)}s).mp3`
          : `AI Voice • ${label} (${buf.duration.toFixed(1)}s)${cachedTag}.${isGoogle ? 'mp3' : 'wav'}`,
      );
      if (isGoogle && !isFastMode) {
        toast.warning(
          `Đã dùng giọng Nữ dự phòng Google TTS (${buf.duration.toFixed(1)}s) — ${res?.fallbackReason || 'Gemini TTS tạm quá tải'}.`,
        );
      } else {
        toast.success(
          `Đã tạo giọng đọc ${label} (${buf.duration.toFixed(1)}s)${cachedTag}! Bấm Xem trước để nghe ngay.`,
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tạo giọng đọc AI lúc này.');
    } finally {
      setGeneratingTts(false);
    }
  };

  const handleExportVideo = async (uploadToScheduler: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas || isExporting) return;
    stopPreview();
    setIsExporting(true);
    setExportStatus('Đang ghi hình Full HD 1080×1920 @ 30fps (35 giây)... Giữ nguyên tab này!');

    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm',
    ];
    const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const isMp4 = chosenMime.includes('mp4');
    const ext = isMp4 ? 'mp4' : 'webm';

    const actx = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioCtxRef.current = actx;
    const dest = actx.createMediaStreamDestination();
    scheduleSoundtrack(actx, dest, 0);

    const stream = new MediaStream([
      ...canvas.captureStream(30).getVideoTracks(),
      ...dest.stream.getAudioTracks(),
    ]);

    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream, {
      ...(chosenMime ? { mimeType: chosenMime } : {}),
      videoBitsPerSecond: 8_000_000,
      audioBitsPerSecond: 192_000,
    });

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    recorder.onstop = async () => {
      const blob = new Blob(chunks, { type: chosenMime || (isMp4 ? 'video/mp4' : 'video/webm') });
      stopAudio();

      if (!uploadToScheduler) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `LEORANK-GG-Commercial-35s.${ext}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        setIsExporting(false);
        setExportStatus('');
        toast.success(`Đã xuất & tải về LEORANK-GG-Commercial-35s.${ext}!`);
        return;
      }

      // Upload directly to Cloudinary and switch to Scheduler Tab
      setExportStatus('Đang tải video lên Cloudinary để lên lịch đăng...');
      try {
        const formData = new FormData();
        formData.append('file', blob, `leorank-promo-${Date.now()}.${ext}`);
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        const res = await fetch('/api/admin/marketing/upload', {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.message || 'Upload Cloudinary thất bại');

        const preset = VIDEO_TEMPLATE_PRESETS.find((p) => p.id === presetId) || VIDEO_TEMPLATE_PRESETS[0];
        toast.success('Đã xuất video & tải lên Cloudinary! Chuyển sang Lịch đăng...');
        onSendToScheduler({
          title: scriptTitle.trim() || preset.defaultTitle,
          caption: scriptCaption.trim() || preset.defaultCaption,
          mediaUrl: data.url,
          mediaType: 'VIDEO',
        });
      } catch (err: any) {
        toast.error(err?.message || 'Không thể tải video lên Cloudinary.');
      } finally {
        setIsExporting(false);
        setExportStatus('');
      }
    };

    recorder.start(250);
    const startWall = performance.now();
    const recordTick = () => {
      const elapsed = (performance.now() - startWall) / 1000;
      if (elapsed >= DURATION) {
        setCurrentTime(DURATION);
        renderFrame(DURATION);
        recorder.stop();
        return;
      }
      setCurrentTime(elapsed);
      renderFrame(elapsed);
      rafRef.current = requestAnimationFrame(recordTick);
    };
    rafRef.current = requestAnimationFrame(recordTick);
  };

  const handleGenerateScript = async () => {
    setGenerating(true);
    try {
      const useAi = selectedModelId !== 'SMART';
      const res = await apiFetch('/admin/marketing/generate-script', {
        method: 'POST',
        body: JSON.stringify({
          topic: genTopic.trim(),
          gameId: genGameObj?.id || 'all',
          gameName: genGameObj?.name || 'Đa tựa game Esports',
          gameShortName: genGameObj?.shortName || 'Chung',
          goal: genGoal,
          useAi,
          ...(useAi && selectedModelId !== 'AUTO' ? { modelId: selectedModelId } : {}),
        }),
      });
      if (!res?.scenes || !Array.isArray(res.scenes)) {
        throw new Error('Không nhận được dữ liệu kịch bản hợp lệ.');
      }
      setPresetId('custom-generated');
      setScenes(res.scenes);
      if (res.title) setScriptTitle(res.title);
      if (res.caption) setScriptCaption(res.caption);

      const isAi = res.mode === 'AI' || res.mode === 'GEMINI_AI';
      const modelLabel =
        isAi && res.model?.label
          ? `${res.model.label}${res.model.latencyMs ? ` • ${res.model.latencyMs} ms` : ''}`
          : isAi
            ? 'AI'
            : 'Smart Generator';
      setLastGenBadge({ label: modelLabel, isAi });

      // Tự đồng bộ ảnh nền Scene 1 theo tựa game vừa chọn (nếu có)
      const gameBanner = genGameObj?.bannerUrl || genGameObj?.banner;
      if (gameBanner) {
        loadImage('scene1', gameBanner, () => renderFrame(currentTime));
      }

      toast.success(
        isAi
          ? `${modelLabel} đã tự sinh kịch bản 5 cảnh + Caption mới!`
          : 'Smart Generator đã tạo biến thể kịch bản 5 cảnh + Caption mới!',
      );
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tự sinh nội dung lúc này.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyCaption = async () => {
    if (!scriptCaption.trim()) return;
    try {
      await navigator.clipboard.writeText(scriptCaption);
      toast.success('Đã sao chép Caption & Hashtag!');
    } catch {
      toast.error('Trình duyệt không hỗ trợ sao chép nhanh.');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start min-w-0">
      {/* LEFT: STICKY 9:16 PREVIEW DECK + MODERN NLE TIMELINE + AUDIO/SUBTITLE CONTROLS */}
      <div className="lg:col-span-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-6.75rem)] lg:overflow-y-auto lg:overscroll-contain min-w-0 flex flex-col items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/75 p-3 sm:p-4 shadow-xl">
        <div className="w-full max-w-[250px] sm:max-w-[280px] lg:max-w-[195px] xl:max-w-[235px] 2xl:max-w-[275px] aspect-[9/16] rounded-2xl overflow-hidden border border-cyan-500/35 bg-black shadow-2xl shadow-cyan-500/10 shrink-0">
          <canvas ref={canvasRef} width={W} height={H} className="w-full h-full block" />
        </div>

        {/* Modern NLE Multi-Segment Timeline Scrubber */}
        {(() => {
          const pct = clamp((currentTime / DURATION) * 100, 0, 100);
          const activeSceneIdx = Math.max(
            0,
            scenes.findIndex((s) => currentTime >= s.start && currentTime <= s.end),
          );
          return (
            <div className="w-full space-y-2 rounded-xl bg-zinc-950/90 border border-zinc-800/90 p-2.5">
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="inline-flex items-center gap-1.5 text-zinc-400">
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-bold text-[10px]">
                    9:16
                  </span>
                  <span>Cảnh {activeSceneIdx + 1}/5</span>
                </span>
                <span className="text-white font-bold tabular-nums">
                  {currentTime.toFixed(1)}s{' '}
                  <span className="text-zinc-500 font-normal">/ {DURATION.toFixed(1)}s</span>
                </span>
              </div>

              <div
                ref={timelineTrackRef}
                role="slider"
                tabIndex={0}
                aria-label="Thanh thời gian video 35 giây"
                aria-valuemin={0}
                aria-valuemax={DURATION}
                aria-valuenow={Number(currentTime.toFixed(1))}
                onKeyDown={(e) => {
                  if (isExporting) return;
                  if (e.key === 'ArrowRight') {
                    stopPreview();
                    setCurrentTime((t) => clamp(t + 0.5, 0, DURATION));
                  } else if (e.key === 'ArrowLeft') {
                    stopPreview();
                    setCurrentTime((t) => clamp(t - 0.5, 0, DURATION));
                  }
                }}
                onPointerDown={(e) => {
                  if (isExporting) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  seekToRatio(e.clientX);
                }}
                onPointerMove={(e) => {
                  if (e.buttons !== 1 || isExporting) return;
                  seekToRatio(e.clientX);
                }}
                className="relative h-6 flex items-center cursor-pointer touch-none select-none group"
              >
                <div className="relative w-full h-2.5 rounded-full bg-zinc-800/95 overflow-hidden border border-zinc-700/60">
                  {scenes.slice(0, -1).map((sc) => (
                    <span
                      key={sc.id}
                      style={{ left: `${(sc.end / DURATION) * 100}%` }}
                      className="absolute inset-y-0 w-px bg-zinc-950/90 z-10 pointer-events-none"
                    />
                  ))}
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.8)] pointer-events-none transition-transform group-hover:scale-110"
                  style={{ left: `${pct}%` }}
                />
              </div>

              <div className="grid grid-cols-5 gap-1">
                {scenes.map((sc, i) => {
                  const active = i === activeSceneIdx;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      disabled={isExporting}
                      onClick={() => {
                        stopPreview();
                        setCurrentTime(sc.start + 0.2);
                      }}
                      className={`py-1 rounded-md text-[10px] font-bold border transition cursor-pointer disabled:opacity-50 ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200'
                          : 'bg-zinc-900/70 border-zinc-800 text-zinc-500 hover:text-zinc-200'
                      }`}
                    >
                      C{i + 1} · {sc.start}s
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        <div className="w-full flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={togglePreview}
            disabled={isExporting}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Dừng xem' : 'Xem trước 35s'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleExportVideo(false)}
            disabled={isExporting}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs cursor-pointer disabled:opacity-50 whitespace-nowrap"
          >
            {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span>Tải về .MP4</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => handleExportVideo(true)}
          disabled={isExporting}
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-zinc-950 font-extrabold text-xs sm:text-sm shadow-lg shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
        >
          {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
          <span>Xuất .MP4 &amp; Chuyển Sang Lịch Đăng</span>
        </button>

        {exportStatus && (
          <p className="w-full text-center text-xs text-cyan-300 bg-cyan-950/40 border border-cyan-500/30 rounded-xl p-2.5">
            {exportStatus}
          </p>
        )}

        {/* Audio & Subtitle Controls inside Left Sticky Deck (balances both columns) */}
        <div className="w-full pt-2 border-t border-zinc-800/80 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setShowSubtitles((v) => !v)}
              className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-semibold transition cursor-pointer ${
                showSubtitles
                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Subtitles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Phụ đề</span>
              </span>
              <span className={`text-[10px] font-black shrink-0 ${showSubtitles ? 'text-cyan-300' : 'text-zinc-500'}`}>
                {showSubtitles ? 'BẬT' : 'TẮT'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setEnableMusic((v) => !v)}
              className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl border text-[11px] font-semibold transition cursor-pointer ${
                enableMusic
                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-200'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 truncate">
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Nhạc nền</span>
              </span>
              <span className={`text-[10px] font-black shrink-0 ${enableMusic ? 'text-cyan-300' : 'text-zinc-500'}`}>
                {enableMusic ? 'BẬT' : 'TẮT'}
              </span>
            </button>
          </div>

          {/* Audio Volume Mixers (Bass / Background & Voice-Over) */}
          <div className="rounded-xl bg-zinc-950/90 border border-zinc-800 p-2.5 space-y-2.5">
            {/* Background Beat / Music Style Selector */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <span className="text-zinc-400 font-semibold">Phong cách Bass / Nền</span>
                <label
                  htmlFor="studio-music-upload"
                  className="text-cyan-400 hover:text-cyan-300 font-bold cursor-pointer truncate max-w-[130px]"
                  title="Tải file nhạc nền .mp3 / .wav riêng"
                >
                  {musicPreset === 'custom' && musicFileName ? musicFileName : '+ Nạp nhạc .mp3'}
                  <input
                    id="studio-music-upload"
                    type="file"
                    accept="audio/*"
                    onChange={handleMusicUpload}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'esports', label: 'Esports' },
                    { id: 'cyberpunk', label: 'Cyber' },
                    { id: 'phonk', label: 'Phonk' },
                    { id: 'cinematic', label: 'TVC' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      stopPreview();
                      setMusicPreset(item.id);
                      setEnableMusic(true);
                    }}
                    className={`py-1 px-1.5 rounded-lg text-[10px] font-bold border transition cursor-pointer whitespace-nowrap ${
                      musicPreset === item.id
                        ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                        : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-zinc-400 font-semibold">
                  <Volume2 className="w-3 h-3 text-cyan-400" /> Âm lượng Bass / Nền
                </span>
                <span className="font-mono font-bold text-cyan-300 tabular-nums">{musicVolume}%</span>
              </div>
              <div className="relative h-4 flex items-center">
                <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-cyan-400"
                    style={{ width: `${(musicVolume / 200) * 100}%` }}
                  />
                </div>
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-cyan-400 pointer-events-none"
                  style={{ left: `${(musicVolume / 200) * 100}%` }}
                />
                <input
                  id="studio-music-volume"
                  name="studioMusicVolume"
                  aria-label="Âm lượng Bass và nhạc nền"
                  type="range"
                  min={0}
                  max={200}
                  step={5}
                  value={musicVolume}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setMusicVolume(next);
                    if (musicGainRef.current) musicGainRef.current.gain.value = next / 100;
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-zinc-400 font-semibold">
                  <Mic className="w-3 h-3 text-violet-400" /> Âm lượng Giọng đọc
                </span>
                <span className="font-mono font-bold text-violet-300 tabular-nums">{voVolume}%</span>
              </div>
              <div className="relative h-4 flex items-center">
                <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-violet-500 to-cyan-400"
                    style={{ width: `${(voVolume / 250) * 100}%` }}
                  />
                </div>
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-violet-400 pointer-events-none"
                  style={{ left: `${(voVolume / 250) * 100}%` }}
                />
                <input
                  id="studio-vo-volume"
                  name="studioVoVolume"
                  aria-label="Âm lượng giọng đọc"
                  type="range"
                  min={0}
                  max={250}
                  step={5}
                  value={voVolume}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setVoVolume(next);
                    if (voGainRef.current) voGainRef.current.gain.value = next / 100;
                  }}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Free AI Voice-Over Generator (Microsoft Edge Neural TTS) */}
          <div className="rounded-xl bg-zinc-950/90 border border-zinc-800 p-2 space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1 min-w-0">
                <button
                  type="button"
                  onClick={() => setTtsVoice('vi-VN-NamMinhNeural')}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer whitespace-nowrap ${
                    ttsVoice === 'vi-VN-NamMinhNeural'
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                  }`}
                >
                  Nam trầm
                </button>
                <button
                  type="button"
                  onClick={() => setTtsVoice('vi-VN-HoaiMyNeural')}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer whitespace-nowrap ${
                    ttsVoice === 'vi-VN-HoaiMyNeural'
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                  }`}
                >
                  Nữ sáng
                </button>
                <button
                  type="button"
                  onClick={() => setTtsVoice('google-fast')}
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer whitespace-nowrap ${
                    ttsVoice === 'google-fast'
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/50'
                      : 'bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white'
                  }`}
                >
                  Nhanh (~1s)
                </button>
              </div>
              <button
                type="button"
                onClick={() => setTtsRate((r) => (r === '+0%' ? '+10%' : '+0%'))}
                className="px-2 py-1 rounded-lg text-[10px] font-mono font-bold bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                title="Đổi tốc độ đọc"
              >
                {ttsRate === '+0%' ? '1.0x' : '1.1x'}
              </button>
            </div>
            <button
              type="button"
              onClick={handleGenerateAiVoice}
              disabled={generatingTts || isExporting}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-white font-extrabold text-[11px] transition cursor-pointer disabled:opacity-50"
            >
              {generatingTts ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{generatingTts ? 'Đang tạo giọng đọc AI...' : 'Tự tạo giọng đọc AI (.mp3)'}</span>
            </button>
          </div>

          <label
            htmlFor="studio-vo-upload"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/15 border border-dashed border-cyan-500/40 text-xs font-bold text-cyan-300 cursor-pointer min-w-0"
          >
            <Mic className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {voFileName ? `Giọng đọc: ${voFileName}` : 'Nạp giọng đọc (.mp3 / .wav)'}
            </span>
            <input id="studio-vo-upload" name="studioVoUpload" type="file" accept="audio/*" onChange={handleVoUpload} className="hidden" />
          </label>

          {/* Shortcut: Copy lời đọc 5 cảnh -> tạo giọng TVC miễn phí trên VieNeu-TTS -> Nạp lại */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={async () => {
                const text = scenes
                  .map((s) => s.vo.trim())
                  .filter(Boolean)
                  .join('. ')
                  .replace(/(?:https?:\/\/)?(?:www\.)?leorankgg\.vn/gi, 'leo rank di di chấm vi en')
                  .replace(/\bleorank\s*gg\b/gi, 'leo rank di di')
                  .replace(/\bleorank\b/gi, 'leo rank')
                  .replace(/\bboosters?\b/gi, 'bút tơ')
                  .replace(/\bvalorant\b/gi, 'va lo ran')
                  .replace(/(^|[^\p{L}\p{N}])ĐTCL(?=$|[^\p{L}\p{N}])/giu, '$1Đấu trường chân lý')
                  .replace(/\bLMHT\b/gi, 'Liên minh huyền thoại')
                  .replace(/\besports?\b/gi, 'y bót')
                  .replace(/\bescrow\b/gi, 'ét râu')
                  .replace(/\b1\s*-\s*1\b/g, 'một một')
                  .replace(/\bduo\b/gi, 'đu ồ');
                if (!text) {
                  toast.error('Chưa có lời đọc để sao chép.');
                  return;
                }
                try {
                  await navigator.clipboard.writeText(text);
                  toast.success('Đã copy lời đọc 5 cảnh (chuẩn phát âm tiếng Việt)! Dán vào VieNeu-TTS nhé.');
                } catch {
                  toast.error('Không thể truy cập clipboard trình duyệt.');
                }
              }}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-[11px] font-bold text-zinc-300 hover:text-white transition cursor-pointer whitespace-nowrap"
            >
              <Copy className="w-3 h-3 text-cyan-400 shrink-0" />
              <span>Copy lời đọc</span>
            </button>
            <a
              href="https://huggingface.co/spaces/Tung3726/vieneu-tts"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-[11px] font-bold text-amber-300 hover:text-amber-200 transition whitespace-nowrap"
            >
              <ExternalLink className="w-3 h-3 shrink-0" />
              <span>VieNeu-TTS (TVC)</span>
            </a>
          </div>
        </div>
      </div>

      {/* RIGHT: AUTO GENERATOR, TEMPLATE, ASSETS, AUDIO & SCENE EDITOR */}
      <div className="lg:col-span-7 min-w-0 space-y-4">
        {/* AI & Smart Content Auto-Generator (Multi-Game Dynamic) */}
        <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-cyan-950/30 via-zinc-900/80 to-blue-950/25 p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>Tự Sinh Kịch Bản 5 Cảnh + Caption &amp; Hashtag</span>
            </h3>
            {lastGenBadge && (
              <span
                className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                  lastGenBadge.isAi
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                }`}
              >
                {lastGenBadge.label}
              </span>
            )}
          </div>

          {/* AI Model Selector */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-400">
                <Bot className="w-3.5 h-3.5 text-cyan-400" /> Model AI sử dụng
              </span>
              {onOpenAiConfig && (
                <button
                  type="button"
                  onClick={onOpenAiConfig}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" /> Cấu hình &amp; Ping Model
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedModelId('AUTO')}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                  selectedModelId === 'AUTO'
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                    : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700'
                }`}
              >
                Tự động (Mặc định)
              </button>
              {aiModels.map((m) => {
                const dotCls =
                  m.lastPingOk === true
                    ? 'bg-emerald-400'
                    : m.lastPingOk === false
                      ? 'bg-rose-400'
                      : 'bg-zinc-500';
                return (
                  <button
                    key={m._id}
                    type="button"
                    onClick={() => setSelectedModelId(m._id)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                      selectedModelId === m._id
                        ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                        : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotCls}`} />
                    <span>{m.label}</span>
                    {m.lastLatencyMs != null && m.lastPingOk && (
                      <span className="text-[10px] font-mono text-zinc-400">{m.lastLatencyMs}ms</span>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setSelectedModelId('SMART')}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                  selectedModelId === 'SMART'
                    ? 'bg-amber-500/20 text-amber-200 border-amber-500/50'
                    : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700'
                }`}
              >
                Smart Generator (Offline)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-7 min-w-0 space-y-1">
              <span className="block text-[11px] font-semibold text-zinc-400">
                Chọn Tựa Game (Đọc động toàn bộ hệ thống)
              </span>
              <GameGroupPicker
                id="studio-gen-game"
                value={genGameValue}
                onChange={(val, gameObj) => {
                  setGenGameValue(val);
                  setGenGameObj(gameObj || null);
                }}
                generalLabel="Đa tựa game (Toàn sàn)"
                generalValue="Chung"
                accent="cyan"
              />
            </div>

            <div className="sm:col-span-5 min-w-0 space-y-1">
              <label htmlFor="studio-gen-topic" className="block text-[11px] font-semibold text-zinc-400">
                Chủ đề / Ưu đãi cụ thể (tùy chọn)
              </label>
              <input
                id="studio-gen-topic"
                name="studioGenTopic"
                type="text"
                autoComplete="off"
                value={genTopic}
                onChange={(e) => setGenTopic(e.target.value)}
                placeholder="VD: Khuyến mãi cuối tuần giảm 15%..."
                className="w-full min-w-0 rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2.5 text-base sm:text-xs text-white placeholder-zinc-600 outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[11px] font-semibold text-zinc-400">Mục tiêu nội dung</span>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'BRAND', label: 'Thương hiệu' },
                  { id: 'RANK_BOOST', label: 'Leo Rank' },
                  { id: 'COACHING', label: 'Coaching 1-1' },
                  { id: 'VIP_PROMO', label: 'Ưu đãi VIP' },
                  { id: 'RECRUIT_BOOSTER', label: 'Tuyển Booster' },
                  { id: 'TRENDING', label: 'Bắt Trend' },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGenGoal(g.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                    genGoal === g.id
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-500/50'
                      : 'bg-zinc-950 text-zinc-400 border-zinc-800 hover:text-white hover:border-zinc-700'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={handleGenerateScript}
              disabled={generating || isExporting}
              className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-zinc-950 font-extrabold text-xs sm:text-sm transition cursor-pointer disabled:opacity-50"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              <span>{generating ? 'Đang viết kịch bản...' : 'Tự Sinh Kịch Bản 5 Cảnh & Caption'}</span>
            </button>
          </div>

          {scriptCaption && (
            <div className="rounded-xl bg-zinc-950/90 border border-zinc-800 p-2.5 sm:p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-cyan-400 truncate max-w-full">
                  Caption đi kèm khi đăng bài
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyCaption}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-[11px] font-semibold text-zinc-300 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Sao chép</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSendToScheduler({
                        title: scriptTitle,
                        caption: scriptCaption,
                        mediaUrl: '',
                        mediaType: 'TEXT',
                      })
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-[11px] font-bold text-emerald-300 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>Sang Lịch Đăng</span>
                  </button>
                </div>
              </div>
              <textarea
                id="studio-generated-caption"
                name="studioGeneratedCaption"
                rows={3}
                value={scriptCaption}
                onChange={(e) => setScriptCaption(e.target.value)}
                className="w-full min-w-0 rounded-lg bg-zinc-900/70 border border-zinc-800 px-2.5 py-2 text-base sm:text-xs text-zinc-300 outline-none focus:border-cyan-500 resize-y leading-relaxed"
              />
            </div>
          )}
        </div>

        {/* Template Selector (8 Presets) */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 min-w-0">
              <Sparkles className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="truncate">Kho Mẫu Kịch Bản Nhanh ({VIDEO_TEMPLATE_PRESETS.length} mẫu • 35s)</span>
            </h3>
            <span className="text-[11px] text-zinc-500 whitespace-nowrap shrink-0">Vuốt ngang →</span>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1 -mx-0.5 px-0.5">
            {VIDEO_TEMPLATE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setPresetId(preset.id);
                  setScenes(preset.scenes.map((s) => ({ ...s })));
                  setScriptTitle(preset.defaultTitle);
                  setScriptCaption(preset.defaultCaption);
                  toast.info(`Đã nạp mẫu: ${preset.label}`);
                }}
                className={`min-w-[195px] sm:min-w-[215px] shrink-0 flex flex-col justify-between text-left p-2.5 sm:p-3 rounded-xl border transition cursor-pointer ${
                  presetId === preset.id
                    ? 'bg-cyan-500/15 border-cyan-500/50 text-white'
                    : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700'
                }`}
              >
                <span className="text-[10px] font-black uppercase tracking-wider text-cyan-400">
                  {preset.gameTag}
                </span>
                <p className="text-xs font-bold text-white mt-1 leading-snug line-clamp-2">{preset.label}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Scene Images Strip */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 sm:p-4 space-y-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Thay Ảnh Nền Từng Cảnh</span>
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { key: 'scene1', label: 'Ảnh Cảnh 1' },
              { key: 'scene2', label: 'Ảnh Cảnh 2' },
              { key: 'scene3', label: 'Ảnh Cảnh 3' },
              { key: 'scene4', label: 'Ảnh Web (C4)' },
            ].map((slot) => (
              <label
                key={slot.key}
                htmlFor={`studio-img-${slot.key}`}
                className="flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-dashed border-zinc-700 text-xs font-semibold text-zinc-300 cursor-pointer text-center"
              >
                <ImageIcon className="w-4 h-4 text-cyan-400" />
                <span>{slot.label}</span>
                <input
                  id={`studio-img-${slot.key}`}
                  name={`studioImg_${slot.key}`}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageUpload(slot.key, e)}
                  className="hidden"
                />
              </label>
            ))}
          </div>
        </div>

        {/* 5-Scene Script Editor — Tab Switcher (zero nested scrollbars) */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white">Chỉnh Sửa Nội Dung 5 Cảnh</h3>
            <span className="text-[11px] text-zinc-500 whitespace-nowrap">
              Chọn cảnh để sửa &amp; xem trước
            </span>
          </div>

          {/* 5 Scene Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {scenes.map((sc, idx) => {
              const isActive = activeSceneIdx === idx;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setActiveSceneIdx(idx);
                    stopPreview();
                    setCurrentTime(sc.start + 0.5);
                  }}
                  className={`flex-1 min-w-[68px] flex flex-col items-center justify-center py-2 px-2 rounded-xl border text-center transition cursor-pointer ${
                    isActive
                      ? 'bg-cyan-500/15 border-cyan-500/60 text-white shadow-sm'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200'
                  }`}
                >
                  <span className={`text-xs font-bold whitespace-nowrap ${isActive ? 'text-cyan-300' : 'text-zinc-300'}`}>
                    Cảnh {idx + 1}
                  </span>
                  <span className="text-[10px] text-zinc-500 whitespace-nowrap mt-0.5">
                    {sc.start}s–{sc.end}s
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Scene Editor Card */}
          {(() => {
            const idx = Math.min(activeSceneIdx, Math.max(0, scenes.length - 1));
            const sc = scenes[idx];
            if (!sc) return null;
            return (
              <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span className="text-xs font-bold text-cyan-400 min-w-0 truncate">
                    {sc.name}{' '}
                    <span className="whitespace-nowrap text-zinc-500 font-normal">
                      ({sc.start}s–{sc.end}s)
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      stopPreview();
                      setCurrentTime(sc.start + 0.5);
                    }}
                    className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Xem cảnh này
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    id={`scene-headline-${sc.id}`}
                    name={`sceneHeadline${sc.id}`}
                    type="text"
                    autoComplete="off"
                    value={sc.headline}
                    onChange={(e) => {
                      const val = e.target.value;
                      setScenes((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, headline: val } : item)),
                      );
                    }}
                    placeholder="Tiêu đề chính"
                    className="w-full min-w-0 rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-base sm:text-xs text-white outline-none focus:border-cyan-500"
                  />
                  <input
                    id={`scene-subline-${sc.id}`}
                    name={`sceneSubline${sc.id}`}
                    type="text"
                    autoComplete="off"
                    value={sc.subline}
                    onChange={(e) => {
                      const val = e.target.value;
                      setScenes((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, subline: val } : item)),
                      );
                    }}
                    placeholder="Dòng phụ"
                    className="w-full min-w-0 rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-base sm:text-xs text-white outline-none focus:border-cyan-500"
                  />
                </div>
                <textarea
                  id={`scene-vo-${sc.id}`}
                  name={`sceneVo${sc.id}`}
                  rows={2}
                  value={sc.vo}
                  onChange={(e) => {
                    const val = e.target.value;
                    setScenes((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, vo: val } : item)),
                    );
                  }}
                  placeholder="Phụ đề / Voice-Over tiếng Việt"
                  className="w-full min-w-0 rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-2 text-base sm:text-xs text-zinc-300 outline-none focus:border-cyan-500 resize-none leading-relaxed"
                />
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
