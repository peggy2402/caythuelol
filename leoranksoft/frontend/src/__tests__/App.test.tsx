import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import App from '@/App';
import { useDesktopStore } from '@/stores/useDesktopStore';

describe('LeoRank Desktop Application Shell', () => {
  beforeEach(() => {
    useDesktopStore.setState({
      locale: 'vi',
      activeRoute: 'dashboard',
      orders: [],
      diagnosticReport: null,
      lastError: null,
      toasts: [],
    });
  });

  it('boots into Vietnamese Dashboard and navigates across all 6 pages', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Bảng điều khiển LeoRank Desktop')).toBeInTheDocument();
    });

    const nav = within(screen.getByRole('navigation', { name: 'Primary Navigation' }));

    await user.click(nav.getByRole('button', { name: 'Đơn hàng của tôi' }));
    expect(screen.getByText('Chưa có đơn hàng hiển thị')).toBeInTheDocument();

    await user.click(nav.getByRole('button', { name: 'Xem trận trực tiếp' }));
    expect(screen.getByText('Kiểm tra & Xác thực Deep Link')).toBeInTheDocument();

    await user.click(nav.getByRole('button', { name: 'Thư viện Game' }));
    expect(screen.getByText('League of Legends')).toBeInTheDocument();
    expect(screen.getByText('VALORANT')).toBeInTheDocument();

    await user.click(nav.getByRole('button', { name: 'Cài đặt' }));
    expect(screen.getByText('Xuất chẩn đoán hệ thống (Redacted)')).toBeInTheDocument();

    await user.click(nav.getByRole('button', { name: 'Tài khoản' }));
    expect(screen.getByText('Đăng nhập LeoRank')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tiếp tục với Google' })).toBeInTheDocument();
  });

  it('switches interface language cleanly between Vietnamese and English', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Bảng điều khiển LeoRank Desktop')).toBeInTheDocument();
    });

    await user.click(screen.getByTitle('Switch language'));
    expect(screen.getByText('LeoRank Desktop Control Center')).toBeInTheDocument();
  });

  it('validates leorank://spectate deep links and rejects malformed ones', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Bảng điều khiển LeoRank Desktop')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Xem trận trực tiếp' }));

    const input = screen.getByPlaceholderText('leorank://spectate?session=sess_0123456789abcdef');
    await user.type(input, 'leorank://exec?cmd=evil');
    await user.click(screen.getByRole('button', { name: 'Xác thực liên kết' }));

    await waitFor(() => {
      expect(screen.getByText(/không đúng định dạng/i)).toBeInTheDocument();
    });

    await user.clear(input);
    await user.type(input, 'leorank://spectate?session=sess_0123456789abcdef');
    await user.click(screen.getByRole('button', { name: 'Xác thực liên kết' }));

    await waitFor(() => {
      expect(screen.getByText(/OK: SPECTATE/)).toBeInTheDocument();
    });
  });

  it('generates a redacted diagnostic JSON report in Settings', async () => {
    const user = userEvent.setup();
    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Bảng điều khiển LeoRank Desktop')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Cài đặt' }));
    await user.click(screen.getByRole('button', { name: 'Tạo báo cáo chẩn đoán' }));

    await waitFor(() => {
      expect(screen.getByText(/"connectionMode"/)).toBeInTheDocument();
      expect(screen.queryByText(/apil-lr/i)).not.toBeInTheDocument();
    });
  });
});
