import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import axios from 'axios';

import { IAiModel, AiProvider, AI_PROVIDERS } from '../../database/schemas/AiModel';
import { ISystemSetting } from '../../database/schemas/SystemSetting';
import { IGame } from '../../database/schemas/Game';
import { IGameServiceTemplate } from '../../database/schemas/GameServiceTemplate';
import { encryptSecret, decryptSecret } from '../../common/utils/crypto.util';

const AI_SETTINGS_KEY = 'ai_settings';

const PROVIDER_ENV_KEY: Record<AiProvider, string> = {
  GEMINI: 'GEMINI_API_KEY',
  GROQ: 'GROQ_API_KEY',
  OPENAI: 'OPENAI_API_KEY',
  OPENAI_COMPATIBLE: 'OPENAI_COMPATIBLE_API_KEY',
};

const PROVIDER_BASE_URL: Partial<Record<AiProvider, string>> = {
  GROQ: 'https://api.groq.com/openai/v1',
  OPENAI: 'https://api.openai.com/v1',
};

export const DEFAULT_SYSTEM_PROMPT = [
  'Bạn là Giám đốc Sáng tạo của LEORANK GG (https://www.leorankgg.vn) — nền tảng dịch vụ Esports đa tựa game tại Việt Nam.',
  'Nhiệm vụ: viết kịch bản video ngắn 9:16 và bài đăng mạng xã hội tiếng Việt tự nhiên, cuốn hút, đúng thuật ngữ của từng tựa game.',
  '',
  'Sự thật về thương hiệu (chỉ được dùng các thông tin này):',
  '- Khẩu hiệu: "NÂNG TẦM ĐẲNG CẤP XẾP HẠNG".',
  '- Kết nối khách hàng với Booster & Coach đã kiểm duyệt; theo dõi tiến độ minh bạch trên Dashboard.',
  '- Bảo vệ giao dịch bằng cơ chế Ký quỹ Escrow; Coaching 1-1 có phòng Voice Discord riêng tư tự động.',
  '',
  'Quy tắc bắt buộc:',
  '- TUYỆT ĐỐI KHÔNG bịa số liệu, số đơn, số sao đánh giá, cam kết hoàn tiền hay lời chứng thực khách hàng.',
  '- KHÔNG dùng emoji. Không dùng tên/logo/nhân vật có bản quyền của nhà phát hành game như tài sản của LEORANK.',
  '- Dùng đúng thuật ngữ theo game (VD: VALORANT dùng RR, Đặc vụ; LMHT dùng LP, Tướng; Liên Quân dùng Sao).',
  '- Chỉ nhắc tới tựa game và dịch vụ có trong phần DỮ LIỆU HỆ THỐNG (nếu được cung cấp).',
].join('\n');

export interface AiSettings {
  systemPrompt: string;
  includeGameCatalog: boolean;
  includeServiceTemplates: boolean;
  fallbackEnabled: boolean;
  requestTimeoutMs: number;
}

const DEFAULT_SETTINGS: AiSettings = {
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  includeGameCatalog: true,
  includeServiceTemplates: true,
  fallbackEnabled: true,
  requestTimeoutMs: 25000,
};

export interface AiGenerateResult {
  text: string;
  modelDocId: string | null;
  label: string;
  provider: AiProvider;
  modelId: string;
  latencyMs: number;
  attempts: { label: string; ok: boolean; error?: string }[];
}

interface ResolvedModel {
  _id: string | null;
  label: string;
  provider: AiProvider;
  modelId: string;
  baseUrl?: string;
  apiKey: string;
  temperature: number;
  maxOutputTokens: number;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    @InjectModel('AiModel') private readonly aiModel: Model<IAiModel>,
    @InjectModel('SystemSetting') private readonly settingModel: Model<ISystemSetting>,
    @InjectModel('Game') private readonly gameModel: Model<IGame>,
    @InjectModel('GameServiceTemplate')
    private readonly serviceTemplateModel: Model<IGameServiceTemplate>,
  ) {}

  // ==================== HELPERS ====================

  private maskKey(key: string): string {
    if (!key) return '';
    if (key.length <= 10) return '••••';
    return `${key.slice(0, 6)}••••${key.slice(-4)}`;
  }

  private resolveApiKey(doc: Pick<IAiModel, 'provider' | 'apiKeyEnc'>): {
    key: string;
    source: 'CUSTOM' | 'ENV' | 'MISSING';
  } {
    if (doc.apiKeyEnc) {
      try {
        const key = decryptSecret(doc.apiKeyEnc);
        if (key) return { key, source: 'CUSTOM' };
      } catch {
        this.logger.warn('Không giải mã được API Key riêng của AI Model, chuyển sang biến môi trường.');
      }
    }
    const envKey = (process.env[PROVIDER_ENV_KEY[doc.provider]] || '').trim();
    if (envKey) return { key: envKey, source: 'ENV' };
    return { key: '', source: 'MISSING' };
  }

  private serialize(doc: IAiModel) {
    const { key, source } = this.resolveApiKey(doc);
    return {
      _id: String(doc._id),
      label: doc.label,
      provider: doc.provider,
      modelId: doc.modelId,
      baseUrl: doc.baseUrl || '',
      temperature: doc.temperature,
      maxOutputTokens: doc.maxOutputTokens,
      priority: doc.priority,
      isActive: doc.isActive,
      isDefault: doc.isDefault,
      notes: doc.notes || '',
      keySource: source,
      keyMasked: this.maskKey(key),
      envKeyName: PROVIDER_ENV_KEY[doc.provider],
      lastPingAt: doc.lastPingAt || null,
      lastPingOk: doc.lastPingOk ?? null,
      lastLatencyMs: doc.lastLatencyMs ?? null,
      lastPingMessage: doc.lastPingMessage || '',
      lastUsedAt: doc.lastUsedAt || null,
      usageCount: doc.usageCount || 0,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    };
  }

  private validateProvider(provider: any): AiProvider {
    const p = String(provider || '').toUpperCase() as AiProvider;
    if (!AI_PROVIDERS.includes(p)) {
      throw new BadRequestException(`Provider không hợp lệ. Hỗ trợ: ${AI_PROVIDERS.join(', ')}`);
    }
    return p;
  }

  private sanitizeBaseUrl(raw: any): string {
    const url = String(raw || '').trim().replace(/\/+$/, '');
    if (!url) return '';
    if (!/^https:\/\//i.test(url)) {
      throw new BadRequestException('Base URL bắt buộc dùng HTTPS (VD: https://openrouter.ai/api/v1).');
    }
    return url;
  }

  /** Tự tạo 2 model miễn phí mặc định khi chưa có model nào. */
  private async ensureSeeded() {
    const count = await this.aiModel.estimatedDocumentCount();
    if (count > 0) return;
    await this.aiModel.insertMany([
      {
        label: 'Gemini 2.5 Flash',
        provider: 'GEMINI',
        modelId: 'gemini-2.5-flash',
        temperature: 0.9,
        maxOutputTokens: 4096,
        priority: 1,
        isActive: true,
        isDefault: true,
        notes: 'Tiếng Việt tốt, sáng tạo — khuyến nghị làm model chính.',
      },
      {
        label: 'GPT-OSS 20B (Groq)',
        provider: 'GROQ',
        modelId: 'openai/gpt-oss-20b',
        temperature: 0.8,
        maxOutputTokens: 4096,
        priority: 2,
        isActive: true,
        isDefault: false,
        notes: 'Phản hồi rất nhanh — phù hợp làm model dự phòng.',
      },
    ]);
  }

  // ==================== CRUD ====================

  async listModels(q?: string, provider?: string) {
    await this.ensureSeeded();
    const filter: Record<string, any> = {};
    if (provider && provider !== 'ALL') filter.provider = this.validateProvider(provider);
    const search = String(q || '').trim();
    if (search) {
      const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ label: rx }, { modelId: rx }, { notes: rx }, { provider: rx }];
    }
    const docs = await this.aiModel.find(filter).sort({ isDefault: -1, priority: 1, createdAt: 1 });
    return {
      success: true,
      models: docs.map((d) => this.serialize(d)),
      envKeys: AI_PROVIDERS.reduce(
        (acc, p) => {
          acc[p] = Boolean((process.env[PROVIDER_ENV_KEY[p]] || '').trim());
          return acc;
        },
        {} as Record<AiProvider, boolean>,
      ),
    };
  }

  async createModel(body: any) {
    const provider = this.validateProvider(body?.provider);
    const label = String(body?.label || '').trim();
    const modelId = String(body?.modelId || '').trim();
    if (!label || !modelId) {
      throw new BadRequestException('Vui lòng nhập Tên hiển thị và Model ID.');
    }
    const baseUrl = this.sanitizeBaseUrl(body?.baseUrl);
    if (provider === 'OPENAI_COMPATIBLE' && !baseUrl) {
      throw new BadRequestException('Provider OPENAI_COMPATIBLE bắt buộc nhập Base URL.');
    }
    const isDefault = Boolean(body?.isDefault);
    if (isDefault) await this.aiModel.updateMany({}, { $set: { isDefault: false } });

    const doc = await this.aiModel.create({
      label,
      provider,
      modelId,
      baseUrl,
      apiKeyEnc: body?.apiKey ? encryptSecret(String(body.apiKey).trim()) : '',
      temperature: this.clampNumber(body?.temperature, 0, 2, 0.9),
      maxOutputTokens: Math.round(this.clampNumber(body?.maxOutputTokens, 128, 32768, 2048)),
      priority: Math.round(this.clampNumber(body?.priority, 0, 999, 10)),
      isActive: body?.isActive !== false,
      isDefault,
      notes: String(body?.notes || '').trim().slice(0, 300),
    });
    return { success: true, message: `Đã thêm model "${label}".`, model: this.serialize(doc) };
  }

  async updateModel(id: string, body: any) {
    const doc = await this.findById(id);
    if (body?.provider !== undefined) doc.provider = this.validateProvider(body.provider);
    if (body?.label !== undefined) {
      const label = String(body.label).trim();
      if (!label) throw new BadRequestException('Tên hiển thị không được để trống.');
      doc.label = label;
    }
    if (body?.modelId !== undefined) {
      const modelId = String(body.modelId).trim();
      if (!modelId) throw new BadRequestException('Model ID không được để trống.');
      doc.modelId = modelId;
    }
    if (body?.baseUrl !== undefined) doc.baseUrl = this.sanitizeBaseUrl(body.baseUrl);
    if (doc.provider === 'OPENAI_COMPATIBLE' && !doc.baseUrl) {
      throw new BadRequestException('Provider OPENAI_COMPATIBLE bắt buộc nhập Base URL.');
    }
    if (body?.clearApiKey === true) doc.apiKeyEnc = '';
    else if (body?.apiKey) doc.apiKeyEnc = encryptSecret(String(body.apiKey).trim());
    if (body?.temperature !== undefined)
      doc.temperature = this.clampNumber(body.temperature, 0, 2, doc.temperature);
    if (body?.maxOutputTokens !== undefined)
      doc.maxOutputTokens = Math.round(
        this.clampNumber(body.maxOutputTokens, 128, 32768, doc.maxOutputTokens),
      );
    if (body?.priority !== undefined)
      doc.priority = Math.round(this.clampNumber(body.priority, 0, 999, doc.priority));
    if (body?.isActive !== undefined) doc.isActive = Boolean(body.isActive);
    if (body?.notes !== undefined) doc.notes = String(body.notes).trim().slice(0, 300);
    if (body?.isDefault === true) {
      await this.aiModel.updateMany({ _id: { $ne: doc._id } }, { $set: { isDefault: false } });
      doc.isDefault = true;
      doc.isActive = true;
    } else if (body?.isDefault === false) {
      doc.isDefault = false;
    }
    if (!doc.isActive) doc.isDefault = false;
    await doc.save();
    return { success: true, message: `Đã cập nhật "${doc.label}".`, model: this.serialize(doc) };
  }

  async deleteModel(id: string) {
    const doc = await this.findById(id);
    await doc.deleteOne();
    return { success: true, message: `Đã xóa model "${doc.label}".` };
  }

  async setDefault(id: string) {
    return this.updateModel(id, { isDefault: true });
  }

  private async findById(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('ID model không hợp lệ.');
    const doc = await this.aiModel.findById(id);
    if (!doc) throw new NotFoundException('Không tìm thấy AI Model.');
    return doc;
  }

  private clampNumber(v: any, min: number, max: number, fallback: number) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  // ==================== PING ====================

  async pingModel(id: string) {
    const doc = await this.findById(id);
    const { key } = this.resolveApiKey(doc);
    const started = Date.now();
    let ok = false;
    let message = '';
    if (!key) {
      message = `Thiếu API Key (nhập key riêng hoặc khai báo ${PROVIDER_ENV_KEY[doc.provider]} trên server).`;
    } else {
      try {
        const reply = await this.callProvider(
          {
            _id: String(doc._id),
            label: doc.label,
            provider: doc.provider,
            modelId: doc.modelId,
            baseUrl: doc.baseUrl,
            apiKey: key,
            temperature: 0,
            // Đủ chỗ cho token suy luận (Gemini 2.5 thinking / gpt-oss reasoning) trước khi ra chữ "OK"
            maxOutputTokens: 1024,
          },
          'Bạn là hệ thống kiểm tra kết nối.',
          'Trả lời đúng một từ: OK',
          15000,
        );
        ok = Boolean(reply.trim());
        message = ok ? `Phản hồi: "${reply.trim().slice(0, 60)}"` : 'Model trả về nội dung rỗng.';
      } catch (err: any) {
        message = this.describeError(err);
      }
    }
    const latency = Date.now() - started;
    doc.lastPingAt = new Date();
    doc.lastPingOk = ok;
    doc.lastLatencyMs = latency;
    doc.lastPingMessage = message.slice(0, 300);
    await doc.save();
    return {
      success: ok,
      message: ok ? `${doc.label} hoạt động tốt (${latency} ms).` : `${doc.label} lỗi: ${message}`,
      model: this.serialize(doc),
    };
  }

  async pingAll() {
    const docs = await this.aiModel.find({ isActive: true }).sort({ priority: 1 });
    const results = await Promise.all(docs.map((d) => this.pingModel(String(d._id))));
    const okCount = results.filter((r) => r.success).length;
    return {
      success: true,
      message: `${okCount}/${results.length} model đang hoạt động.`,
      models: results.map((r) => r.model),
    };
  }

  /** Lấy danh sách model khả dụng trực tiếp từ nhà cung cấp (phục vụ tìm kiếm khi thêm mới). */
  async listProviderModels(providerRaw: string, baseUrlRaw?: string) {
    const provider = this.validateProvider(providerRaw);
    const key = (process.env[PROVIDER_ENV_KEY[provider]] || '').trim();
    if (!key) {
      throw new BadRequestException(
        `Server chưa khai báo ${PROVIDER_ENV_KEY[provider]} nên chưa thể tải danh sách model.`,
      );
    }
    try {
      if (provider === 'GEMINI') {
        const resp = await axios.get('https://generativelanguage.googleapis.com/v1beta/models', {
          headers: { 'x-goog-api-key': key },
          params: { pageSize: 200 },
          timeout: 15000,
        });
        const items = (resp.data?.models || [])
          .filter((m: any) =>
            (m.supportedGenerationMethods || []).includes('generateContent'),
          )
          .map((m: any) => ({
            id: String(m.name || '').replace(/^models\//, ''),
            name: m.displayName || m.name,
          }));
        return { success: true, models: items };
      }
      const baseUrl =
        provider === 'OPENAI_COMPATIBLE'
          ? this.sanitizeBaseUrl(baseUrlRaw)
          : PROVIDER_BASE_URL[provider];
      if (!baseUrl) throw new BadRequestException('Thiếu Base URL.');
      const resp = await axios.get(`${baseUrl}/models`, {
        headers: { Authorization: `Bearer ${key}` },
        timeout: 15000,
      });
      const items = (resp.data?.data || [])
        .map((m: any) => ({ id: String(m.id), name: String(m.id) }))
        .sort((a: any, b: any) => a.id.localeCompare(b.id));
      return { success: true, models: items };
    } catch (err: any) {
      if (err instanceof BadRequestException) throw err;
      throw new BadRequestException(`Không tải được danh sách model: ${this.describeError(err)}`);
    }
  }

  // ==================== SETTINGS & DATA CONTEXT ====================

  async getSettings(): Promise<AiSettings> {
    const doc = await this.settingModel.findOne({ key: AI_SETTINGS_KEY }).lean();
    const value = (doc?.value || {}) as Partial<AiSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...value,
      systemPrompt: String(value.systemPrompt || '').trim() || DEFAULT_SYSTEM_PROMPT,
    };
  }

  async updateSettings(body: any) {
    const current = await this.getSettings();
    const next: AiSettings = {
      systemPrompt:
        body?.systemPrompt !== undefined
          ? String(body.systemPrompt).slice(0, 8000)
          : current.systemPrompt,
      includeGameCatalog:
        body?.includeGameCatalog !== undefined
          ? Boolean(body.includeGameCatalog)
          : current.includeGameCatalog,
      includeServiceTemplates:
        body?.includeServiceTemplates !== undefined
          ? Boolean(body.includeServiceTemplates)
          : current.includeServiceTemplates,
      fallbackEnabled:
        body?.fallbackEnabled !== undefined
          ? Boolean(body.fallbackEnabled)
          : current.fallbackEnabled,
      requestTimeoutMs:
        body?.requestTimeoutMs !== undefined
          ? Math.round(this.clampNumber(body.requestTimeoutMs, 5000, 60000, current.requestTimeoutMs))
          : current.requestTimeoutMs,
    };
    await this.settingModel.findOneAndUpdate(
      { key: AI_SETTINGS_KEY },
      { $set: { value: next, description: 'Cấu hình AI (System Prompt, ngữ cảnh dữ liệu, fallback)' } },
      { upsert: true },
    );
    return { success: true, message: 'Đã lưu cấu hình AI.', settings: next, defaultSystemPrompt: DEFAULT_SYSTEM_PROMPT };
  }

  /**
   * Ngữ cảnh DỮ LIỆU HỆ THỐNG đưa cho AI — chỉ dữ liệu công khai (tựa game, dịch vụ, giá khởi điểm).
   * Tuyệt đối không đưa thông tin cá nhân Khách hàng / Booster, ví tiền hay đơn hàng.
   */
  async buildDataContext(settings?: AiSettings, focusGameId?: string): Promise<string> {
    const cfg = settings || (await this.getSettings());
    const sections: string[] = [];

    if (cfg.includeGameCatalog) {
      const games = await this.gameModel.find({ active: true }).select('code name slug').lean();
      if (games.length > 0) {
        sections.push(
          `Tựa game đang mở dịch vụ (${games.length}): ` +
            games.map((g: any) => `${g.name} [${String(g.code).toUpperCase()}]`).join(', '),
        );
      }
    }

    if (cfg.includeServiceTemplates) {
      const filter: Record<string, any> = { isActive: true };
      if (focusGameId && focusGameId !== 'all') {
        filter.gameCode = new RegExp(`^${focusGameId.replace(/[^a-z0-9_-]/gi, '')}$`, 'i');
      }
      const services = await this.serviceTemplateModel
        .find(filter)
        .select('gameCode name desc unitName defaultPrice depositPercent')
        .limit(60)
        .lean();
      if (services.length > 0) {
        const lines = services.map((s: any) => {
          const price = Number(s.defaultPrice) > 0
            ? `từ ${Math.round(Number(s.defaultPrice)).toLocaleString('vi-VN')} đ${s.unitName ? `/${s.unitName}` : ''}`
            : 'giá theo cấu hình';
          return `- [${String(s.gameCode).toUpperCase()}] ${s.name}: ${String(s.desc || '').slice(0, 120)} (${price}, ký quỹ ${s.depositPercent}%)`;
        });
        sections.push(`Dịch vụ đang hoạt động:\n${lines.join('\n')}`);
      }
    }

    if (sections.length === 0) return '';
    return `DỮ LIỆU HỆ THỐNG (thời gian thực, chỉ dùng thông tin dưới đây khi nhắc tới game/dịch vụ/giá):\n${sections.join('\n\n')}`;
  }

  async previewContext(gameId?: string) {
    const settings = await this.getSettings();
    const context = await this.buildDataContext(settings, gameId);
    const fullSystemPrompt = [settings.systemPrompt, context].filter(Boolean).join('\n\n');
    return {
      success: true,
      settings,
      defaultSystemPrompt: DEFAULT_SYSTEM_PROMPT,
      dataContext: context,
      fullSystemPrompt,
      approxTokens: Math.ceil(fullSystemPrompt.length / 3.5),
    };
  }

  // ==================== GENERATION (WITH FALLBACK) ====================

  /**
   * Gọi AI theo thứ tự: model được chọn -> model mặc định -> các model đang bật theo priority.
   * Trả về null nếu không có model khả dụng (để caller fallback sang Smart Generator).
   */
  async generateText(params: {
    userPrompt: string;
    modelId?: string | null;
    focusGameId?: string;
    extraSystem?: string;
  }): Promise<AiGenerateResult | null> {
    await this.ensureSeeded();
    const settings = await this.getSettings();
    const dataContext = await this.buildDataContext(settings, params.focusGameId);
    const systemPrompt = [settings.systemPrompt, dataContext, params.extraSystem]
      .filter(Boolean)
      .join('\n\n');

    const active = await this.aiModel.find({ isActive: true }).sort({ isDefault: -1, priority: 1 });
    let ordered = [...active];
    if (params.modelId && Types.ObjectId.isValid(params.modelId)) {
      const chosen = await this.aiModel.findById(params.modelId);
      if (chosen) {
        ordered = [chosen, ...active.filter((d) => String(d._id) !== String(chosen._id))];
      }
    }
    if (!settings.fallbackEnabled) ordered = ordered.slice(0, 1);

    const attempts: AiGenerateResult['attempts'] = [];
    for (const doc of ordered) {
      const { key } = this.resolveApiKey(doc);
      if (!key) {
        attempts.push({ label: doc.label, ok: false, error: 'Thiếu API Key' });
        continue;
      }
      const started = Date.now();
      try {
        const text = await this.callProvider(
          {
            _id: String(doc._id),
            label: doc.label,
            provider: doc.provider,
            modelId: doc.modelId,
            baseUrl: doc.baseUrl,
            apiKey: key,
            temperature: doc.temperature,
            maxOutputTokens: doc.maxOutputTokens,
          },
          systemPrompt,
          params.userPrompt,
          settings.requestTimeoutMs,
        );
        if (!text.trim()) throw new Error('Model trả về nội dung rỗng.');
        const latencyMs = Date.now() - started;
        attempts.push({ label: doc.label, ok: true });
        await this.aiModel.updateOne(
          { _id: doc._id },
          {
            $set: { lastUsedAt: new Date(), lastPingOk: true, lastLatencyMs: latencyMs },
            $inc: { usageCount: 1 },
          },
        );
        return {
          text,
          modelDocId: String(doc._id),
          label: doc.label,
          provider: doc.provider,
          modelId: doc.modelId,
          latencyMs,
          attempts,
        };
      } catch (err: any) {
        const msg = this.describeError(err);
        attempts.push({ label: doc.label, ok: false, error: msg });
        this.logger.warn(`AI model "${doc.label}" thất bại: ${msg}`);
        await this.aiModel.updateOne(
          { _id: doc._id },
          { $set: { lastPingOk: false, lastPingAt: new Date(), lastPingMessage: msg.slice(0, 300) } },
        );
      }
    }
    if (attempts.length > 0) {
      this.logger.warn(`Tất cả AI model đều thất bại: ${JSON.stringify(attempts)}`);
    }
    return null;
  }

  private async callProvider(
    m: ResolvedModel,
    systemPrompt: string,
    userPrompt: string,
    timeoutMs: number,
  ): Promise<string> {
    if (m.provider === 'GEMINI') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m.modelId)}:generateContent`;
      const resp = await axios.post(
        url,
        {
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: m.temperature,
            maxOutputTokens: m.maxOutputTokens,
          },
        },
        {
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': m.apiKey },
          timeout: timeoutMs,
        },
      );
      const parts = resp.data?.candidates?.[0]?.content?.parts || [];
      return parts
        .filter((p: any) => !p.thought)
        .map((p: any) => p.text || '')
        .join('')
        .trim();
    }

    const baseUrl =
      m.provider === 'OPENAI_COMPATIBLE' ? m.baseUrl : PROVIDER_BASE_URL[m.provider];
    if (!baseUrl) throw new Error('Thiếu Base URL cho provider.');

    // Các dòng model suy luận mới của OpenAI (o1/o3/o4/gpt-5) không nhận tham số temperature
    const isOpenAiReasoning =
      m.provider === 'OPENAI' && /^(o\d|gpt-5)/i.test(m.modelId);

    const resp = await axios.post(
      `${baseUrl}/chat/completions`,
      {
        model: m.modelId,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        ...(isOpenAiReasoning ? {} : { temperature: m.temperature }),
        max_completion_tokens: m.maxOutputTokens,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${m.apiKey}`,
        },
        timeout: timeoutMs,
      },
    );
    return String(resp.data?.choices?.[0]?.message?.content || '').trim();
  }

  describeError(err: any): string {
    const status = err?.response?.status;
    const apiMsg =
      err?.response?.data?.error?.message ||
      err?.response?.data?.message ||
      (typeof err?.response?.data === 'string' ? err.response.data : '');
    if (err?.code === 'ECONNABORTED') return 'Hết thời gian chờ phản hồi (timeout).';
    if (status === 401 || status === 403) return `API Key không hợp lệ hoặc không có quyền (${status}).`;
    if (status === 429) return `Vượt giới hạn / hết quota miễn phí (429). ${apiMsg}`.trim();
    if (status === 404) return `Không tìm thấy model (404). ${apiMsg}`.trim();
    if (status) return `HTTP ${status}: ${String(apiMsg).slice(0, 200)}`;
    return String(err?.message || err).slice(0, 200);
  }
}
