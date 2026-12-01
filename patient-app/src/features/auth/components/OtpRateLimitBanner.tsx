import { StyleSheet, Text, View } from 'react-native';

type Props = {
  isLocked: boolean;
  isBlocked: boolean;
  secondsRemaining: number;
  message: string | null;
};

function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function OtpRateLimitBanner({ isLocked, isBlocked, secondsRemaining, message }: Props) {
  if (!isLocked || secondsRemaining <= 0) return null;

  return (
    <View
      accessibilityRole="alert"
      style={[styles.container, isBlocked ? styles.blockedContainer : styles.cooldownContainer]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.title, isBlocked ? styles.blockedTitle : styles.cooldownTitle]}>
          {isBlocked ? 'Security Lockdown Active' : 'Verification Cooldown'}
        </Text>
        <View style={[styles.badge, isBlocked ? styles.blockedBadge : styles.cooldownBadge]}>
          <Text style={[styles.badgeText, isBlocked ? styles.blockedBadgeText : styles.cooldownBadgeText]}>
            {formatTimer(secondsRemaining)}
          </Text>
        </View>
      </View>
      <Text style={[styles.message, isBlocked ? styles.blockedMessage : styles.cooldownMessage]}>
        {message ||
          (isBlocked
            ? 'Too many verification attempts. Please wait until the timer expires.'
            : 'Please wait for the cooldown timer to finish before requesting another code.')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
    width: '100%',
  },
  cooldownContainer: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FCD34D',
  },
  blockedContainer: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    flex: 1,
  },
  cooldownTitle: {
    color: '#92400E',
  },
  blockedTitle: {
    color: '#991B1B',
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  cooldownBadge: {
    backgroundColor: '#FEF3C7',
  },
  blockedBadge: {
    backgroundColor: '#FEE2E2',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  cooldownBadgeText: {
    color: '#B45309',
  },
  blockedBadgeText: {
    color: '#B91C1C',
  },
  message: {
    fontSize: 12,
    lineHeight: 17,
  },
  cooldownMessage: {
    color: '#78350F',
  },
  blockedMessage: {
    color: '#7F1D1D',
  },
});
