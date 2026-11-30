import { Language } from './types';

export type TargetLanguage = Exclude<Language, 'vi'>;

// Vietnamese diacritic character detector
export const VIETNAMESE_DIACRITIC_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỪỨỰỬỮỲÝỴỶỸĐ]/;

// CJK / Hangul detector (already Korean or Japanese)
const CJK_OR_HANGUL_REGEX = /[\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF]/;

// Common unaccented Vietnamese words that may appear standalone without diacritics
const UNACCENTED_VI_EXACT = new Set([
  'sao',
  'don',
  'cay',
  'huy',
  'xem',
  'xoa',
  'luu',
  'gui',
  'nap',
  'rut',
  'vi',
  'thue',
  'khac',
  'ngay',
  'moi',
  'cao',
  'thap',
  'khach',
  'thang',
  'thua',
  'tran',
  'tuong',
  'tat ca',
  'mien phi',
  'quay lai',
  'tiep tuc',
  'bat dau',
  'ghi chu',
  'xac nhan',
  'hoan thanh',
  'dang cay',
  'da huy',
]);

// High-frequency exact UI & Esports dictionary (instant 0ms translation, native quality)
export const EXACT_GLOSSARY: Record<string, Record<TargetLanguage, string>> = {
  // Navigation & Core Shell
  'Trang chủ': { en: 'Home', kr: '홈', jp: 'ホーム' },
  'Tổng quan': { en: 'Dashboard', kr: '대시보드', jp: 'ダッシュボード' },
  'Thuê Ngay': { en: 'Hire Now', kr: '지금 의뢰', jp: '今すぐ依頼' },
  'Thuê ngay': { en: 'Hire Now', kr: '지금 의뢰', jp: '今すぐ依頼' },
  'Dịch vụ': { en: 'Services', kr: '서비스', jp: 'サービス' },
  'Dịch Vụ': { en: 'Services', kr: '서비스', jp: 'サービス' },
  'Hội Viên VIP': { en: 'VIP Membership', kr: 'VIP 멤버십', jp: 'VIP会員' },
  'Hội viên VIP': { en: 'VIP Membership', kr: 'VIP 멤버십', jp: 'VIP会員' },
  'Hội Viên VIP Pass': { en: 'VIP Pass', kr: 'VIP 패스', jp: 'VIPパス' },
  'Tin tức': { en: 'Blog', kr: '블로그', jp: 'ブログ' },
  'Tin Tức': { en: 'Blog', kr: '블로그', jp: 'ブログ' },
  'Đơn hàng': { en: 'Orders', kr: '주문 내역', jp: '注文' },
  'Đơn Hàng': { en: 'Orders', kr: '주문 내역', jp: '注文' },
  'Ví tiền': { en: 'Wallet', kr: '지갑', jp: 'ウォレット' },
  'Ví Tiền': { en: 'Wallet', kr: '지갑', jp: 'ウォレット' },
  'Tích điểm đổi quà': { en: 'Rewards & Loyalty', kr: '포인트 & 리워드', jp: 'ポイント＆特典' },
  'Tích Điểm Đổi Quà': { en: 'Rewards & Loyalty', kr: '포인트 & 리워드', jp: 'ポイント＆特典' },
  'Yêu thích': { en: 'Favorites', kr: '즐겨찾기', jp: 'お気に入り' },
  'Yêu Thích': { en: 'Favorites', kr: '즐겨찾기', jp: 'お気に入り' },
  'Hồ sơ': { en: 'Profile', kr: '프로필', jp: 'プロフィール' },
  'Hồ Sơ': { en: 'Profile', kr: '프로필', jp: 'プロフィール' },
  'Thông báo': { en: 'Notifications', kr: '알림', jp: '通知' },
  'Không có thông báo mới': { en: 'No new notifications', kr: '새 알림이 없습니다', jp: '新しい通知はありません' },
  'Không có thông báo chưa đọc': { en: 'No unread notifications', kr: '읽지 않은 알림이 없습니다', jp: '未読の通知はありません' },
  'Chưa đọc': { en: 'Unread', kr: '읽지 않음', jp: '未読' },
  'Đã đọc': { en: 'Read', kr: '읽음', jp: '既読' },
  'Đọc tất cả': { en: 'Mark all read', kr: '모두 읽음', jp: 'すべて既読' },
  'Đã đọc tất cả': { en: 'All read', kr: '모두 읽음', jp: 'すべて既読済み' },
  'Đánh dấu tất cả là đã đọc': { en: 'Mark all as read', kr: '모두 읽음으로 표시', jp: 'すべて既読にする' },
  'Đã đánh dấu tất cả thông báo là đã đọc': { en: 'All notifications marked as read', kr: '모든 알림을 읽음으로 표시했습니다', jp: 'すべての通知を既読にしました' },
  'Chọn Ngôn Ngữ (Language)': { en: 'Select Language', kr: '언어 선택', jp: '言語を選択' },
  'Chọn ngôn ngữ': { en: 'Select Language', kr: '언어 선택', jp: '言語を選択' },
  'Đăng nhập': { en: 'Sign In', kr: '로그인', jp: 'ログイン' },
  'Đăng Nhập': { en: 'Sign In', kr: '로그인', jp: 'ログイン' },
  'Đăng ký': { en: 'Sign Up', kr: '회원가입', jp: '新規登録' },
  'Đăng Ký': { en: 'Sign Up', kr: '회원가입', jp: '新規登録' },
  'Đăng xuất': { en: 'Sign Out', kr: '로그아웃', jp: 'ログアウト' },
  'Đăng ký Trở thành Booster': { en: 'Become a Booster', kr: '부스터 지원하기', jp: 'ブースター登録' },
  'Gỡ Quyền Booster': { en: 'Resign as Booster', kr: '부스터 권한 해제', jp: 'ブースター辞退' },
  'Gỡ quyền Booster': { en: 'Resign as Booster', kr: '부스터 권한 해제', jp: 'ブースター辞退' },
  'Khu vực Booster': { en: 'Booster Zone', kr: '부스터 존', jp: 'ブースターゾーン' },
  'Sàn việc làm': { en: 'Job Market', kr: '작업 마켓', jp: '案件マーケット' },
  'Đơn đang làm': { en: 'Active Jobs', kr: '진행 중인 작업', jp: '進行中の案件' },
  'Quản lý dịch vụ': { en: 'Manage Services', kr: '서비스 관리', jp: 'サービス管理' },
  'Quản Trị Viên (Admin)': { en: 'Administrator', kr: '관리자 (Admin)', jp: '管理者 (Admin)' },
  'Nhân Viên Vận Hành': { en: 'Operations Staff', kr: '운영 스태프', jp: '運営スタッフ' },
  'Vận Hành & Đơn Hàng': { en: 'Operations & Orders', kr: '운영 및 주문', jp: '運営・注文' },
  'Tài Chính & Kế Toán': { en: 'Finance & Billing', kr: '재무 및 정산', jp: '財務・会計' },
  'Marketing & Sự Kiện': { en: 'Marketing & Events', kr: '마케팅 및 이벤트', jp: 'マーケティング・イベント' },
  'Hệ Thống & Kỹ Thuật': { en: 'System & Technical', kr: '시스템 및 기술', jp: 'システム・技術' },
  'Quản lý Tranh chấp': { en: 'Disputes', kr: '분쟁 관리', jp: '紛争管理' },
  'Quản lý Rút tiền': { en: 'Withdrawals', kr: '출금 관리', jp: '出金管理' },
  'Quản lý Tiền cọc': { en: 'Deposits', kr: '보증금 관리', jp: 'デポジット管理' },
  'Quản lý Tiền cọc & Nạp': { en: 'Deposits & Top-ups', kr: '충전 및 보증금 관리', jp: '入金・デポジット管理' },
  'Sự Kiện & Ngân Sách': { en: 'Events & Budget', kr: '이벤트 및 예산', jp: 'イベント・予算' },
  'Quản lý Nhân Viên': { en: 'Staff Management', kr: '스태프 관리', jp: 'スタッフ管理' },
  'Cấu hình Tựa Game': { en: 'Game Settings', kr: '게임 설정', jp: 'ゲーム設定' },
  'Quản Lý Cron': { en: 'Cron Jobs', kr: '크론 작업 관리', jp: 'Cron管理' },
  'Lưu lượng & SEO Traffic': { en: 'Traffic & SEO', kr: '트래픽 및 SEO', jp: 'トラフィック・SEO' },

  // Common Buttons & Actions
  'Quay lại': { en: 'Back', kr: '뒤로', jp: '戻る' },
  'Quay lại danh sách đơn hàng': { en: 'Back to orders', kr: '주문 목록으로 돌아가기', jp: '注文一覧に戻る' },
  'Xác nhận': { en: 'Confirm', kr: '확인', jp: '確認' },
  'Hủy': { en: 'Cancel', kr: '취소', jp: 'キャンセル' },
  'Hủy bỏ': { en: 'Cancel', kr: '취소', jp: 'キャンセル' },
  'Đóng': { en: 'Close', kr: '닫기', jp: '閉じる' },
  'Lưu thay đổi': { en: 'Save Changes', kr: '변경 사항 저장', jp: '変更を保存' },
  'Tìm kiếm': { en: 'Search', kr: '검색', jp: '検索' },
  'Đặt lại': { en: 'Reset', kr: '초기화', jp: 'リセット' },
  'Xem chi tiết': { en: 'View Details', kr: '상세 보기', jp: '詳細を見る' },
  'Xem hồ sơ': { en: 'View Profile', kr: '프로필 보기', jp: 'プロフィールを見る' },
  'Xem tất cả': { en: 'View All', kr: '모두 보기', jp: 'すべて見る' },
  'Đọc tiếp': { en: 'Read More', kr: '더 보기', jp: '続きを読む' },
  'Tất cả': { en: 'All', kr: '전체', jp: 'すべて' },
  'Mới': { en: 'New', kr: '신규', jp: '新着' },
  'Khuyên dùng': { en: 'Recommended', kr: '추천', jp: 'おすすめ' },
  'Theo yêu cầu': { en: 'Custom', kr: '맞춤 선택', jp: '指名制' },
  'Miễn phí': { en: 'Free', kr: '무료', jp: '無料' },
  'Áp dụng': { en: 'Apply', kr: '적용', jp: '適用' },
  'Tiếp tục': { en: 'Continue', kr: '계속하기', jp: '次へ' },
  'Bắt đầu cày': { en: 'Start Boosting', kr: '작업 시작', jp: '作業開始' },
  'Báo cáo hoàn thành': { en: 'Mark Completed', kr: '완료 보고', jp: '完了報告' },
  'Báo cáo sai lệch rank': {
    en: 'Report Rank Mismatch',
    kr: '랭크 불일치 신고',
    jp: 'ランク相違を報告',
  },
  'Báo lỗi / Có vấn đề': { en: 'Report Issue / Dispute', kr: '문제 신고 / 분쟁 신청', jp: '問題を報告 / 紛争申請' },
  'Đánh giá Booster': { en: 'Rate Booster', kr: '부스터 평가', jp: 'ブースターを評価' },
  'Xem ảnh bằng chứng': { en: 'View Proof Image', kr: '증거 사진 보기', jp: '証拠画像を見る' },
  'Nạp tiền': { en: 'Deposit', kr: '충전하기', jp: '入金' },
  'Rút tiền': { en: 'Withdraw', kr: '출금하기', jp: '出金' },
  'Thanh toán ngay': { en: 'Pay Now', kr: '지금 결제', jp: '今すぐ支払う' },
  'Đặt hàng ngay': { en: 'Order Now', kr: '지금 주문', jp: '今すぐ注文' },
  'Đang tải...': { en: 'Loading...', kr: '불러오는 중...', jp: '読み込み中...' },
  'Đang xử lý...': { en: 'Processing...', kr: '처리 중...', jp: '処理中...' },
  'Bắt buộc': { en: 'Required', kr: '필수', jp: '必須' },
  'Tuỳ chọn': { en: 'Optional', kr: '선택', jp: '任意' },
  'Tùy chọn': { en: 'Optional', kr: '선택', jp: '任意' },
  'Cần cày:': { en: 'Target:', kr: '목표:', jp: '必要数:' },
  'Đơn giá:': { en: 'Unit Price:', kr: '단가:', jp: '単価:' },
  'Xuất phát': { en: 'Starting', kr: '시작', jp: '開始' },
  'XUẤT PHÁT': { en: 'STARTING', kr: '시작', jp: '開始' },
  'Mục tiêu': { en: 'Target', kr: '목표', jp: '目標' },
  'Mục tiêu đạt được': { en: 'Target Rank', kr: '목표 랭크', jp: '目標ランク' },
  'MỤC TIÊU ĐẠT ĐƯỢC': { en: 'TARGET RANK', kr: '목표 랭크', jp: '目標ランク' },
  'Dự kiến đạt được': { en: 'Estimated Target', kr: '예상 도달 랭크', jp: '到達予定ランク' },
  'DỰ KIẾN ĐẠT ĐƯỢC': { en: 'ESTIMATED TARGET', kr: '예상 도달 랭크', jp: '到達予定ランク' },
  'Bắt đầu từ': { en: 'Start from', kr: '시작점', jp: '開始' },
  'Phân khúc:': { en: 'Tier:', kr: '구간:', jp: 'ランク帯:' },

  // Games
  'LMHT': { en: 'LoL', kr: 'LoL', jp: 'LoL' },
  'Liên Minh Huyền Thoại': { en: 'League of Legends', kr: '리그 오브 레전드', jp: 'リーグ・オブ・レジェンド' },
  'Liên Quân Mobile': { en: 'Arena of Valor', kr: '아레나 오브 발러', jp: '伝説対決 (AoV)' },
  'Liên Quân': { en: 'Arena of Valor', kr: '아레나 오브 발러', jp: '伝説対決 (AoV)' },
  'LIÊN QUÂN': { en: 'ARENA OF VALOR', kr: '아레나 오브 발러', jp: '伝説対決 (AoV)' },
  'Đấu Trường Chân Lý': { en: 'Teamfight Tactics', kr: '전략적 팀 전투 (TFT)', jp: 'チームファイト タクティクス' },
  'Tốc Chiến': { en: 'Wild Rift', kr: '와일드 리프트', jp: 'ワイルドリフト' },
  'LMHT Rank Đơn': { en: 'LoL Solo/Duo', kr: '롤 솔로랭크', jp: 'LoL ソロランク' },
  'TFT ĐTCL': { en: 'TFT', kr: '전략적 팀 전투', jp: 'TFT' },

  // Boosters Page, Filter Bar & Booster Cards (0ms native quality)
  'Đội Ngũ Booster Xác Thực': { en: 'Verified Booster Team', kr: '인증된 부스터 팀', jp: '認証済みブースターチーム' },
  'ĐỘI NGŨ BOOSTER XÁC THỰC': { en: 'VERIFIED BOOSTER TEAM', kr: '인증된 부스터 팀', jp: '認証済みブースターチーム' },
  'Chọn': { en: 'Choose', kr: '선택', jp: '選ぶ' },
  'CHỌN': { en: 'CHOOSE', kr: '선택', jp: '選ぶ' },
  'Đồng Hành': { en: 'Partner', kr: '파트너', jp: 'パートナー' },
  'ĐỒNG HÀNH': { en: 'PARTNER', kr: '파트너', jp: 'パートナー' },
  'Giao diện thẻ Booster thế hệ mới: Trực quan hóa bậc xếp hạng, tỷ lệ thắng và khung giờ hoạt động ngay trong tầm mắt.': {
    en: 'Next-gen Booster cards: Visualize peak rank, win rate, and working hours at a glance.',
    kr: '차세대 부스터 카드: 최고 랭크, 승률, 활동 시간대를 한눈에 확인하세요.',
    jp: '次世代ブースターカード：ランク、勝率、稼働時間帯をひと目で確認できます。',
  },
  'Tìm kiếm Booster theo tên hoặc nickname...': {
    en: 'Search Booster by name or nickname...',
    kr: '이름 또는 닉네임으로 부스터 검색...',
    jp: '名前やニックネームでブースターを検索...',
  },
  'Tất cả dịch vụ': { en: 'All Services', kr: '전체 서비스', jp: 'すべてのサービス' },
  'Đánh giá cao nhất': { en: 'Highest Rated', kr: '최고 평점순', jp: '高評価順' },
  'Nhiều đơn hoàn thành nhất': { en: 'Most Orders', kr: '완료 주문 많은순', jp: '完了件数順' },
  'Tỷ lệ thắng cao nhất': { en: 'Highest Win Rate', kr: '최고 승률순', jp: '高勝率順' },
  'Sẵn sàng nhận đơn': { en: 'Ready for Orders', kr: '주문 접수 가능', jp: '受注可能' },
  'Đang tạm nghỉ': { en: 'Currently Away', kr: '일시 휴식 중', jp: '一時休止中' },
  'Đơn xong': { en: 'Orders', kr: '완료', jp: '完了数' },
  'Tỷ lệ thắng': { en: 'Win Rate', kr: '승률', jp: '勝率' },
  'Xem dịch vụ & Bảng giá': { en: 'View Services & Pricing', kr: '서비스 및 요금표 보기', jp: 'サービス・料金表を見る' },
  'Lên Hạng': { en: 'Promotion', kr: '승급전', jp: '昇格戦' },
  'Thắng Trận': { en: 'Net Wins', kr: '승수 보장', jp: '勝利数' },
  'Phân Hạng': { en: 'Placements', kr: '배치 경기', jp: 'プレースメント' },
  'Cày Level': { en: 'Leveling', kr: '레벨 육성', jp: 'レベル上げ' },
  'Thông Thạo': { en: 'Mastery', kr: '숙련도', jp: '熟練度' },
  'Huấn Luyện': { en: 'Coaching', kr: '코칭', jp: 'コーチング' },
  'Đấu Đỉnh Cao': { en: 'Apex Queue', kr: '최상위 큐', jp: '上位帯マッチ' },
  'Duo Cùng Booster': { en: 'Duo with Booster', kr: '부스터 듀오', jp: 'ブースターとデュオ' },
  'Duo Booster': { en: 'Duo Boost', kr: '듀오 부스팅', jp: 'デュオブースト' },
  'Cày Sao': { en: 'Star Boost', kr: '별 부스팅', jp: 'スターブースト' },
  'Cày Số Trận': { en: 'Match Boost', kr: '판수 부스팅', jp: '試合数ブースト' },
  'Cày Điểm LP': { en: 'LP Boost', kr: 'LP 부스팅', jp: 'LPブースト' },
  'Cày Rank / Elo Siêu Tốc': { en: 'Express Rank / Elo Boost', kr: '초고속 랭크 / 티어 부스팅', jp: '高速ランクブースト' },
  'Cày Điểm LP Cao Thủ / Thách Đấu': { en: 'Master / Challenger LP Boost', kr: '마스터 / 챌린저 LP 부스팅', jp: 'マスター/チャレンジャーLPブースト' },
  'Phân Hạng Đầu Mùa (5 Trận)': { en: 'Season Placements (5 Games)', kr: '시즌 배치 경기 (5판)', jp: 'プレースメント戦（5試合）' },
  'Cày Cấp Độ 1-30': { en: 'Level 1-30 Leveling', kr: '레벨 1-30 육성', jp: 'レベル1〜30育成' },
  'Cày Thông Thạo Tướng': { en: 'Champion Mastery Boost', kr: '챔피언 숙련도 부스팅', jp: 'チャンピオン熟練度ブースト' },
  'Huấn Luyện Coaching 1-1': { en: '1-on-1 Pro Coaching', kr: '1:1 프로 코칭', jp: '1対1プロコーチング' },
  'Cày Trận Thắng Đảm Bảo': { en: 'Guaranteed Net Wins', kr: '승수 보장 부스팅', jp: '勝利数保証ブースト' },
  'Cày Trận Thắng & LP Cao Thủ': { en: 'Net Wins & Master LP', kr: '승수 보장 & 마스터 LP', jp: '勝利数＆マスターLP' },
  'Cày Rank Liên Quân (Theo Bậc)': { en: 'AoV Rank Boost (By Tier)', kr: '아레나 오브 발러 티어 부스팅', jp: '伝説対決ランクブースト（ティア別）' },
  'Cày Theo Số Trận Liên Quân': { en: 'AoV Net Wins Boost', kr: '아레나 오브 발러 승수 부스팅', jp: '伝説対決勝利数ブースト' },
  'Booster tìm gần đây': { en: 'Recent Booster Searches', kr: '최근 검색한 부스터', jp: '最近の検索履歴' },

  // Ranks (LOL / TFT / AOV / Valorant)
  'Sắt': { en: 'Iron', kr: '아이언', jp: 'アイアン' },
  'Đồng': { en: 'Bronze', kr: '브론즈', jp: 'ブロンズ' },
  'Bạc': { en: 'Silver', kr: '실버', jp: 'シルバー' },
  'Vàng': { en: 'Gold', kr: '골드', jp: 'ゴールド' },
  'Bạch Kim': { en: 'Platinum', kr: '플래티넘', jp: 'プラチナ' },
  'Ngọc Lục Bảo': { en: 'Emerald', kr: '에메랄드', jp: 'エメラルド' },
  'Kim Cương': { en: 'Diamond', kr: '다이아몬드', jp: 'ダイヤモンド' },
  'Tinh Anh': { en: 'Veteran', kr: '베테랑', jp: 'ベテラン' },
  'Cao Thủ': { en: 'Master', kr: '마스터', jp: 'マスター' },
  'Đại Cao Thủ': { en: 'Grandmaster', kr: '그랜드마스터', jp: 'グランドマスター' },
  'Chiến Tướng': { en: 'Conqueror', kr: '컨커러', jp: 'コンカラー' },
  'Chiến Thần': { en: 'Legend', kr: '레전드', jp: 'レジェンド' },
  'Thách Đấu': { en: 'Challenger', kr: '챌린저', jp: 'チャレンジャー' },
  'Huyền Thoại': { en: 'Legend', kr: '레전드', jp: 'レジェンド' },
  'Sao': { en: 'Stars', kr: '성', jp: 'スター' },
  'sao': { en: 'stars', kr: '성', jp: 'スター' },

  // Services
  'Cày Rank / ELO': { en: 'Rank / ELO Boost', kr: '랭크 / 티어 부스팅', jp: 'ランクブースト' },
  'Cày Rank': { en: 'Rank Boost', kr: '랭크 부스팅', jp: 'ランクブースト' },
  'Cày Theo Số Sao': { en: 'Star Boost', kr: '별 부스팅', jp: 'スターブースト' },
  'Cày Theo Số Trận Thắng': { en: 'Net Wins Boost', kr: '승수 보장 부스팅', jp: '勝利数ブースト' },
  'Phân Hạng Đầu Mùa': { en: 'Placement Matches', kr: '배치 경기', jp: 'プレースメント戦' },
  'Thông Thạo Tướng': { en: 'Champion Mastery', kr: '챔피언 숙련도', jp: 'チャンピオン熟練度' },
  'Cày Level 30': { en: 'Level 30 Leveling', kr: '레벨 30 육성', jp: 'レベル30育成' },
  'Cày Điểm (Rank)': { en: 'LP / Point Boost', kr: 'LP / 포인트 부스팅', jp: 'ポイントブースト' },
  'Coaching 1-1': { en: '1-on-1 Coaching', kr: '1:1 코칭', jp: '1対1コーチング' },
  'Ghép Nhanh Tự Động': { en: 'Auto Quick Match', kr: '자동 빠른 매칭', jp: '自動クイックマッチ' },
  'Chỉ Định Booster': { en: 'Choose Specific Booster', kr: '부스터 직접 지정', jp: 'ブースターを指名' },
  'Lựa Chọn Booster': { en: 'Select Booster', kr: '부스터 선택', jp: 'ブースター選択' },
  'Bảng Tính Giá & Đặt Dịch Vụ Cày Rank': {
    en: 'Rank Boost Calculator & Booking',
    kr: '랭크 부스팅 요금 계산 및 주문',
    jp: 'ランクブースト料金計算・注文',
  },
  'Cấu hình chi tiết gói dịch vụ': {
    en: 'Service Package Configuration',
    kr: '서비스 상세 설정',
    jp: 'サービス詳細設定',
  },

  // Order Statuses
  'Chờ thanh toán': { en: 'Pending Payment', kr: '결제 대기', jp: '支払い待ち' },
  'Đã thanh toán': { en: 'Paid', kr: '결제 완료', jp: '支払い済み' },
  'Đang chờ nhận': { en: 'Waiting for Booster', kr: '부스터 대기 중', jp: 'ブースター待ち' },
  'Đã nhận đơn': { en: 'Booster Assigned', kr: '부스터 배정됨', jp: '担当確定' },
  'Đang thực hiện': { en: 'In Progress', kr: '진행 중', jp: '進行中' },
  'Đang cày': { en: 'In Progress', kr: '작업 중', jp: '作業中' },
  'Hoàn thành': { en: 'Completed', kr: '완료됨', jp: '完了' },
  'Đã hoàn thành': { en: 'Completed', kr: '완료됨', jp: '完了' },
  'Đã hủy': { en: 'Cancelled', kr: '취소됨', jp: 'キャンセル済み' },
  'Đã hoàn tiền': { en: 'Refunded', kr: '환불 완료', jp: '返金済み' },
  'Đang khiếu nại': { en: 'Disputed', kr: '분쟁 중', jp: '紛争中' },
  'Khiếu nại': { en: 'Disputed', kr: '분쟁 중', jp: '紛争中' },
  'Sai lệch Rank': { en: 'Rank Mismatch', kr: '랭크 불일치', jp: 'ランク相違' },
  'Thông tin đơn hàng': { en: 'Order Details', kr: '주문 정보', jp: '注文情報' },
  'Tiến độ & Trận đấu': { en: 'Progress & Matches', kr: '진행률 및 경기 기록', jp: '進捗・試合履歴' },

  // Live Activity Toast & Popups (0ms instant, zero flicker)
  'NẠP QR': { en: 'QR DEPOSIT', kr: 'QR 충전', jp: 'QR入金' },
  'NẠP VÍ': { en: 'WALLET TOP-UP', kr: '지갑 충전', jp: 'ウォレット入金' },
  'ĐẶT ĐƠN': { en: 'NEW ORDER', kr: '신규 주문', jp: '新規注文' },
  'ĐÁNH GIÁ': { en: 'REVIEW', kr: '리뷰', jp: 'レビュー' },
  'BÌNH LUẬN': { en: 'COMMENT', kr: '댓글', jp: 'コメント' },
  'HỘI VIÊN VIP': { en: 'VIP MEMBER', kr: 'VIP 멤버십', jp: 'VIP会員' },
  'GIA NHẬP': { en: 'NEW BOOSTER', kr: '신규 합류', jp: '新規参加' },
  'BÀI VIẾT MỚI': { en: 'NEW ARTICLE', kr: '새 글', jp: '新着記事' },
  'Đóng thông báo': { en: 'Dismiss notification', kr: '알림 닫기', jp: '通知を閉じる' },
  'vừa nạp ví qua QR': { en: 'just topped up via QR', kr: '방금 QR로 지갑 충전', jp: 'QRでウォレットに入金しました' },
  'vừa nạp ví CTV qua QR': { en: 'just topped up via QR', kr: '방금 QR로 지갑 충전', jp: 'QRでウォレットに入金しました' },
  'vừa nạp tiền vào ví': { en: 'just topped up wallet', kr: '방금 지갑에 충전', jp: 'ウォレットに入金しました' },
  'vừa đặt đơn cày rank Liên Quân': { en: 'just ordered AoV Rank Boost', kr: '방금 아레나 오브 발러 랭크 주문', jp: '伝説対決ランクブーストを注文しました' },
  'vừa đặt đơn cày rank LMHT': { en: 'just ordered LoL Rank Boost', kr: '방금 LoL 랭크 부스팅 주문', jp: 'LoLランクブーストを注文しました' },
  'vừa đặt đơn cày rank Valorant': { en: 'just ordered Valorant Rank Boost', kr: '방금 발로란트 랭크 부스팅 주문', jp: 'Valorantランクブーストを注文しました' },
  'vừa đặt đơn Net Wins Liên Quân': { en: 'just ordered AoV Star Boost', kr: '방금 아레나 오브 발러 별 부스팅 주문', jp: '伝説対決スターブーストを注文しました' },
  'vừa đánh giá 5★ cho Booster': { en: 'just rated Booster 5★', kr: '방금 부스터에게 5★ 평가', jp: 'ブースターに5★評価しました' },
  'vừa bình luận bài viết': { en: 'just commented on an article', kr: '방금 게시글에 댓글 작성', jp: '記事にコメントしました' },
  'vừa nâng cấp Hội viên VIP': { en: 'just upgraded to VIP Pass', kr: '방금 VIP 멤버십 업그레이드', jp: 'VIP会員にアップグレードしました' },
  'vừa đăng ký gói Hội viên VIP': { en: 'just subscribed to VIP Pass', kr: '방금 VIP 멤버십 가입', jp: 'VIP会員に登録しました' },
  'vừa đăng ký trở thành Booster': { en: 'just applied to become a Booster', kr: '방금 부스터 지원 등록', jp: 'ブースターに応募しました' },
  'vừa xuất bản bài viết mới': { en: 'just published a new article', kr: '방금 새 글을 발행', jp: '新しい記事を公開しました' },

  // Home, Promo, Blogs & Booking High-Frequency UI (0ms native quality)
  'Không hiện lại hôm nay': { en: "Don't show again today", kr: '오늘 하루 보지 않기', jp: '今日は再表示しない' },
  'Không hiển thị lại hôm nay': { en: "Don't show again today", kr: '오늘 하루 보지 않기', jp: '今日は再表示しない' },
  'Xem thể lệ chi tiết': { en: 'View Detailed Rules', kr: '자세한 규정 보기', jp: '詳細ルールを見る' },
  'Thể Lệ Tham Gia Chính Thức': { en: 'Official Event Rules', kr: '공식 이벤트 규정', jp: '公式イベント規約' },
  'Thể lệ & Cách áp dụng thực tế:': { en: 'Rules & How to Apply:', kr: '규정 및 적용 방법:', jp: '規約・適用方法:' },
  'Bảo chứng Escrow 100%': { en: '100% Escrow Protected', kr: '100% 에스크로 보호', jp: '100%エスクロー保証' },
  'ĐTCL': { en: 'TFT', kr: 'TFT', jp: 'TFT' },
  'ĐỀ XUẤT': { en: 'FEATURED', kr: '추천', jp: 'おすすめ' },
  'PHỔ BIẾN': { en: 'POPULAR', kr: '인기', jp: '人気' },
  'XU HƯỚNG': { en: 'TRENDING', kr: '트렌드', jp: 'トレンド' },
  'Hệ Sinh Thái Game Hỗ Trợ': { en: 'Supported Games Ecosystem', kr: '지원 게임 생태계', jp: '対応ゲーム一覧' },
  'Chọn Tựa Game Của Bạn': { en: 'Choose Your Game', kr: '플레이할 게임 선택', jp: 'ゲームを選択' },
  'Sàn Dịch Vụ': { en: 'Services Hub', kr: '서비스 마켓', jp: 'サービス一覧' },
  'Tiêu Điểm Meta': { en: 'Meta Spotlight', kr: '메타 스포트라이트', jp: 'メタ注目記事' },
  'lượt xem': { en: 'views', kr: '조회수', jp: '閲覧' },
  'phút đọc': { en: 'min read', kr: '분 읽기', jp: '分で読了' },
  'Đọc Bài Viết': { en: 'Read Article', kr: '글 읽기', jp: '記事を読む' },
  'Chi tiết bài viết': { en: 'Article Details', kr: '기사 자세히 보기', jp: '記事の詳細' },
  'đơn hoàn thành': { en: 'completed orders', kr: '건 완료', jp: '件完了' },
  'Đổi người khác': { en: 'Switch Booster', kr: '다른 부스터 선택', jp: '別のブースターへ変更' },
  'Ghép nhanh': { en: 'Quick Match', kr: '빠른 매칭', jp: 'クイックマッチ' },
  'Nhấn vào thẻ để đổi rank': { en: 'Click card to change rank', kr: '카드를 클릭해 랭크 변경', jp: 'カードをクリックしてランク変更' },
  'Rank Hiện Tại': { en: 'Current Rank', kr: '현재 랭크', jp: '現在のランク' },
  'Rank Mong Muốn': { en: 'Desired Rank', kr: '목표 랭크', jp: '目標ランク' },
  'Tìm và ghép Booster khác': { en: 'Find and match another Booster', kr: '다른 부스터 찾기 및 매칭', jp: '別のブースターを探す' },
  'Mã giảm giá (nếu có)': { en: 'Promo code (optional)', kr: '할인 코드 (선택)', jp: '割引コード（任意）' },
  'Điền mật khẩu': { en: 'Enter password', kr: '비밀번호 입력', jp: 'パスワードを入力' },
  'Tài khoản Garena (Tên đăng nhập / Email / SĐT)': {
    en: 'Garena Account (Username / Email / Phone)',
    kr: 'Garena 계정 (아이디 / 이메일 / 전화번호)',
    jp: 'Garenaアカウント（ID / メール / 電話番号）',
  },

  // Account & Form labels
  'Số điện thoại': { en: 'Phone Number', kr: '전화번호', jp: '電話番号' },
  'Email liên hệ': { en: 'Contact Email', kr: '연락처 이메일', jp: '連絡先メール' },
  'Facebook cá nhân': { en: 'Facebook Profile', kr: '페이스북', jp: 'Facebook' },
  'Dịch vụ cung cấp': { en: 'Services Offered', kr: '제공 서비스', jp: '提供サービス' },
  'Tên đăng nhập / ID game': { en: 'Game Username / ID', kr: '게임 아이디 / 계정', jp: 'ゲームID / ユーザー名' },
  'Mật khẩu game': { en: 'Game Password', kr: '게임 비밀번호', jp: 'ゲームパスワード' },
  'Nền tảng đăng nhập': { en: 'Login Platform', kr: '로그인 플랫폼', jp: 'ログインプラットフォーム' },
  'Máy chủ (Server)': { en: 'Server', kr: '서버', jp: 'サーバー' },
  'Ghi chú cho Booster (tuỳ chọn)': { en: 'Note for Booster (optional)', kr: '부스터 요청사항 (선택)', jp: 'ブースターへのメモ（任意）' },
  'Số sao hiện tại': { en: 'Current Stars', kr: '현재 별', jp: '現在のスター数' },
  'SỐ SAO HIỆN TẠI': { en: 'CURRENT STARS', kr: '현재 별', jp: '現在のスター数' },
  'Số sao mong muốn': { en: 'Desired Stars', kr: '목표 별', jp: '目標スター数' },
  'SỐ SAO MONG MUỐN': { en: 'DESIRED STARS', kr: '목표 별', jp: '目標スター数' },
};

// Case-insensitive lookup index built once
const LOWER_GLOSSARY = new Map<string, Record<TargetLanguage, string>>();
for (const [k, v] of Object.entries(EXACT_GLOSSARY)) {
  LOWER_GLOSSARY.set(k.toLowerCase(), v);
}

// Rank terms ordered longest-first for pattern replacement (Unicode-safe boundaries!)
const RANK_PATTERNS: Array<{ vi: RegExp; map: Record<TargetLanguage, string> }> = [
  { vi: /Ngọc Lục Bảo/giu, map: { en: 'Emerald', kr: '에메랄드', jp: 'エメラルド' } },
  { vi: /Đại Cao Thủ/giu, map: { en: 'Grandmaster', kr: '그랜드마스터', jp: 'グランドマスター' } },
  { vi: /Chiến Tướng/giu, map: { en: 'Conqueror', kr: '컨커러', jp: 'コンカラー' } },
  { vi: /Chiến Thần/giu, map: { en: 'Legend', kr: '레전드', jp: 'レジェンド' } },
  { vi: /Huyền Thoại/giu, map: { en: 'Legend', kr: '레전드', jp: 'レジェンド' } },
  { vi: /Thách Đấu/giu, map: { en: 'Challenger', kr: '챌린저', jp: 'チャレンジャー' } },
  { vi: /Kim Cương/giu, map: { en: 'Diamond', kr: '다이아몬드', jp: 'ダイヤモンド' } },
  { vi: /Bạch Kim/giu, map: { en: 'Platinum', kr: '플래티넘', jp: 'プラチナ' } },
  { vi: /Tinh Anh/giu, map: { en: 'Veteran', kr: '베테랑', jp: 'ベテラン' } },
  { vi: /Cao Thủ/giu, map: { en: 'Master', kr: '마스터', jp: 'マスター' } },
  { vi: /(?<![\p{L}\p{N}_])Vàng(?![\p{L}\p{N}_])/giu, map: { en: 'Gold', kr: '골드', jp: 'ゴールド' } },
  { vi: /(?<![\p{L}\p{N}_])Đồng(?![\p{L}\p{N}_])/giu, map: { en: 'Bronze', kr: '브론즈', jp: 'ブロンズ' } },
  { vi: /(?<![\p{L}\p{N}_])Bạc(?![\p{L}\p{N}_])/giu, map: { en: 'Silver', kr: '실버', jp: 'シルバー' } },
  { vi: /(?<![\p{L}\p{N}_])Sắt(?![\p{L}\p{N}_])/giu, map: { en: 'Iron', kr: '아이언', jp: 'アイアン' } },
];

export function needsTranslation(raw: string): boolean {
  const text = raw.trim();
  if (!text) return false;
  if (text.length === 1 && !VIETNAMESE_DIACRITIC_REGEX.test(text)) return false;

  // Skip already-CJK/Hangul text unless it still contains Vietnamese diacritics
  if (CJK_OR_HANGUL_REGEX.test(text) && !VIETNAMESE_DIACRITIC_REGEX.test(text)) {
    return false;
  }

  // Skip pure numbers, currencies, codes, emails, URLs, handles
  if (/^[\d\s.,+\-*/%$€£¥₩đ₫()[\]:|•·→➔➜★✦]+$/i.test(text)) return false;
  if (/^[\d\s.,+\-]+VNĐ$/i.test(text)) return true; // fast-path to VND in translateInstant
  if (/^https?:\/\//i.test(text)) return false;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return false;
  if (/^@[a-zA-Z0-9_.-]+$/.test(text)) return false;
  if (/^#?[A-Z]{2,5}-[A-Z0-9]{4,}$/.test(text)) return false;

  // Instant match in exact glossary
  if (EXACT_GLOSSARY[text] || LOWER_GLOSSARY.has(text.toLowerCase())) return true;

  // Any Vietnamese diacritic -> definitely needs translation
  if (VIETNAMESE_DIACRITIC_REGEX.test(text)) return true;

  // Unaccented standalone Vietnamese UI words or "+3 Sao" / "5 sao"
  const lower = text.toLowerCase();
  if (UNACCENTED_VI_EXACT.has(lower)) return true;
  if (/^[+-]?\d+\s*sao\b/i.test(text)) return true;
  if (/đ\s*\/\s*sao/i.test(text)) return true;
  if (/(?:T2\s*-\s*(?:T[3-7]|CN))/i.test(text)) return true;

  return false;
}

/**
 * Synchronous 0ms translation for exact glossary terms and structured gaming patterns
 * (ranks, divisions, star counts, relative times). Returns null if server batch translation is needed.
 */
export function translateInstant(raw: string, target: TargetLanguage): string | null {
  const leadingSpace = raw.match(/^\s*/)?.[0] || '';
  const trailingSpace = raw.match(/\s*$/)?.[0] || '';
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // 1. Exact glossary lookup
  const exact = EXACT_GLOSSARY[trimmed] || LOWER_GLOSSARY.get(trimmed.toLowerCase());
  if (exact) {
    return `${leadingSpace}${exact[target]}${trailingSpace}`;
  }

  // 2. Division label: "Đoàn V" / "ĐOÀN I"
  const divMatch = trimmed.match(/^đoàn\s+([IVX1-5]+)$/i);
  if (divMatch) {
    const num = divMatch[1].toUpperCase();
    const out =
      target === 'en' ? `Div ${num}` : target === 'kr' ? `티어 ${num}` : `ティア ${num}`;
    return `${leadingSpace}${out}${trailingSpace}`;
  }

  // 3. Star count: "+5 Sao", "3 sao", "0 sao"
  const starMatch = trimmed.match(/^([+-]?\d+)\s*sao$/i);
  if (starMatch) {
    const n = starMatch[1];
    const abs = Math.abs(Number(n));
    const out =
      target === 'en'
        ? `${n} ${abs === 1 ? 'Star' : 'Stars'}`
        : target === 'kr'
        ? `${n}성`
        : `${n}スター`;
    return `${leadingSpace}${out}${trailingSpace}`;
  }

  // 4. Relative time: "5 phút trước", "2 giờ trước", "3 ngày trước", "Vừa xong"
  if (/^vừa xong$/i.test(trimmed)) {
    const out = target === 'en' ? 'Just now' : target === 'kr' ? '방금 전' : 'たった今';
    return `${leadingSpace}${out}${trailingSpace}`;
  }
  const relMatch = trimmed.match(/^(\d+)\s*(giây|phút|giờ|ngày|tuần|tháng)\s*trước$/i);
  if (relMatch) {
    const n = relMatch[1];
    const unit = relMatch[2].toLowerCase();
    const map: Record<string, Record<TargetLanguage, string>> = {
      giây: { en: `${n}s ago`, kr: `${n}초 전`, jp: `${n}秒前` },
      phút: { en: `${n}m ago`, kr: `${n}분 전`, jp: `${n}分前` },
      giờ: { en: `${n}h ago`, kr: `${n}시간 전`, jp: `${n}時間前` },
      ngày: { en: `${n}d ago`, kr: `${n}일 전`, jp: `${n}日前` },
      tuần: { en: `${n}w ago`, kr: `${n}주 전`, jp: `${n}週間前` },
      tháng: { en: `${n}mo ago`, kr: `${n}개월 전`, jp: `${n}ヶ月前` },
    };
    if (map[unit]) {
      return `${leadingSpace}${map[unit][target]}${trailingSpace}`;
    }
  }

  // 5. Completed orders counter: "0 đơn hoàn thành", "25.000+ Đơn hoàn thành"
  const orderCountMatch = trimmed.match(/^([\d.,]+\+?)\s*đơn hoàn thành$/i);
  if (orderCountMatch) {
    const n = orderCountMatch[1];
    const out =
      target === 'en'
        ? `${n} Completed Orders`
        : target === 'kr'
        ? `${n}건 완료`
        : `${n}件完了`;
    return `${leadingSpace}${out}${trailingSpace}`;
  }

  // 6. Pure Rank strings like "Tinh Anh IV (1 sao)", "Chiến Tướng (50 sao)", "Cao Thủ 11 sao", "Kim Cương I"
  const pureRankTest =
    /^(?:Ngọc Lục Bảo|Đại Cao Thủ|Chiến Tướng|Chiến Thần|Huyền Thoại|Thách Đấu|Kim Cương|Bạch Kim|Tinh Anh|Cao Thủ|Vàng|Đồng|Bạc|Sắt)(?:\s+[IVX1-5]+)?(?:\s*\(?\s*\d+\s*(?:sao|★|LP|RR)\+?\s*\)?)?(?:\s*(?:➔|→|-)\s*(?:Ngọc Lục Bảo|Đại Cao Thủ|Chiến Tướng|Chiến Thần|Huyền Thoại|Thách Đấu|Kim Cương|Bạch Kim|Tinh Anh|Cao Thủ|Vàng|Đồng|Bạc|Sắt)(?:\s+[IVX1-5]+)?(?:\s*\(?\s*\d+\s*(?:sao|★|LP|RR)\+?\s*\)?)?)?$/i;

  if (pureRankTest.test(trimmed)) {
    let result = trimmed;
    for (const rp of RANK_PATTERNS) {
      result = result.replace(rp.vi, rp.map[target]);
    }
    result = result.replace(/(\d+)\s*sao/gi, (_, num) => {
      if (target === 'en') return `${num} ${Number(num) === 1 ? 'star' : 'stars'}`;
      if (target === 'kr') return `${num}성`;
      return `星${num}`;
    });
    return `${leadingSpace}${result}${trailingSpace}`;
  }

  // 7. Currency VNĐ -> VND & Unit price per star: "Đơn giá: 30.000 đ/Sao" or "đ/Sao"
  if (/^[\d\s.,+\-]+VNĐ$/i.test(trimmed)) {
    return `${leadingSpace}${trimmed.replace(/VNĐ$/i, 'VND')}${trailingSpace}`;
  }
  if (/^đ\/sao$/i.test(trimmed)) {
    const out = target === 'en' ? '₫/Star' : target === 'kr' ? '₫/성' : '₫/星';
    return `${leadingSpace}${out}${trailingSpace}`;
  }
  const unitPriceMatch = trimmed.match(/^Đơn giá:\s*([\d.,]+)\s*đ\/sao$/i);
  if (unitPriceMatch) {
    const p = unitPriceMatch[1];
    const out =
      target === 'en'
        ? `Rate: ${p} ₫/Star`
        : target === 'kr'
        ? `단가: ${p} ₫/성`
        : `単価: ${p} ₫/星`;
    return `${leadingSpace}${out}${trailingSpace}`;
  }

  // 8. Booster schedule strings: "T2 - T7 • 08:00 - 17:30 (trừ CN)", "Hàng ngày • 09:00 - 18:00", "Làm từ 8:00 -> 17:30 Thứ 7, CN"
  if (/(?:Hàng ngày|T2\s*-|trừ CN|Thứ\s*[2-7]|Làm từ\s*\d)/i.test(trimmed)) {
    let out = trimmed;
    const schedReplacements: Array<[RegExp, Record<TargetLanguage, string>]> = [
      [/Hàng ngày/gi, { en: 'Daily', kr: '매일', jp: '毎日' }],
      [/Làm từ\s*/gi, { en: '', kr: '', jp: '' }],
      [/\(trừ CN\)/gi, { en: '(excl. Sun)', kr: '(일 제외)', jp: '(日除く)' }],
      [/trừ CN/gi, { en: 'excl. Sun', kr: '일 제외', jp: '日除く' }],
      [/T2\s*-\s*T7/gi, { en: 'Mon - Sat', kr: '월 - 토', jp: '月〜土' }],
      [/T2\s*-\s*T6/gi, { en: 'Mon - Fri', kr: '월 - 금', jp: '月〜金' }],
      [/T2\s*-\s*CN/gi, { en: 'Mon - Sun', kr: '월 - 일', jp: '月〜日' }],
      [/Thứ 2/gi, { en: 'Mon', kr: '월', jp: '月' }],
      [/Thứ 3/gi, { en: 'Tue', kr: '화', jp: '火' }],
      [/Thứ 4/gi, { en: 'Wed', kr: '수', jp: '水' }],
      [/Thứ 5/gi, { en: 'Thu', kr: '목', jp: '木' }],
      [/Thứ 6/gi, { en: 'Fri', kr: '금', jp: '金' }],
      [/Thứ 7/gi, { en: 'Sat', kr: '토', jp: '土' }],
      [/Chủ nhật/gi, { en: 'Sun', kr: '일', jp: '日' }],
      [/\bCN\b/g, { en: 'Sun', kr: '일', jp: '日' }],
      [/\bT2\b/g, { en: 'Mon', kr: '월', jp: '月' }],
      [/\bT3\b/g, { en: 'Tue', kr: '화', jp: '火' }],
      [/\bT4\b/g, { en: 'Wed', kr: '수', jp: '水' }],
      [/\bT5\b/g, { en: 'Thu', kr: '목', jp: '木' }],
      [/\bT6\b/g, { en: 'Fri', kr: '금', jp: '金' }],
      [/\bT7\b/g, { en: 'Sat', kr: '토', jp: '土' }],
    ];
    for (const [re, m] of schedReplacements) {
      out = out.replace(re, m[target]);
    }
    if (out !== trimmed && !VIETNAMESE_DIACRITIC_REGEX.test(out)) {
      return `${leadingSpace}${out.trim()}${trailingSpace}`;
    }
  }

  return null;
}

/**
 * Protects domain esports terms before machine translation so Korean/Japanese/English
 * translations use accurate gaming terminology rather than literal dictionary words.
 */
const SERVER_PROTECT_TERMS: Array<{ pattern: RegExp; map: Record<TargetLanguage, string> }> = [
  { pattern: /Liên Minh Huyền Thoại/gi, map: { en: 'League of Legends', kr: '리그 오브 레전드', jp: 'リーグ・オブ・レジェンド' } },
  { pattern: /Liên Quân Mobile/gi, map: { en: 'Arena of Valor', kr: '아레나 오브 발러', jp: '伝説対決 (AoV)' } },
  { pattern: /Liên Quân/gi, map: { en: 'Arena of Valor', kr: '아레나 오브 발러', jp: '伝説対決' } },
  { pattern: /Đấu Trường Chân Lý/gi, map: { en: 'Teamfight Tactics', kr: '전략적 팀 전투', jp: 'チームファイト タクティクス' } },
  { pattern: /\bĐTCL\b/g, map: { en: 'TFT', kr: 'TFT', jp: 'TFT' } },
  { pattern: /\bLMHT\b/g, map: { en: 'LoL', kr: 'LoL', jp: 'LoL' } },
  { pattern: /Tốc Chiến/gi, map: { en: 'Wild Rift', kr: '와일드 리프트', jp: 'ワイルドリフト' } },
  { pattern: /Chiến Tướng/gi, map: { en: 'Conqueror', kr: '컨커러', jp: 'コンカラー' } },
  { pattern: /Chiến Thần/gi, map: { en: 'Legend', kr: '레전드', jp: 'レジェンド' } },
  { pattern: /Đại Cao Thủ/gi, map: { en: 'Grandmaster', kr: '그랜드마스터', jp: 'グランドマスター' } },
  { pattern: /Thách Đấu/gi, map: { en: 'Challenger', kr: '챌린저', jp: 'チャレンジャー' } },
  { pattern: /Ngọc Lục Bảo/gi, map: { en: 'Emerald', kr: '에메랄드', jp: 'エメラルド' } },
  { pattern: /Tinh Anh/gi, map: { en: 'Veteran', kr: '베테랑', jp: 'ベテラン' } },
  { pattern: /Cao Thủ/gi, map: { en: 'Master', kr: '마스터', jp: 'マスター' } },
  { pattern: /Kim Cương/gi, map: { en: 'Diamond', kr: '다이아몬드', jp: 'ダイヤモンド' } },
  { pattern: /Bạch Kim/gi, map: { en: 'Platinum', kr: '플래티넘', jp: 'プラチナ' } },
  { pattern: /cày thuê/gi, map: { en: 'boosting', kr: '대리 부스팅', jp: 'ブースティング' } },
  { pattern: /cày rank/gi, map: { en: 'rank boosting', kr: '랭크 부스팅', jp: 'ランクブースト' } },
  { pattern: /leo rank/gi, map: { en: 'rank climbing', kr: '랭크 등반', jp: 'ランク上げ' } },
  { pattern: /toàn sàn/gi, map: { en: 'sitewide', kr: '전체 서비스', jp: '全サービス対象' } },
  { pattern: /\bLEORANK\b/g, map: { en: 'LEORANK', kr: 'LEORANK', jp: 'LEORANK' } },
  { pattern: /\bLeoRank\b/g, map: { en: 'LeoRank', kr: 'LeoRank', jp: 'LeoRank' } },
  { pattern: /Escrow Protection/gi, map: { en: 'Escrow Protection', kr: 'Escrow Protection', jp: 'Escrow Protection' } },
];

export function protectTermsForTranslation(
  text: string,
  target: TargetLanguage
): { masked: string; tokens: Array<{ token: string; value: string }> } {
  const tokens: Array<{ token: string; value: string }> = [];
  let masked = text;

  for (const entry of SERVER_PROTECT_TERMS) {
    masked = masked.replace(entry.pattern, () => {
      const idx = tokens.length;
      const token = `⟪${8000 + idx}⟫`;
      tokens.push({ token, value: entry.map[target] });
      return token;
    });
  }

  return { masked, tokens };
}

export function restoreProtectedTerms(
  translated: string,
  tokens: Array<{ token: string; value: string }>
): string {
  let out = translated;
  for (const { token, value } of tokens) {
    const id = token.slice(1, -1);
    const flexibleRegex = new RegExp(`⟪\\s*${id}\\s*⟫`, 'g');
    out = out.replace(flexibleRegex, value);
  }
  return out;
}
