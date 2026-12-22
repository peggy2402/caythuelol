import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  AlertTriangle,
  ArrowRightLeft,
  KeyRound,
  PlusCircle,
  Star,
  TrendingUp,
  X,
  XCircle,
} from 'lucide-react-native';

import { platformCapabilities } from '@/core/platform';
import { Colors, Radius, Spacing } from '@/design-system';
import type { GameMeta } from '@/shared/constants/games';

interface BaseModalShellProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  loading?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalShell({
  visible,
  title,
  subtitle,
  icon,
  loading,
  onClose,
  children,
}: BaseModalShellProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!loading) onClose();
      }}
    >
      <KeyboardAvoidingView style={styles.backdrop} behavior={platformCapabilities.keyboardBehavior}>
        <Pressable
          style={styles.backdropOverlay}
          onPress={() => {
            if (!loading) onClose();
          }}
        />
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconBox}>{icon}</View>
              <View style={styles.headerTextWrap}>
                <Text style={styles.title}>{title}</Text>
                {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
              </View>
            </View>
            <Pressable
              disabled={loading}
              onPress={onClose}
              hitSlop={10}
              style={styles.closeBtn}
            >
              <X size={18} color={Colors.textSecondary} />
            </Pressable>
          </View>
          <ScrollView
            style={styles.bodyScroll}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* ==================== 1. ADD MATCH MODAL ==================== */
export interface AddMatchModalProps {
  visible: boolean;
  game: GameMeta;
  loading: boolean;
  onClose: () => void;
  onSubmit: (data: {
    champion: string;
    result: 'WIN' | 'LOSS';
    lp_change: number;
    mode: string;
    reason: string;
  }) => Promise<void>;
}

export function AddMatchModal({
  visible,
  game,
  loading,
  onClose,
  onSubmit,
}: AddMatchModalProps) {
  const [champion, setChampion] = useState('');
  const [result, setResult] = useState<'WIN' | 'LOSS'>('WIN');
  const [lpText, setLpText] = useState('22');
  const [mode, setMode] = useState('Xếp hạng');
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const handleSave = async () => {
    const trimmedChamp = champion.trim();
    if (!trimmedChamp) {
      setErr(`Vui lòng nhập tên ${game.characterTerm.toLowerCase()} đã chơi.`);
      return;
    }
    const rawNum = parseInt(lpText.replace(/[^0-9-]/g, ''), 10);
    const parsedLp = Number.isFinite(rawNum) ? rawNum : 0;
    const normalizedLp =
      result === 'WIN' ? Math.abs(parsedLp) : -Math.abs(parsedLp);

    setErr(null);
    await onSubmit({
      champion: trimmedChamp,
      result,
      lp_change: normalizedLp,
      mode: mode.trim() || 'Xếp hạng',
      reason: reason.trim(),
    });
    setChampion('');
    setReason('');
  };

  return (
    <ModalShell
      visible={visible}
      title="Ghi nhận trận đấu mới"
      subtitle={`${game.displayName} · Đơn vị ${game.pointUnit}`}
      icon={<PlusCircle size={18} color={Colors.cyan} />}
      loading={loading}
      onClose={onClose}
    >
      <Text style={styles.label}>Kết quả trận đấu</Text>
      <View style={styles.segmentRow}>
        <Pressable
          onPress={() => {
            setResult('WIN');
            if (lpText.startsWith('-')) setLpText(lpText.slice(1));
          }}
          style={[
            styles.segmentBtn,
            result === 'WIN' ? styles.segmentWin : null,
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              result === 'WIN' ? styles.segmentTextWin : null,
            ]}
          >
            THẮNG (WIN)
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setResult('LOSS')}
          style={[
            styles.segmentBtn,
            result === 'LOSS' ? styles.segmentLoss : null,
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              result === 'LOSS' ? styles.segmentTextLoss : null,
            ]}
          >
            THUA (LOSS)
          </Text>
        </Pressable>
      </View>

      <Text style={styles.label}>{game.characterTerm} sử dụng *</Text>
      <TextInput
        value={champion}
        onChangeText={setChampion}
        placeholder={
          game.code === 'VALORANT'
            ? 'VD: Jett, Reyna, Clove...'
            : game.code === 'TFT'
              ? 'VD: Fast 8 Ahri, Reroll Kog...'
              : 'VD: Lee Sin, Ahri, Yasuo...'
        }
        placeholderTextColor={Colors.textMuted}
        style={styles.input}
      />

      <View style={styles.twoCol}>
        <View style={styles.col}>
          <Text style={styles.label}>Biến động {game.pointUnit}</Text>
          <TextInput
            value={lpText}
            onChangeText={setLpText}
            keyboardType="number-pad"
            placeholder="22"
            placeholderTextColor={Colors.textMuted}
            style={styles.input}
          />
        </View>
        <View style={styles.col}>
          <Text style={styles.label}>Chế độ chơi</Text>
          <TextInput
            value={mode}
            onChangeText={setMode}
            placeholder="Xếp hạng"
            placeholderTextColor={Colors.textMuted}
            style={styles.input}
          />
        </View>
      </View>

      <Text style={styles.label}>Ghi chú / KDA (tùy chọn)</Text>
      <TextInput
        value={reason}
        onChangeText={setReason}
        placeholder="VD: KDA 14/2/8 · MVP trận đấu"
        placeholderTextColor={Colors.textMuted}
        style={styles.input}
      />

      {err ? <Text style={styles.errorText}>{err}</Text> : null}

      <Pressable
        disabled={loading}
        onPress={() => void handleSave()}
        style={({ pressed }) => [styles.primaryBtn, pressed ? styles.pressed : null]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={Colors.white} />
        ) : (
          <Text style={styles.primaryBtnText}>Lưu trận đấu</Text>
        )}
      </Pressable>
    </ModalShell>
  );
}

/* ==================== 2. UPDATE PROGRESS MODAL ==================== */
export interface UpdateProgressModalProps {
  visible: boolean;
  game: GameMeta;
  initialRank: string;
  initialLp: number;
  initialNote: string;
  loading: boolean;
  onClose: () => void;
  onSubmit: (data: {
    current_rank: string;
    current_lp: number;
    note?: string;
  }) => Promise<void>;
}

export function UpdateProgressModal({
  visible,
  game,
  initialRank,
  initialLp,
  initialNote,
  loading,
  onClose,
  onSubmit,
}: UpdateProgressModalProps) {
  const [rank, setRank] = useState(initialRank);
  const [lpText, setLpText] = useState(String(initialLp || 0));
  const [note, setNote] = useState(initialNote);

  const handleSave = async () => {
    const parsedLp = parseInt(lpText.replace(/\D/g, ''), 10) || 0;
    await onSubmit({
      current_rank: rank.trim() || initialRank,
      current_lp: parsedLp,
      note: note.trim() || undefined,
    });
  };

  return (
    <ModalShell
      visible={visible}
      title="Cập nhật tiến độ hiện tại"
      subtitle={`Cập nhật Rank & ${game.pointUnit} theo thời gian thực`}
      icon={<TrendingUp size={18} color={Colors.emerald} />}
      loading={loading}
      onClose={onClose}
    >
      <Text style={styles.label}>Rank hiện tại</Text>
      <TextInput
        value={rank}
        onChangeText={setRank}
        placeholder={
          game.code === 'VALORANT' ? 'VD: Diamond 2' : 'VD: Kim Cương II'
        }
        placeholderTextColor={Colors.textMuted}
        style={styles.input}
      />

      <Text style={styles.label}>Điểm {game.pointUnit} hiện tại</Text>
      <TextInput
        value={lpText}
        onChangeText={setLpText}
        keyboardType="number-pad"
        placeholder="0"
        placeholderTextColor={Colors.textMuted}
        style={styles.input}
      />

      <Text style={styles.label}>Ghi chú tiến độ</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="VD: Đang chuỗi thắng 4 trận, tối nay hoàn thành..."
        placeholderTextColor={Colors.textMuted}
        multiline
        numberOfLines={3}
        style={[styles.input, styles.textArea]}
      />

      <Pressable
        disabled={loading}
        onPress={() => void handleSave()}
        style={({ pressed }) => [
          styles.primaryBtn,
          { backgroundColor: Colors.emerald },
          pressed ? styles.pressed : null,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={Colors.white} />
        ) : (
          <Text style={styles.primaryBtnText}>Lưu tiến độ</Text>
        )}
      </Pressable>
    </ModalShell>
  );
}

/* ==================== 3. UPDATE ACCOUNT MODAL ==================== */
export interface UpdateAccountModalProps {
  visible: boolean;
  initialUsername: string;
  initialPassword: string;
  initialServer: string;
  initialIngame: string;
  loading: boolean;
  onClose: () => void;
  onSubmit: (data: {
    username: string;
    password: string;
    server?: string;
    ingame_name?: string;
  }) => Promise<void>;
}

export function UpdateAccountModal({
  visible,
  initialUsername,
  initialPassword,
  initialServer,
  initialIngame,
  loading,
  onClose,
  onSubmit,
}: UpdateAccountModalProps) {
  const [username, setUsername] = useState(initialUsername);
  const [password, setPassword] = useState(initialPassword);
  const [server, setServer] = useState(initialServer);
  const [ingameName, setIngameName] = useState(initialIngame);
  const [err, setErr] = useState<string | null>(null);

  const handleSave = async () => {
    if (!username.trim() || !password.trim()) {
      setErr('Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu game.');
      return;
    }
    setErr(null);
    await onSubmit({
      username: username.trim(),
      password: password.trim(),
      server: server.trim() || undefined,
      ingame_name: ingameName.trim() || undefined,
    });
  };

  return (
    <ModalShell
      visible={visible}
      title="Cập nhật tài khoản Game"
      subtitle="Thông tin được mã hóa bảo mật và chỉ hiện với Booster nhận đơn"
      icon={<KeyRound size={18} color={Colors.cyan} />}
      loading={loading}
      onClose={onClose}
    >
      <Text style={styles.label}>Tên đăng nhập game *</Text>
      <TextInput
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        placeholder="Riot ID / Garena / Tài khoản"
        placeholderTextColor={Colors.textMuted}
        style={styles.input}
      />

      <Text style={styles.label}>Mật khẩu game *</Text>
      <TextInput
        value={password}
        onChangeText={setPassword}
        autoCapitalize="none"
        placeholder="Nhập mật khẩu đăng nhập"
        placeholderTextColor={Colors.textMuted}
        style={styles.input}
      />

      <View style={styles.twoCol}>
        <View style={styles.col}>
          <Text style={styles.label}>Tên Ingame</Text>
          <TextInput
            value={ingameName}
            onChangeText={setIngameName}
            placeholder="Tên#TAG"
            placeholderTextColor={Colors.textMuted}
            style={styles.input}
          />
        </View>
        <View style={styles.col}>
          <Text style={styles.label}>Máy chủ</Text>
          <TextInput
            value={server}
            onChangeText={setServer}
            placeholder="VN / KR / AP"
            placeholderTextColor={Colors.textMuted}
            style={styles.input}
          />
        </View>
      </View>

      {err ? <Text style={styles.errorText}>{err}</Text> : null}

      <Pressable
        disabled={loading}
        onPress={() => void handleSave()}
        style={({ pressed }) => [styles.primaryBtn, pressed ? styles.pressed : null]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={Colors.white} />
        ) : (
          <Text style={styles.primaryBtnText}>Lưu thông tin tài khoản</Text>
        )}
      </Pressable>
    </ModalShell>
  );
}

/* ==================== 4. DISPUTE MODAL ==================== */
const DISPUTE_CATEGORIES = [
  'Tiến độ chậm / Booster không phản hồi',
  'Sai thông tin tài khoản / mật khẩu',
  'Vi phạm cam kết (chọn sai tướng/đặc vụ)',
  'Yêu cầu đối soát / lý do khác',
];

export interface DisputeModalProps {
  visible: boolean;
  loading: boolean;
  onClose: () => void;
  onSubmit: (reason: string, category: string) => Promise<void>;
}

export function DisputeModal({
  visible,
  loading,
  onClose,
  onSubmit,
}: DisputeModalProps) {
  const [category, setCategory] = useState(DISPUTE_CATEGORIES[0]);
  const [reason, setReason] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const handleSave = async () => {
    if (reason.trim().length < 10) {
      setErr('Vui lòng mô tả chi tiết vấn đề (tối thiểu 10 ký tự).');
      return;
    }
    setErr(null);
    await onSubmit(reason.trim(), category);
    setReason('');
  };

  return (
    <ModalShell
      visible={visible}
      title="Mở khiếu nại đơn hàng"
      subtitle="Tiền đơn hàng sẽ được tạm khóa an toàn để Quản trị viên phân xử"
      icon={<AlertTriangle size={18} color={Colors.rose} />}
      loading={loading}
      onClose={onClose}
    >
      <Text style={styles.label}>Chọn nhóm vấn đề</Text>
      <View style={styles.chipWrap}>
        {DISPUTE_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setCategory(cat)}
              style={[styles.catChip, active ? styles.catChipActive : null]}
            >
              <Text
                style={[styles.catChipText, active ? styles.catChipTextActive : null]}
              >
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Mô tả chi tiết *</Text>
      <TextInput
        value={reason}
        onChangeText={setReason}
        placeholder="Trình bày rõ sự cố, thời điểm phát sinh và mong muốn xử lý..."
        placeholderTextColor={Colors.textMuted}
        multiline
        numberOfLines={4}
        style={[styles.input, styles.textArea]}
      />

      {err ? <Text style={styles.errorText}>{err}</Text> : null}

      <Pressable
        disabled={loading}
        onPress={() => void handleSave()}
        style={({ pressed }) => [
          styles.primaryBtn,
          { backgroundColor: Colors.rose },
          pressed ? styles.pressed : null,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={Colors.white} />
        ) : (
          <Text style={styles.primaryBtnText}>Gửi khiếu nại</Text>
        )}
      </Pressable>
    </ModalShell>
  );
}

/* ==================== 5. HANDOVER MODAL ==================== */
export interface HandoverModalProps {
  visible: boolean;
  loading: boolean;
  onClose: () => void;
  onSubmit: (reason: string, currentProgress?: string) => Promise<void>;
}

export function HandoverModal({
  visible,
  loading,
  onClose,
  onSubmit,
}: HandoverModalProps) {
  const [reason, setReason] = useState('');
  const [progressNote, setProgressNote] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const handleSave = async () => {
    if (reason.trim().length < 5) {
      setErr('Vui lòng nhập lý do chuyển giao đơn hàng.');
      return;
    }
    setErr(null);
    await onSubmit(reason.trim(), progressNote.trim() || undefined);
    setReason('');
    setProgressNote('');
  };

  return (
    <ModalShell
      visible={visible}
      title="Chuyển giao đơn hàng"
      subtitle="Đưa đơn hàng trở lại sàn việc làm cho Booster khác tiếp nhận"
      icon={<ArrowRightLeft size={18} color={Colors.amber} />}
      loading={loading}
      onClose={onClose}
    >
      <Text style={styles.label}>Lý do chuyển giao *</Text>
      <TextInput
        value={reason}
        onChangeText={setReason}
        placeholder="VD: Bận việc đột xuất không kịp hoàn thành đúng hạn..."
        placeholderTextColor={Colors.textMuted}
        multiline
        numberOfLines={3}
        style={[styles.input, styles.textArea]}
      />

      <Text style={styles.label}>Tiến độ hiện tại đã cày được</Text>
      <TextInput
        value={progressNote}
        onChangeText={setProgressNote}
        placeholder="VD: Đã lên Bạch Kim II 45 LP"
        placeholderTextColor={Colors.textMuted}
        style={styles.input}
      />

      {err ? <Text style={styles.errorText}>{err}</Text> : null}

      <Pressable
        disabled={loading}
        onPress={() => void handleSave()}
        style={({ pressed }) => [
          styles.primaryBtn,
          { backgroundColor: Colors.amber },
          pressed ? styles.pressed : null,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={Colors.white} />
        ) : (
          <Text style={styles.primaryBtnText}>Xác nhận chuyển giao</Text>
        )}
      </Pressable>
    </ModalShell>
  );
}

/* ==================== 6. RATE ORDER MODAL ==================== */
export interface RateOrderModalProps {
  visible: boolean;
  boosterName: string;
  loading: boolean;
  onClose: () => void;
  onSubmit: (stars: number, comment: string) => Promise<void>;
}

export function RateOrderModal({
  visible,
  boosterName,
  loading,
  onClose,
  onSubmit,
}: RateOrderModalProps) {
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');

  const handleSave = async () => {
    await onSubmit(stars, comment.trim());
    setComment('');
  };

  return (
    <ModalShell
      visible={visible}
      title="Đánh giá Booster"
      subtitle={`Trải nghiệm của bạn với @${boosterName}`}
      icon={<Star size={18} color={Colors.amber} />}
      loading={loading}
      onClose={onClose}
    >
      <View style={styles.starsRow}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable
            key={n}
            onPress={() => setStars(n)}
            hitSlop={8}
            style={styles.starBtn}
          >
            <Star
              size={32}
              color={n <= stars ? Colors.amber : Colors.borderStrong}
              fill={n <= stars ? Colors.amber : 'transparent'}
            />
          </Pressable>
        ))}
      </View>
      <Text style={styles.starHint}>{stars} / 5 sao</Text>

      <Text style={styles.label}>Nhận xét (tùy chọn)</Text>
      <TextInput
        value={comment}
        onChangeText={setComment}
        placeholder="Cày nhanh, giao tiếp lịch sự, giữ tỷ lệ thắng cao..."
        placeholderTextColor={Colors.textMuted}
        multiline
        numberOfLines={3}
        style={[styles.input, styles.textArea]}
      />

      <Pressable
        disabled={loading}
        onPress={() => void handleSave()}
        style={({ pressed }) => [
          styles.primaryBtn,
          { backgroundColor: Colors.amber },
          pressed ? styles.pressed : null,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={Colors.white} />
        ) : (
          <Text style={styles.primaryBtnText}>Gửi đánh giá</Text>
        )}
      </Pressable>
    </ModalShell>
  );
}

/* ==================== 7. REJECT DIRECT ORDER MODAL ==================== */
export interface RejectDirectModalProps {
  visible: boolean;
  loading: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => Promise<void>;
}

export function RejectDirectModal({
  visible,
  loading,
  onClose,
  onSubmit,
}: RejectDirectModalProps) {
  const [reason, setReason] = useState('');

  const handleSave = async () => {
    await onSubmit(reason.trim() || 'Booster hiện đang kín lịch');
    setReason('');
  };

  return (
    <ModalShell
      visible={visible}
      title="Từ chối đơn chỉ định"
      subtitle="Đơn hàng sẽ được trả về chợ chung hoặc hoàn tiền cho khách"
      icon={<XCircle size={18} color={Colors.rose} />}
      loading={loading}
      onClose={onClose}
    >
      <Text style={styles.label}>Lý do từ chối</Text>
      <TextInput
        value={reason}
        onChangeText={setReason}
        placeholder="VD: Hiện đang kín lịch cày..."
        placeholderTextColor={Colors.textMuted}
        multiline
        numberOfLines={3}
        style={[styles.input, styles.textArea]}
      />
      <Pressable
        disabled={loading}
        onPress={() => void handleSave()}
        style={({ pressed }) => [
          styles.primaryBtn,
          { backgroundColor: Colors.rose },
          pressed ? styles.pressed : null,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={Colors.white} />
        ) : (
          <Text style={styles.primaryBtnText}>Xác nhận từ chối</Text>
        )}
      </Pressable>
    </ModalShell>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.lg,
  },
  backdropOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '85%',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginRight: Spacing.sm,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bodyScroll: {
    maxHeight: 460,
  },
  bodyContent: {
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginTop: 4,
  },
  input: {
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: Colors.textPrimary,
    fontSize: 15,
  },
  textArea: {
    minHeight: 84,
    textAlignVertical: 'top',
  },
  twoCol: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  col: {
    flex: 1,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  segmentBtn: {
    flex: 1,
    height: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentWin: {
    backgroundColor: Colors.emeraldBg,
    borderColor: Colors.emeraldBorder,
  },
  segmentLoss: {
    backgroundColor: Colors.roseBg,
    borderColor: Colors.roseBorder,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  segmentTextWin: {
    color: Colors.emerald,
  },
  segmentTextLoss: {
    color: Colors.rose,
  },
  chipWrap: {
    gap: 6,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radius.md,
    backgroundColor: Colors.bg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  catChipActive: {
    backgroundColor: Colors.roseBg,
    borderColor: Colors.roseBorder,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  catChipTextActive: {
    color: Colors.rose,
    fontWeight: '700',
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: Spacing.sm,
  },
  starBtn: {
    padding: 4,
  },
  starHint: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.amber,
    textAlign: 'center',
    marginBottom: 4,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.rose,
    marginTop: 4,
  },
  primaryBtn: {
    height: 46,
    borderRadius: Radius.md,
    backgroundColor: Colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
});
