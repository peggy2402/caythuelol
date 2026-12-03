import type { DesktopRoute, Locale } from '@/types/desktop';

export interface Translations {
  nav: Record<DesktopRoute, string>;
  common: {
    connected: string;
    previewMode: string;
    offline: string;
    refresh: string;
    loading: string;
    cancel: string;
    confirm: string;
    openWebsite: string;
    version: string;
    upToDate: string;
    upToDateShort: string;
    updateAvailable: string;
    checkForUpdate: string;
    checkingUpdate: string;
    updateNow: string;
    downloadingUpdate: string;
    restartToUpdate: string;
    restarting: string;
    updateLater: string;
    updateBannerAvailableTitle: string;
    updateBannerAvailableDesc: string;
    updateBannerReadyTitle: string;
    updateBannerReadyDesc: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    connectionState: string;
    installedGames: string;
    activeOrders: string;
    spectatorStatus: string;
    quickActions: string;
    scanGamesAction: string;
    openSpectatorAction: string;
    exportDiagnosticsAction: string;
    recentOrders: string;
    noOrdersYet: string;
    signInPrompt: string;
    goToAccount: string;
  };
  orders: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allGames: string;
    emptyTitle: string;
    emptyAuthenticatedDesc: string;
    emptyGuestDesc: string;
    spectatorReady: string;
    spectatorUnavailable: string;
  };
  spectator: {
    title: string;
    subtitle: string;
    sessionMonitor: string;
    deepLinkValidator: string;
    deepLinkPlaceholder: string;
    validateLink: string;
    capabilityMatrix: string;
    vanguardNoticeTitle: string;
    vanguardNoticeBody: string;
    supportedLiveStatus: string;
    unsupportedGame: string;
  };
  games: {
    title: string;
    subtitle: string;
    rescan: string;
    installed: string;
    notFound: string;
    autoDetected: string;
    manualOverride: string;
    selectFolder: string;
    resetPath: string;
    running: string;
    idle: string;
    installPath: string;
    executablePath: string;
  };
  settings: {
    title: string;
    subtitle: string;
    languageTitle: string;
    languageDesc: string;
    networkTitle: string;
    connectionStatusLabel: string;
    connectionEncrypted: string;
    connectionDesc: string;
    updaterTitle: string;
    updaterDesc: string;
    signatureVerified: string;
    diagnosticsTitle: string;
    diagnosticsDesc: string;
    exportButton: string;
    copyJson: string;
    copied: string;
  };
  account: {
    title: string;
    subtitle: string;
    loginHeading: string;
    loginDesc: string;
    identifierLabel: string;
    identifierPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    rememberMe: string;
    signInButton: string;
    signingIn: string;
    orDivider: string;
    googleSignInButton: string;
    googleWaitingTitle: string;
    googleWaitingDesc: string;
    signOutButton: string;
    confirmSignOutTitle: string;
    confirmSignOutDesc: string;
    deviceTitle: string;
    deviceId: string;
    deviceName: string;
    osPlatform: string;
    sessionExpires: string;
    keychainNotice: string;
  };
}

export const TRANSLATIONS: Record<Locale, Translations> = {
  vi: {
    nav: {
      dashboard: 'Tổng quan',
      orders: 'Đơn hàng của tôi',
      spectator: 'Xem trận trực tiếp',
      games: 'Thư viện Game',
      settings: 'Cài đặt',
      account: 'Tài khoản',
    },
    common: {
      connected: 'Kết nối bảo mật',
      previewMode: 'Chế độ xem trước',
      offline: 'Ngoại tuyến',
      refresh: 'Làm mới',
      loading: 'Đang tải...',
      cancel: 'Hủy',
      confirm: 'Xác nhận',
      openWebsite: 'Mở leorank.site',
      version: 'Phiên bản',
      upToDate: 'Đang ở bản mới nhất',
      upToDateShort: 'Mới nhất',
      updateAvailable: 'Có bản cập nhật mới',
      checkForUpdate: 'Kiểm tra cập nhật',
      checkingUpdate: 'Đang kiểm tra...',
      updateNow: 'Cập nhật ngay',
      downloadingUpdate: 'Đang tải cập nhật...',
      restartToUpdate: 'Khởi động lại để cập nhật',
      restarting: 'Đang khởi động lại...',
      updateLater: 'Để sau',
      updateBannerAvailableTitle: 'Đã có bản cập nhật mới',
      updateBannerAvailableDesc: 'Nâng cấp ngay trong ứng dụng để nhận tính năng mới và bản vá bảo mật.',
      updateBannerReadyTitle: 'Bản cập nhật đã sẵn sàng cài đặt',
      updateBannerReadyDesc: 'Gói cập nhật đã được xác minh chữ ký số Ed25519. Khởi động lại để áp dụng ngay.',
    },
    dashboard: {
      title: 'Bảng điều khiển LeoRank Desktop',
      subtitle: 'Quản lý đơn hàng, phát hiện tựa game cài đặt và theo dõi phiên xem trận an toàn.',
      connectionState: 'Trạng thái kết nối',
      installedGames: 'Game đã phát hiện',
      activeOrders: 'Đơn hàng đang hoạt động',
      spectatorStatus: 'Trạng thái Spectator',
      quickActions: 'Thao tác nhanh',
      scanGamesAction: 'Quét thư viện Game',
      openSpectatorAction: 'Mở Live Spectator',
      exportDiagnosticsAction: 'Xuất chẩn đoán bảo mật',
      recentOrders: 'Đơn hàng gần đây',
      noOrdersYet: 'Chưa có đơn hàng nào đang hoạt động trên phiên làm việc này.',
      signInPrompt: 'Đăng nhập tài khoản LeoRank để đồng bộ đơn hàng và kích hoạt xác thực thiết bị.',
      goToAccount: 'Đăng nhập ngay',
    },
    orders: {
      title: 'Đơn hàng của tôi',
      subtitle: 'Hiển thị đơn hàng đa tựa game đã ủy quyền cùng trạng thái khả dụng của Live Spectator.',
      searchPlaceholder: 'Tìm theo mã đơn, tên ingame...',
      allGames: 'Tất cả tựa game',
      emptyTitle: 'Chưa có đơn hàng hiển thị',
      emptyAuthenticatedDesc: 'Hiện tại bạn chưa có đơn hàng nào đang hoạt động.',
      emptyGuestDesc: 'Vui lòng đăng nhập tại mục Tài khoản để xem danh sách đơn hàng của bạn.',
      spectatorReady: 'Đủ điều kiện Spectator',
      spectatorUnavailable: 'Chưa hỗ trợ Spectator',
    },
    spectator: {
      title: 'Live Spectator',
      subtitle: 'Xác thực liên kết một lần (leorank://spectate) và quản lý phiên theo dõi trận đấu hợp lệ.',
      sessionMonitor: 'Trạng thái phiên hiện tại',
      deepLinkValidator: 'Kiểm tra & Xác thực Deep Link',
      deepLinkPlaceholder: 'leorank://spectate?session=sess_0123456789abcdef',
      validateLink: 'Xác thực liên kết',
      capabilityMatrix: 'Khả năng hỗ trợ theo tựa game',
      vanguardNoticeTitle: 'Lưu ý tương thích Riot Vanguard & Chính sách Riot API',
      vanguardNoticeBody:
        'LeoRank Desktop không bao giờ chạy lệnh shell tự do hay sử dụng token của bên thứ ba. Trên Windows có Riot Vanguard, việc mở trực tiếp binary Spectator có thể bị chặn; hệ thống luôn ưu tiên trạng thái trận trực tiếp và hướng dẫn fallback an toàn qua League Client chính thức.',
      supportedLiveStatus: 'Live Status + Khởi chạy thử nghiệm (có fallback)',
      unsupportedGame: 'Chưa hỗ trợ (Riot chưa mở Spectator API)',
    },
    games: {
      title: 'Thư viện Game',
      subtitle: 'Tự động phát hiện bản cài đặt bản địa (macOS / Windows) hoặc chỉ định đường dẫn thủ công an toàn.',
      rescan: 'Quét lại thiết bị',
      installed: 'Đã cài đặt',
      notFound: 'Chưa tìm thấy',
      autoDetected: 'Tự động phát hiện',
      manualOverride: 'Đường dẫn thủ công',
      selectFolder: 'Chọn thư mục cài game',
      resetPath: 'Đặt lại mặc định',
      running: 'Đang chạy',
      idle: 'Không chạy',
      installPath: 'Thư mục cài đặt',
      executablePath: 'Tệp thực thi đã xác minh',
    },
    settings: {
      title: 'Cài đặt & Chẩn đoán',
      subtitle: 'Quản lý ngôn ngữ, kiểm tra bản cập nhật có chữ ký và xuất báo cáo chẩn đoán đã lọc bí mật.',
      languageTitle: 'Ngôn ngữ giao diện',
      languageDesc: 'Chuyển đổi nhanh giữa Tiếng Việt và Tiếng Anh.',
      networkTitle: 'Kết nối máy chủ LeoRank',
      connectionStatusLabel: 'Kênh truyền tải bảo mật',
      connectionEncrypted: 'LeoRank Cloud — Mã hóa HTTPS (TLS)',
      connectionDesc: 'Mọi yêu cầu được mã hóa đầu cuối và tự động định tuyến qua hệ thống chính thức của LeoRank.',
      updaterTitle: 'Cập nhật ứng dụng (Signed Updater)',
      updaterDesc: 'Mọi bản cập nhật đều bắt buộc xác minh chữ ký số Ed25519 trước khi cài đặt.',
      signatureVerified: 'Bắt buộc xác minh chữ ký ở production',
      diagnosticsTitle: 'Xuất chẩn đoán hệ thống (Redacted)',
      diagnosticsDesc: 'Tự động che toàn bộ token, mật khẩu và khóa mã hóa trước khi xuất JSON.',
      exportButton: 'Tạo báo cáo chẩn đoán',
      copyJson: 'Sao chép JSON',
      copied: 'Đã sao chép',
    },
    account: {
      title: 'Tài khoản & Thiết bị',
      subtitle: 'Đăng nhập LeoRank bằng kho lưu trữ bảo mật của hệ điều hành (Keychain / Credential Manager).',
      loginHeading: 'Đăng nhập LeoRank',
      loginDesc: 'Sử dụng tài khoản khách hàng hoặc Booster đã xác thực trên leorank.site.',
      identifierLabel: 'Tên đăng nhập hoặc Email',
      identifierPlaceholder: 'Nhập username hoặc email...',
      passwordLabel: 'Mật khẩu',
      passwordPlaceholder: 'Nhập mật khẩu...',
      rememberMe: 'Duy trì phiên đăng nhập trên thiết bị này (30 ngày)',
      signInButton: 'Đăng nhập an toàn',
      signingIn: 'Đang xác thực...',
      orDivider: 'hoặc',
      googleSignInButton: 'Tiếp tục với Google',
      googleWaitingTitle: 'Đang chờ xác thực Google trên trình duyệt...',
      googleWaitingDesc: 'Chọn tài khoản Google trên trình duyệt vừa mở, LeoRank Desktop sẽ tự động đăng nhập ngay sau đó.',
      signOutButton: 'Đăng xuất',
      confirmSignOutTitle: 'Xác nhận đăng xuất?',
      confirmSignOutDesc:
        'Phiên đăng nhập và token lưu trong kho bảo mật của hệ điều hành sẽ bị xóa hoàn toàn khỏi thiết bị này.',
      deviceTitle: 'Thông tin thiết bị hiện tại',
      deviceId: 'Mã định danh thiết bị',
      deviceName: 'Tên thiết bị',
      osPlatform: 'Hệ điều hành / Kiến trúc',
      sessionExpires: 'Phiên hết hạn lúc',
      keychainNotice:
        'Token đăng nhập chỉ được lưu trữ trong macOS Keychain / Windows Credential Manager và tuyệt đối không truyền về giao diện WebView.',
    },
  },
  en: {
    nav: {
      dashboard: 'Dashboard',
      orders: 'My Orders',
      spectator: 'Live Spectator',
      games: 'Game Library',
      settings: 'Settings',
      account: 'Account',
    },
    common: {
      connected: 'Secure Link',
      previewMode: 'Browser Preview',
      offline: 'Offline',
      refresh: 'Refresh',
      loading: 'Loading...',
      cancel: 'Cancel',
      confirm: 'Confirm',
      openWebsite: 'Open leorank.site',
      version: 'Version',
      upToDate: 'Up to date',
      upToDateShort: 'Latest',
      updateAvailable: 'Update available',
      checkForUpdate: 'Check for updates',
      checkingUpdate: 'Checking...',
      updateNow: 'Update now',
      downloadingUpdate: 'Downloading update...',
      restartToUpdate: 'Restart to Update',
      restarting: 'Restarting...',
      updateLater: 'Later',
      updateBannerAvailableTitle: 'New update available',
      updateBannerAvailableDesc: 'Update directly in-app for the latest features and security improvements.',
      updateBannerReadyTitle: 'Update ready to install',
      updateBannerReadyDesc: 'Ed25519 signature verified. Restart LeoRank Desktop to apply the update.',
    },
    dashboard: {
      title: 'LeoRank Desktop Control Center',
      subtitle: 'Track authorized orders, verify native game installations, and manage spectator sessions securely.',
      connectionState: 'Connection State',
      installedGames: 'Detected Games',
      activeOrders: 'Active Orders',
      spectatorStatus: 'Spectator State',
      quickActions: 'Quick Actions',
      scanGamesAction: 'Scan Game Library',
      openSpectatorAction: 'Open Live Spectator',
      exportDiagnosticsAction: 'Export Redacted Diagnostics',
      recentOrders: 'Recent Orders',
      noOrdersYet: 'No active orders synced for this session yet.',
      signInPrompt: 'Sign in with your LeoRank account to sync orders and register this desktop device.',
      goToAccount: 'Sign In',
    },
    orders: {
      title: 'My Orders',
      subtitle: 'Multi-game authorized orders with real-time spectator eligibility indicators.',
      searchPlaceholder: 'Search by order code or in-game name...',
      allGames: 'All Games',
      emptyTitle: 'No orders to display',
      emptyAuthenticatedDesc: 'You do not have any active orders on your account yet.',
      emptyGuestDesc: 'Please sign in on the Account page to view your authorized orders.',
      spectatorReady: 'Spectator Eligible',
      spectatorUnavailable: 'Spectator Unsupported',
    },
    spectator: {
      title: 'Live Spectator',
      subtitle: 'Validate one-time deep links (leorank://spectate) and monitor authorized match viewing sessions.',
      sessionMonitor: 'Current Session State',
      deepLinkValidator: 'Deep Link Validator',
      deepLinkPlaceholder: 'leorank://spectate?session=sess_0123456789abcdef',
      validateLink: 'Validate Link',
      capabilityMatrix: 'Per-Game Spectator Capabilities',
      vanguardNoticeTitle: 'Riot Vanguard & Riot API Policy Notice',
      vanguardNoticeBody:
        'LeoRank Desktop never executes arbitrary shell commands or third-party tokens. On Windows systems running Riot Vanguard, direct binary launches may be blocked; live match status and official League Client manual fallback remain available.',
      supportedLiveStatus: 'Live Status + Experimental Launch (with Fallback)',
      unsupportedGame: 'Unsupported (No public Riot Spectator API)',
    },
    games: {
      title: 'Game Library',
      subtitle: 'Native installation discovery (macOS / Windows) with safe manual directory selection.',
      rescan: 'Rescan Device',
      installed: 'Installed',
      notFound: 'Not Found',
      autoDetected: 'Auto-detected',
      manualOverride: 'Manual path',
      selectFolder: 'Choose install folder',
      resetPath: 'Reset default',
      running: 'Running',
      idle: 'Idle',
      installPath: 'Install Directory',
      executablePath: 'Verified Executable',
    },
    settings: {
      title: 'Settings & Diagnostics',
      subtitle: 'Manage display language, signed updater status, and redacted diagnostic reports.',
      languageTitle: 'Interface Language',
      languageDesc: 'Switch immediately between Vietnamese and English.',
      networkTitle: 'LeoRank Server Connection',
      connectionStatusLabel: 'Encrypted Transport',
      connectionEncrypted: 'LeoRank Cloud — HTTPS (TLS Verified)',
      connectionDesc: 'All requests are encrypted end-to-end and routed exclusively through official LeoRank servers.',
      updaterTitle: 'Application Updates (Signed)',
      updaterDesc: 'All update packages require verified Ed25519 signatures before installation.',
      signatureVerified: 'Signature verification enforced in production',
      diagnosticsTitle: 'Redacted Diagnostic Export',
      diagnosticsDesc: 'Automatically strips bearer tokens, passwords, and encryption keys before exporting JSON.',
      exportButton: 'Generate Diagnostic Report',
      copyJson: 'Copy JSON',
      copied: 'Copied',
    },
    account: {
      title: 'Account & Device',
      subtitle: 'Authenticate via OS-native secure credential storage (Keychain / Credential Manager).',
      loginHeading: 'Sign in to LeoRank',
      loginDesc: 'Use your verified Customer or Booster account from leorank.site.',
      identifierLabel: 'Username or Email',
      identifierPlaceholder: 'Enter username or email...',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter password...',
      rememberMe: 'Keep signed in on this device (30 days)',
      signInButton: 'Secure Sign In',
      signingIn: 'Authenticating...',
      orDivider: 'or',
      googleSignInButton: 'Continue with Google',
      googleWaitingTitle: 'Waiting for Google sign-in in your browser...',
      googleWaitingDesc: 'Choose your Google account in the browser window; LeoRank Desktop will sign in automatically.',
      signOutButton: 'Sign Out',
      confirmSignOutTitle: 'Confirm Sign Out?',
      confirmSignOutDesc:
        'Your active session and token stored in OS secure storage will be permanently removed from this device.',
      deviceTitle: 'Current Device',
      deviceId: 'Device UUID',
      deviceName: 'Device Name',
      osPlatform: 'OS / Architecture',
      sessionExpires: 'Session Expires',
      keychainNotice:
        'Access tokens are stored exclusively inside macOS Keychain / Windows Credential Manager and are never exposed to the WebView.',
    },
  },
};
