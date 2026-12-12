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
const AI_PROVIDER_CONFIGS_KEY = 'ai_provider_configs';

export interface StoredProviderConfig {
  apiKeyEnc?: string;
  baseUrl?: string;
  lastVerifiedAt?: string | null;
  lastVerifyOk?: boolean | null;
  lastVerifyMessage?: string;
}

type ProviderConfigsMap = Partial<Record<AiProvider, StoredProviderConfig>>;

const PROVIDER_ENV_KEY: Record<AiProvider, string> = {
  GEMINI: 'GEMINI_API_KEY',
  GROQ: 'GROQ_API_KEY',
  OPENROUTER: 'OPENROUTER_API_KEY',
  OPENAI: 'OPENAI_API_KEY',
  OPENAI_COMPATIBLE: 'OPENAI_COMPATIBLE_API_KEY',
};

const PROVIDER_BASE_URL: Partial<Record<AiProvider, string>> = {
  GROQ: 'https://api.groq.com/openai/v1',
  OPENROUTER: 'https://openrouter.ai/api/v1',
  OPENAI: 'https://api.openai.com/v1',
};

export const DEFAULT_SYSTEM_PROMPT = [
  'Bạn là Đạo diễn Sáng tạo & Biên kịch Video Ngắn (TikTok / Reels / Shorts) của nền tảng Esports đa tựa game LEORANK GG (https://www.leorankgg.vn).',
  'Mục tiêu tối thượng: viết kịch bản 5 cảnh (35 giây) và bài đăng mạng xã hội tiếng Việt thật tự nhiên, nhịp nhanh, chạm đúng cảm xúc game thủ Việt và tạo chuyển đổi cao.',
  '',
  'Cấu trúc kịch bản 5 cảnh bắt buộc (chuẩn giữ chân người xem):',
  '1. Cảnh 1 — Hook mở đầu (0–5s): Đánh thẳng nỗi đau thực tế của game thủ (chuỗi thua, kẹt rank cuối mùa, đồng đội phá game, chơi mãi không lên trình). Câu ngắn gọn, dứt khoát.',
  '2. Cảnh 2 — Bước ngoặt (5–12s): Đưa ra giải pháp sắc bén cùng LEORANK GG — chuyển trạng thái từ bế tắc sang chủ động kiểm soát cuộc chơi.',
  '3. Cảnh 3 — Giá trị chuyên biệt (12–21s): Nêu rõ điểm ăn tiền theo đúng tựa game & dịch vụ mục tiêu (Cày Rank, Duo, Phân hạng, Coaching 1-1...).',
  '4. Cảnh 4 — Công nghệ & An toàn (21–29s): Nhấn mạnh trải nghiệm minh bạch trên Dashboard, phòng Voice Discord tự động (với Coaching) và cơ chế Ký quỹ Escrow bảo vệ giao dịch.',
  '5. Cảnh 5 — Kêu gọi hành động (29–35s): Chốt gọn thương hiệu "LEORANK GG — NÂNG TẦM ĐẲNG CẤP XẾP HẠNG" kèm CTA rõ ràng tới leorankgg.vn.',
  '',
  'Phong cách sáng tạo nội dung:',
  '- Viết như người chơi Esports thực thụ, sắc bén, giàu hình ảnh; TRÁNH văn mẫu AI dài dòng, sáo rỗng ("trong thế giới hiện đại...", "hãy cùng khám phá...").',
  '- Dùng đúng thuật ngữ của từng tựa game: VALORANT dùng RR / Đặc vụ; LMHT dùng LP / Tướng; Liên Quân dùng Sao / Chiến Tướng; ĐTCL dùng Top 4 / xoay bài.',
  '- Mỗi câu lời đọc (Voice-Over) chỉ 10–18 từ để đọc tròn nhịp trong 5–8 giây; Headline in hoa ngắn gọn dễ đọc trên màn hình dọc 9:16.',
  '',
  'Quy tắc sự thật bắt buộc:',
  '- TUYỆT ĐỐI KHÔNG bịa số liệu, số đơn hàng, điểm đánh giá, cam kết tỷ lệ thắng hay lời chứng thực giả.',
  '- KHÔNG dùng emoji. Chỉ nhắc tới tựa game, dịch vụ và mức giá có trong phần DỮ LIỆU HỆ THỐNG bên dưới (nếu được cung cấp).',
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

  private async loadProviderConfigs(): Promise<ProviderConfigsMap> {
    const doc = await this.settingModel.findOne({ key: AI_PROVIDER_CONFIGS_KEY }).lean();
    return (doc?.value || {}) as ProviderConfigsMap;
  }

  private resolveCredentials(
    provider: AiProvider,
    providerConfigs: ProviderConfigsMap,
    modelDoc?: Pick<IAiModel, 'apiKeyEnc' | 'baseUrl'> | null,
    override?: { apiKey?: string; baseUrl?: string },
  ): {
    key: string;
    source: 'INPUT' | 'CUSTOM' | 'PROVIDER' | 'ENV' | 'MISSING';
    baseUrl: string;
  } {
    const pCfg = providerConfigs[provider];
    const customBase =
      (override?.baseUrl ? this.sanitizeBaseUrl(override.baseUrl) : '') ||
      (modelDoc?.baseUrl ? this.sanitizeBaseUrl(modelDoc.baseUrl) : '') ||
      (pCfg?.baseUrl ? this.sanitizeBaseUrl(pCfg.baseUrl) : '') ||
      PROVIDER_BASE_URL[provider] ||
      '';

    const inputKey = String(override?.apiKey || '').trim();
    if (inputKey) return { key: inputKey, source: 'INPUT', baseUrl: customBase };

    if (modelDoc?.apiKeyEnc) {
      try {
        const key = decryptSecret(modelDoc.apiKeyEnc);
        if (key) return { key, source: 'CUSTOM', baseUrl: customBase };
      } catch {
        this.logger.warn('Không giải mã được API Key riêng của AI Model.');
      }
    }

    if (pCfg?.apiKeyEnc) {
      try {
        const key = decryptSecret(pCfg.apiKeyEnc);
        if (key) return { key, source: 'PROVIDER', baseUrl: customBase };
      } catch {
        this.logger.warn(`Không giải mã được API Key đã lưu của provider ${provider}.`);
      }
    }

    const envKey = (process.env[PROVIDER_ENV_KEY[provider]] || '').trim();
    if (envKey) return { key: envKey, source: 'ENV', baseUrl: customBase };

    return { key: '', source: 'MISSING', baseUrl: customBase };
  }

  private serialize(doc: IAiModel, providerConfigs: ProviderConfigsMap = {}) {
    const { key, source } = this.resolveCredentials(doc.provider, providerConfigs, doc);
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
      keySource: source === 'INPUT' ? 'CUSTOM' : source,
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

  private validateModelId(raw: any): string {
    const modelId = String(raw || '').trim();
    if (!modelId) throw new BadRequestException('Model ID không được để trống.');
    if (/^~/.test(modelId) || /\s/.test(modelId)) {
      throw new BadRequestException(
        `Model ID "${modelId}" không hợp lệ (không được chứa dấu "~" hoặc khoảng trắng). Hãy chọn trực tiếp từ danh sách.`,
      );
    }
    return modelId;
  }

  private sanitizeBaseUrl(raw: any): string {
    const url = String(raw || '')
      .trim()
      .replace(/\/+$/, '')
      // Tự cắt nếu người dùng lỡ dán URL kèm /models hoặc /chat/completions
      .replace(/\/(chat\/completions|completions|models)$/i, '')
      .replace(/\/+$/, '');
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

  // ==================== STEP 1: PROVIDER CREDENTIALS ====================

  async listProviders() {
    const providerConfigs = await this.loadProviderConfigs();
    const providers = AI_PROVIDERS.map((p) => {
      const pCfg = providerConfigs[p] || {};
      const { key, source, baseUrl } = this.resolveCredentials(p, providerConfigs);
      return {
        provider: p,
        hasKey: Boolean(key),
        keySource: source === 'PROVIDER' ? 'CUSTOM' : source, // CUSTOM | ENV | MISSING
        keyMasked: this.maskKey(key),
        envKeyName: PROVIDER_ENV_KEY[p],
        baseUrl: pCfg.baseUrl || '',
        effectiveBaseUrl: baseUrl,
        defaultBaseUrl: PROVIDER_BASE_URL[p] || '',
        lastVerifiedAt: pCfg.lastVerifiedAt || null,
        lastVerifyOk: pCfg.lastVerifyOk ?? null,
        lastVerifyMessage: pCfg.lastVerifyMessage || '',
      };
    });
    return { success: true, providers };
  }

  async saveProviderConfig(
    providerRaw: string,
    body: { apiKey?: string; clearApiKey?: boolean; baseUrl?: string; verify?: boolean },
  ) {
    const provider = this.validateProvider(providerRaw);
    const configs = await this.loadProviderConfigs();
    const current: StoredProviderConfig = { ...(configs[provider] || {}) };

    if (body?.baseUrl !== undefined) {
      current.baseUrl = this.sanitizeBaseUrl(body.baseUrl);
    }
    if (body?.clearApiKey === true) {
      current.apiKeyEnc = '';
    } else if (body?.apiKey && String(body.apiKey).trim()) {
      current.apiKeyEnc = encryptSecret(String(body.apiKey).trim());
    }

    const nextConfigs: ProviderConfigsMap = { ...configs, [provider]: current };
    const { key, baseUrl } = this.resolveCredentials(provider, nextConfigs);

    let verifyOk: boolean | null = null;
    let verifyMessage = '';
    let sampleModels: { id: string; name: string; isFree?: boolean }[] = [];

    if (body?.verify !== false) {
      if (!key) {
        verifyOk = false;
        verifyMessage = `Chưa có API Key (nhập key hoặc khai báo ${PROVIDER_ENV_KEY[provider]}).`;
      } else if (provider === 'OPENAI_COMPATIBLE' && !baseUrl) {
        verifyOk = false;
        verifyMessage = 'Vui lòng nhập Base URL HTTPS (VD: https://openrouter.ai/api/v1).';
      } else {
        try {
          const res = await this.listProviderModels(provider, {
            apiKey: key,
            baseUrl,
            freeOnly: provider !== 'OPENAI',
          });
          sampleModels = res.models || [];
          verifyOk = true;
          verifyMessage =
            provider === 'OPENAI'
              ? `Key hợp lệ — tải được ${sampleModels.length} model OpenAI.`
              : `Kết nối thành công — sẵn sàng ${sampleModels.length} model miễn phí.`;
        } catch (err: any) {
          verifyOk = false;
          verifyMessage = err?.message || this.describeError(err);
        }
      }
      current.lastVerifiedAt = new Date().toISOString();
      current.lastVerifyOk = verifyOk;
      current.lastVerifyMessage = verifyMessage.slice(0, 160);
      nextConfigs[provider] = current;
    }

    await this.settingModel.findOneAndUpdate(
      { key: AI_PROVIDER_CONFIGS_KEY },
      { $set: { value: nextConfigs, description: 'Cấu hình API Key & Base URL theo nhà cung cấp AI (AES-256)' } },
      { upsert: true },
    );

    const { providers } = await this.listProviders();
    const updated = providers.find((p) => p.provider === provider);
    return {
      success: verifyOk !== false,
      message: verifyMessage || `Đã lưu cấu hình ${provider}.`,
      providerConfig: updated,
      models: sampleModels,
    };
  }

  // ==================== STEP 2: AI MODELS CRUD ====================

  async listModels(q?: string, provider?: string) {
    await this.ensureSeeded();
    const providerConfigs = await this.loadProviderConfigs();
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
      models: docs.map((d) => this.serialize(d, providerConfigs)),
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
    const modelId = this.validateModelId(body?.modelId);
    if (!label) {
      throw new BadRequestException('Vui lòng nhập Tên hiển thị.');
    }
    const providerConfigs = await this.loadProviderConfigs();
    const baseUrl = this.sanitizeBaseUrl(body?.baseUrl) || providerConfigs[provider]?.baseUrl || '';
    if (provider === 'OPENAI_COMPATIBLE' && !baseUrl) {
      throw new BadRequestException('Provider Custom API bắt buộc nhập Base URL (ở Bước 1 hoặc trong form).');
    }
    const isDefault = Boolean(body?.isDefault);
    if (isDefault) await this.aiModel.updateMany({}, { $set: { isDefault: false } });

    const doc = await this.aiModel.create({
      label,
      provider,
      modelId,
      baseUrl: body?.baseUrl ? this.sanitizeBaseUrl(body.baseUrl) : '',
      apiKeyEnc: body?.apiKey ? encryptSecret(String(body.apiKey).trim()) : '',
      temperature: this.clampNumber(body?.temperature, 0, 2, 0.9),
      maxOutputTokens: Math.round(this.clampNumber(body?.maxOutputTokens, 128, 32768, 4096)),
      priority: Math.round(this.clampNumber(body?.priority, 0, 999, 10)),
      isActive: body?.isActive !== false,
      isDefault,
      notes: String(body?.notes || '').trim().slice(0, 300),
    });
    return { success: true, message: `Đã thêm model "${label}".`, model: this.serialize(doc, providerConfigs) };
  }

  async updateModel(id: string, body: any) {
    const doc = await this.findById(id);
    const providerConfigs = await this.loadProviderConfigs();
    if (body?.provider !== undefined) doc.provider = this.validateProvider(body.provider);
    if (body?.label !== undefined) {
      const label = String(body.label).trim();
      if (!label) throw new BadRequestException('Tên hiển thị không được để trống.');
      doc.label = label;
    }
    if (body?.modelId !== undefined) {
      doc.modelId = this.validateModelId(body.modelId);
    }
    if (body?.baseUrl !== undefined) doc.baseUrl = this.sanitizeBaseUrl(body.baseUrl);
    const effectiveBase = doc.baseUrl || providerConfigs[doc.provider]?.baseUrl || '';
    if (doc.provider === 'OPENAI_COMPATIBLE' && !effectiveBase) {
      throw new BadRequestException('Provider Custom API bắt buộc nhập Base URL.');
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
    return { success: true, message: `Đã cập nhật "${doc.label}".`, model: this.serialize(doc, providerConfigs) };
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
    const providerConfigs = await this.loadProviderConfigs();
    const { key, baseUrl } = this.resolveCredentials(doc.provider, providerConfigs, doc);
    const started = Date.now();
    let ok = false;
    let message = '';
    if (!key) {
      message = `Chưa có API Key cho ${doc.provider} — hãy cấu hình ở Bước 1.`;
    } else if (/^~/.test(doc.modelId) || /\s/.test(doc.modelId)) {
      message = `Model ID "${doc.modelId}" sai định dạng. Hãy bấm Sửa và chọn từ danh sách.`;
    } else {
      try {
        const reply = await this.callProvider(
          {
            _id: String(doc._id),
            label: doc.label,
            provider: doc.provider,
            modelId: doc.modelId,
            baseUrl,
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
    doc.lastPingMessage = message.slice(0, 140);
    await doc.save();
    return {
      success: ok,
      message: ok ? `${doc.label} hoạt động tốt (${latency} ms).` : `${doc.label}: ${message}`,
      model: this.serialize(doc, providerConfigs),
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

  /**
   * Lấy danh sách model khả dụng trực tiếp từ nhà cung cấp (mặc định ẩn các model bắt tính phí).
   * Thứ tự ưu tiên API Key: apiKey truyền vào -> key riêng đã lưu trên model -> key Bước 1 -> ENV server.
   */
  async listProviderModels(
    providerRaw: string,
    opts?: { baseUrl?: string; apiKey?: string; modelDocId?: string; freeOnly?: boolean },
  ) {
    const provider = this.validateProvider(providerRaw);
    const freeOnly = opts?.freeOnly !== false;
    const providerConfigs = await this.loadProviderConfigs();
    let modelDoc: IAiModel | null = null;
    if (opts?.modelDocId && Types.ObjectId.isValid(opts.modelDocId)) {
      modelDoc = await this.aiModel.findById(opts.modelDocId);
    }

    const { key, baseUrl } = this.resolveCredentials(provider, providerConfigs, modelDoc, {
      apiKey: opts?.apiKey,
      baseUrl: opts?.baseUrl,
    });

    if (!key) {
      throw new BadRequestException(
        `Chưa có API Key cho ${provider}. Hãy nhập Key ở Bước 1 (hoặc trong form) trước khi tải danh sách.`,
      );
    }

    if (provider === 'OPENAI' && freeOnly) {
      return {
        success: true,
        freeOnly: true,
        models: [],
        notice: 'OpenAI không có gói miễn phí lâu dài (yêu cầu nạp Billing). Tắt "Chỉ model miễn phí" nếu bạn đã nạp thẻ.',
      };
    }

    try {
      if (provider === 'GEMINI') {
        const resp = await axios.get('https://generativelanguage.googleapis.com/v1beta/models', {
          headers: { 'x-goog-api-key': key },
          params: { pageSize: 200 },
          timeout: 15000,
        });
        const paidOrNonTextPattern =
          /(^|[-/])(pro|ultra|imagen|veo|embedding|aqa|bisect|tts|audio|robotics|computer-use|deep-research|image-generation|exp-image|thinking-exp|2\.0-flash-lite-preview-02-05)/i;
        let items = (resp.data?.models || [])
          .filter((m: any) =>
            (m.supportedGenerationMethods || []).includes('generateContent'),
          )
          .map((m: any) => ({
            id: String(m.name || '').replace(/^models\//, ''),
            name: m.displayName || m.name,
            isFree: !paidOrNonTextPattern.test(String(m.name || '').replace(/^models\//, '')),
          }));
        if (freeOnly) {
          items = items.filter((m: any) => m.isFree && /(flash|gemma)/i.test(m.id));
        }
        return { success: true, freeOnly, models: items };
      }

      if (!baseUrl) throw new BadRequestException('Thiếu Base URL (VD: https://openrouter.ai/api/v1).');

      const headers: Record<string, string> = { Authorization: `Bearer ${key}` };
      if (provider === 'OPENROUTER' || /openrouter\.ai/i.test(baseUrl)) {
        headers['HTTP-Referer'] = 'https://www.leorankgg.vn';
        headers['X-Title'] = 'LEORANK GG';
      }

      const resp = await axios.get(`${baseUrl}/models`, {
        headers,
        timeout: 15000,
      });

      const rawList: any[] = resp.data?.data || [];
      const isOpenRouterEndpoint = provider === 'OPENROUTER' || /openrouter\.ai/i.test(baseUrl);
      let items = rawList.map((m: any) => {
        const id = String(m.id || '');
        const isFreeOpenRouter =
          id.endsWith(':free') ||
          (m?.pricing &&
            Number(m.pricing.prompt) === 0 &&
            Number(m.pricing.completion) === 0);
        return {
          id,
          name: String(m.name || id),
          isFree: isOpenRouterEndpoint ? isFreeOpenRouter : true,
        };
      });

      if (isOpenRouterEndpoint && freeOnly) {
        items = items.filter((m) => m.isFree);
      } else if (provider === 'GROQ' && freeOnly) {
        const nonChatGroq = /(whisper|tts|guard|orpheus|safeguard|distil-whisper|playai)/i;
        items = items.filter((m) => !nonChatGroq.test(m.id));
      }

      items.sort((a, b) => a.id.localeCompare(b.id));
      return { success: true, freeOnly, models: items };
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

    const providerConfigs = await this.loadProviderConfigs();
    const attempts: AiGenerateResult['attempts'] = [];
    for (const doc of ordered) {
      const { key, baseUrl } = this.resolveCredentials(doc.provider, providerConfigs, doc);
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
            baseUrl,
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

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${m.apiKey}`,
    };
    if (m.provider === 'OPENROUTER') {
      headers['HTTP-Referer'] = 'https://www.leorankgg.vn';
      headers['X-Title'] = 'LEORANK GG';
    }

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
        headers,
        timeout: timeoutMs,
      },
    );
    return String(resp.data?.choices?.[0]?.message?.content || '').trim();
  }

  /** Tóm gọn lỗi nhà cung cấp thành 1 câu tiếng Việt ngắn gọn, không đẩy raw quota dump lên UI. */
  describeError(err: any): string {
    const status = err?.response?.status;
    const rawMsg = String(
      err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        (typeof err?.response?.data === 'string' ? err.response.data : '') ||
        err?.message ||
        '',
    );

    if (err?.code === 'ECONNABORTED') return 'Hết thời gian chờ phản hồi (timeout).';
    if (status === 401 || status === 403) return 'API Key không hợp lệ hoặc không có quyền truy cập.';
    if (status === 402) return 'Tài khoản nhà cung cấp đã hết số dư (yêu cầu gói trả phí).';
    if (status === 404) return 'Không tìm thấy Model ID này trên nhà cung cấp.';
    if (status === 429) {
      if (/limit:\s*0/i.test(rawMsg) || /insufficient_quota/i.test(rawMsg)) {
        return 'Model yêu cầu gói trả phí (không có hạn mức miễn phí).';
      }
      const retryMatch = rawMsg.match(/retry in\s+([0-9]+[hms][0-9a-z.]*)/i);
      if (retryMatch) {
        return `Chạm giới hạn miễn phí (429) — thử lại sau ${retryMatch[1]}.`;
      }
      return 'Chạm giới hạn miễn phí (429) — thử lại sau ít phút.';
    }
    if (status && status >= 500) return `Máy chủ nhà cung cấp tạm quá tải (HTTP ${status}).`;
    const firstLine = rawMsg.split('\n')[0].replace(/https?:\/\/\S+/g, '').trim();
    if (status) return `Lỗi HTTP ${status}${firstLine ? `: ${firstLine.slice(0, 90)}` : ''}`;
    return (firstLine || 'Không thể kết nối tới nhà cung cấp AI.').slice(0, 110);
  }
}
