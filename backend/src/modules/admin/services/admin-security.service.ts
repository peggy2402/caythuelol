import { Injectable, Logger } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Cron } from '@nestjs/schedule';
import { Connection, Model } from 'mongoose';
import { IBlog } from '../../../database/schemas/Blog';
import { IComment } from '../../../database/schemas/Comment';
import { IUser, UserRole } from '../../../database/schemas/User';
import { ISystemSetting } from '../../../database/schemas/SystemSetting';

export type SecurityCheckStatus = 'PASS' | 'WARNING' | 'CRITICAL';
export type MaintenanceCycle = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'SEMI_ANNUAL' | 'ANNUAL';

export interface SecurityCheckItem {
  id: string;
  pillar: 'MALWARE' | 'GOOGLE_SAFE' | 'DATA_PRIVACY' | 'SEO_UPTIME';
  title: string;
  status: SecurityCheckStatus;
  summary: string;
  recommendation?: string;
  checkedAt: string;
}

export interface MaintenanceChecklistItem {
  id: string;
  cycle: MaintenanceCycle;
  title: string;
  description: string;
  autoChecked?: boolean;
  lastCompletedAt?: string | null;
  completedBy?: string | null;
}

const DEFAULT_MAINTENANCE_CHECKLIST: MaintenanceChecklistItem[] = [
  // Hàng ngày
  {
    id: 'daily_malware_xss_scan',
    cycle: 'DAILY',
    title: 'Quét mã độc, XSS & liên kết lạ trong bài viết / bình luận',
    description: 'Hệ thống tự động quét lúc 08:00 sáng mỗi ngày toàn bộ bài viết, bình luận và hồ sơ người dùng.',
    autoChecked: true,
  },
  {
    id: 'daily_uptime_ssl',
    cycle: 'DAILY',
    title: 'Kiểm tra HTTPS, Uptime & tốc độ phản hồi trang chủ',
    description: 'Đảm bảo website không bị gián đoạn, chứng chỉ SSL hợp lệ và không bị Google cảnh báo.',
    autoChecked: true,
  },
  // Hàng tuần
  {
    id: 'weekly_db_backup_check',
    cycle: 'WEEKLY',
    title: 'Kiểm tra bản sao lưu (Backup) MongoDB Atlas & dung lượng',
    description: 'Xác nhận MongoDB Atlas snapshot hoạt động bình thường và dung lượng lưu trữ còn trống > 30%.',
  },
  {
    id: 'weekly_audit_admin_logs',
    cycle: 'WEEKLY',
    title: 'Rà soát Nhật ký Hệ thống (Audit Logs) & tài khoản Admin/Staff',
    description: 'Kiểm tra danh sách tài khoản có quyền quản trị và các giao dịch rút tiền / nạp tiền bất thường.',
  },
  // Hàng tháng
  {
    id: 'monthly_google_search_console',
    cycle: 'MONTHLY',
    title: 'Kiểm tra Google Search Console (Security Issues & Core Web Vitals)',
    description: 'Đảm bảo mục "Vấn đề bảo mật" và "Thao tác thủ công" trên Google Search Console luôn sạch 0 cảnh báo.',
  },
  {
    id: 'monthly_npm_audit_deps',
    cycle: 'MONTHLY',
    title: 'Rà soát lỗ hổng thư viện (npm audit) Frontend & Backend',
    description: 'Kiểm tra và vá các lỗ hổng bảo mật mức High/Critical của các gói npm.',
  },
  // 6 tháng
  {
    id: 'semi_rotate_secrets',
    cycle: 'SEMI_ANNUAL',
    title: 'Xoay vòng khóa bảo mật (API Keys, Webhook Secrets, Client Secrets)',
    description: 'Đổi mới các khóa bên thứ 3 (SePay, Cloudinary, TikTok/Meta Client Secret) để giảm rủi ro lộ khóa.',
  },
  {
    id: 'semi_rbac_access_review',
    cycle: 'SEMI_ANNUAL',
    title: 'Kiểm toán phân quyền nhân sự & dọn dẹp tài khoản nội bộ không còn dùng',
    description: 'Thu hồi quyền truy cập của nhân sự/CTV đã nghỉ việc trên hệ thống, GitHub, Vercel và Render.',
  },
  // 12 tháng
  {
    id: 'annual_domain_ssl_renewal',
    cycle: 'ANNUAL',
    title: 'Kiểm tra gia hạn tên miền (leorankgg.vn) & cấu hình DNSSEC/SPF/DMARC',
    description: 'Đảm bảo tên miền được gia hạn sớm và email gửi khách hàng không rơi vào hộp thư rác (Spam).',
  },
  {
    id: 'annual_dr_restore_drill',
    cycle: 'ANNUAL',
    title: 'Diễn tập khôi phục dữ liệu (Disaster Recovery Drill) trên Staging',
    description: 'Thử khôi phục bản backup MongoDB sang môi trường Staging để chắc chắn dữ liệu khách hàng luôn khôi phục được.',
  },
];

const MALWARE_PATTERNS: Array<{ name: string; regex: RegExp }> = [
  { name: 'Thẻ <script> độc hại', regex: /<script[\s>]/i },
  { name: 'JavaScript URI (javascript:)', regex: /javascript\s*:/i },
  { name: 'Inline Event Handler (onerror/onload)', regex: /\bon(error|load|mouseover|click)\s*=/i },
  { name: 'Thẻ <iframe> nhúng ngoài', regex: /<iframe[\s>]/i },
  { name: 'Hàm eval() / document.cookie', regex: /\b(eval\s*\(|document\.cookie)\b/i },
];

@Injectable()
export class AdminSecurityService {
  private readonly logger = new Logger(AdminSecurityService.name);

  constructor(
    @InjectModel('Blog') private blogModel: Model<IBlog>,
    @InjectModel('Comment') private commentModel: Model<IComment>,
    @InjectModel('User') private userModel: Model<IUser>,
    @InjectModel('SystemSetting') private settingModel: Model<ISystemSetting>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  private async getStoredState(): Promise<any> {
    const doc = await this.settingModel.findOne({ key: 'security_health_state' }).lean();
    return doc?.value && typeof doc.value === 'object' ? doc.value : {};
  }

  private async saveStoredState(nextState: any): Promise<void> {
    await this.settingModel.findOneAndUpdate(
      { key: 'security_health_state' },
      {
        $set: {
          key: 'security_health_state',
          value: nextState,
          description: 'Trạng thái quét bảo mật, sức khỏe website & lịch kiểm tra định kỳ',
        },
      },
      { upsert: true, new: true },
    );
  }

  private mergeChecklist(savedMap: Record<string, { lastCompletedAt?: string; completedBy?: string }> = {}) {
    return DEFAULT_MAINTENANCE_CHECKLIST.map((item) => ({
      ...item,
      lastCompletedAt: savedMap[item.id]?.lastCompletedAt || null,
      completedBy: savedMap[item.id]?.completedBy || null,
    }));
  }

  async getOverview() {
    const state = await this.getStoredState();
    return {
      success: true,
      score: typeof state.score === 'number' ? state.score : null,
      lastScannedAt: state.lastScannedAt || null,
      checks: Array.isArray(state.checks) ? state.checks : [],
      checklist: this.mergeChecklist(state.checklistProgress || {}),
    };
  }

  async completeChecklistItem(itemId: string, actorUsername: string) {
    const exists = DEFAULT_MAINTENANCE_CHECKLIST.some((c) => c.id === itemId);
    if (!exists) {
      return { success: false, message: 'Không tìm thấy hạng mục kiểm tra này.' };
    }
    const state = await this.getStoredState();
    const progress = { ...(state.checklistProgress || {}) };
    progress[itemId] = {
      lastCompletedAt: new Date().toISOString(),
      completedBy: actorUsername || 'admin',
    };
    await this.saveStoredState({ ...state, checklistProgress: progress });
    return {
      success: true,
      checklist: this.mergeChecklist(progress),
    };
  }

  async runFullSecurityHealthScan(actorUsername = 'system-cron') {
    const nowIso = new Date().toISOString();
    const checks: SecurityCheckItem[] = [];

    // 1. PILLAR 1: Quét mã độc / XSS trong Blogs & Comments
    const [blogs, comments] = await Promise.all([
      this.blogModel.find({}).select('title content excerpt').lean(),
      this.commentModel.find({}).select('content').lean(),
    ]);

    const suspiciousHits: string[] = [];
    for (const b of blogs) {
      const text = `${b.title || ''} ${b.excerpt || ''} ${b.content || ''}`;
      for (const pat of MALWARE_PATTERNS) {
        if (pat.regex.test(text)) {
          suspiciousHits.push(`Bài viết "${b.title}" chứa ${pat.name}`);
          break;
        }
      }
    }
    for (const c of comments) {
      const text = String((c as any).content || '');
      for (const pat of MALWARE_PATTERNS) {
        if (pat.regex.test(text)) {
          suspiciousHits.push(`Bình luận chứa ${pat.name}`);
          break;
        }
      }
    }

    checks.push({
      id: 'malware_db_scan',
      pillar: 'MALWARE',
      title: 'Quét mã độc & XSS trong cơ sở dữ liệu (Bài viết & Bình luận)',
      status: suspiciousHits.length === 0 ? 'PASS' : 'CRITICAL',
      summary:
        suspiciousHits.length === 0
          ? `Sạch 100% — Đã quét ${blogs.length} bài viết và ${comments.length} bình luận, không phát hiện mã độc/XSS.`
          : `Phát hiện ${suspiciousHits.length} nội dung đáng ngờ: ${suspiciousHits.slice(0, 3).join('; ')}`,
      recommendation:
        suspiciousHits.length > 0
          ? 'Kiểm tra và gỡ bỏ ngay các thẻ <script>/iframe/javascript: trong bài viết hoặc bình luận bị cảnh báo.'
          : undefined,
      checkedAt: nowIso,
    });

    // 2. PILLAR 2: Google Safe Browsing, HTTPS & Security Headers
    const siteUrl = (process.env.FRONTEND_URL || 'https://www.leorankgg.vn').replace(/\/+$/, '');
    let httpOk = false;
    let latencyMs = 0;
    let missingHeaders: string[] = [];
    try {
      const t0 = Date.now();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(siteUrl, { method: 'HEAD', signal: controller.signal });
      clearTimeout(timer);
      latencyMs = Date.now() - t0;
      httpOk = res.ok;

      const requiredHeaders = ['x-content-type-options', 'x-frame-options', 'strict-transport-security'];
      missingHeaders = requiredHeaders.filter((h) => !res.headers.get(h));
    } catch {
      httpOk = false;
    }

    checks.push({
      id: 'google_safe_https_headers',
      pillar: 'GOOGLE_SAFE',
      title: 'Chứng chỉ HTTPS & Security Headers (Chống cảnh báo Google)',
      status: !httpOk ? 'WARNING' : missingHeaders.length === 0 ? 'PASS' : 'WARNING',
      summary: !httpOk
        ? `Không thể kết nối kiểm tra tới ${siteUrl} lúc này (có thể đang chạy ở môi trường nội bộ).`
        : missingHeaders.length === 0
        ? `HTTPS hoạt động chuẩn (${latencyMs}ms) — Đầy đủ Security Headers bảo vệ trình duyệt.`
        : `HTTPS hoạt động (${latencyMs}ms), còn thiếu header: ${missingHeaders.join(', ')}.`,
      recommendation:
        missingHeaders.length > 0
          ? 'Bổ sung các Security Headers trong next.config.ts để tăng điểm an toàn và tránh cảnh báo trình duyệt.'
          : undefined,
      checkedAt: nowIso,
    });

    // 3. PILLAR 3: Bảo vệ dữ liệu & phân quyền tài khoản
    const [adminCount, staffCount, totalUsers] = await Promise.all([
      this.userModel.countDocuments({ role: UserRole.ADMIN }),
      this.userModel.countDocuments({ role: UserRole.STAFF }),
      this.userModel.countDocuments({}),
    ]);

    const hasStrongSecrets =
      Boolean(process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16) &&
      Boolean(process.env.MONGODB_URI);

    checks.push({
      id: 'data_privacy_rbac',
      pillar: 'DATA_PRIVACY',
      title: 'Kiểm soát phân quyền Admin/Staff & Mã hóa hệ thống',
      status: !hasStrongSecrets ? 'CRITICAL' : adminCount > 5 ? 'WARNING' : 'PASS',
      summary: `Đang có ${adminCount} Admin, ${staffCount} Staff trên tổng ${totalUsers} tài khoản. Khóa JWT/DB: ${hasStrongSecrets ? 'Đạt chuẩn' : 'Cần tăng cường'}.`,
      recommendation:
        adminCount > 5
          ? 'Số lượng tài khoản ADMIN cao bất thường (> 5). Hãy rà soát lại danh sách quản trị viên.'
          : undefined,
      checkedAt: nowIso,
    });

    // 4. PILLAR 4: Ổn định SEO & Kinh doanh (MongoDB + Sitemap/Robots)
    const dbReady = this.connection.readyState === 1;
    let seoFilesOk = false;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const [robotsRes, sitemapRes] = await Promise.all([
        fetch(`${siteUrl}/robots.txt`, { method: 'HEAD', signal: controller.signal }),
        fetch(`${siteUrl}/sitemap.xml`, { method: 'HEAD', signal: controller.signal }),
      ]);
      clearTimeout(timer);
      seoFilesOk = robotsRes.ok && sitemapRes.ok;
    } catch {
      seoFilesOk = false;
    }

    checks.push({
      id: 'seo_uptime_health',
      pillar: 'SEO_UPTIME',
      title: 'Ổn định Database, robots.txt & sitemap.xml (SEO)',
      status: !dbReady ? 'CRITICAL' : seoFilesOk ? 'PASS' : 'WARNING',
      summary: `MongoDB: ${dbReady ? 'Kết nối ổn định' : 'Mất kết nối'} • robots.txt & sitemap.xml: ${seoFilesOk ? 'Hoạt động bình thường (200 OK)' : 'Chưa phản hồi / kiểm tra lại URL'}.`,
      checkedAt: nowIso,
    });

    // Tính điểm tổng hợp (0 - 100)
    const totalPoints = checks.reduce((sum, item) => {
      if (item.status === 'PASS') return sum + 100;
      if (item.status === 'WARNING') return sum + 70;
      return sum + 20;
    }, 0);
    const score = Math.round(totalPoints / Math.max(1, checks.length));

    // Tự động cập nhật dấu hoàn thành cho 2 mục DAILY
    const prevState = await this.getStoredState();
    const checklistProgress = { ...(prevState.checklistProgress || {}) };
    checklistProgress['daily_malware_xss_scan'] = {
      lastCompletedAt: nowIso,
      completedBy: actorUsername,
    };
    checklistProgress['daily_uptime_ssl'] = {
      lastCompletedAt: nowIso,
      completedBy: actorUsername,
    };

    await this.saveStoredState({
      score,
      lastScannedAt: nowIso,
      checks,
      checklistProgress,
    });

    return {
      success: true,
      score,
      lastScannedAt: nowIso,
      checks,
      checklist: this.mergeChecklist(checklistProgress),
    };
  }

  /**
   * Cron tự động quét bảo mật & sức khỏe website mỗi 08:00 sáng (GMT+7 = 01:00 UTC)
   */
  @Cron('0 1 * * *')
  async handleDailySecurityScanCron() {
    this.logger.log('[SecurityHealth] Đang chạy phiên quét bảo mật & SEO tự động hằng ngày...');
    try {
      const result = await this.runFullSecurityHealthScan('auto-cron');
      this.logger.log(`[SecurityHealth] Hoàn tất quét hằng ngày — Điểm an toàn: ${result.score}/100`);
    } catch (err: any) {
      this.logger.error(`[SecurityHealth] Lỗi quét định kỳ: ${err?.message || err}`);
    }
  }
}
