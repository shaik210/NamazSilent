import React, {useMemo} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {Icon} from '../components/Icon';
import {ReflectionCard} from '../components/ReflectionCard';
import {StatusHero} from '../components/StatusHero';
import {ReflectionItem} from '../content/reflections';
import surahIndexJson from '../content/surahIndex.json';
import {formatClock, formatDateHeader} from '../prayer/format';
import {
  formatHijriShort,
  getRamadanStatus,
  gregorianToHijri,
} from '../prayer/hijri';
import {AppSettings, NativeStatus, SilentWindow} from '../prayer/types';
import {Colors, Radius, Spacing} from '../theme';

interface HomeScreenProps {
  nowMs: number;
  settings: AppSettings;
  status: NativeStatus;
  todayWindows: SilentWindow[];
  nextWindow: SilentWindow | null;
  dailyQuran: ReflectionItem;
  dailyHadith: ReflectionItem;
  onNextQuran: () => void;
  onNextHadith: () => void;
  onToggleBookmark: (id: string) => void;
  onRestoreNow: () => void;
  onResume: () => void;
  onEnableAuto: () => void;
  onOpenSettings: (section?: 'permissions' | 'prayers' | 'ramadan') => void;
  onOpenReflect: (mode?: 'quran' | 'daily' | 'hadith' | 'saved') => void;
  onOpenRamadan: () => void;
}

export function HomeScreen({
  nowMs,
  settings,
  status,
  todayWindows,
  nextWindow,
  dailyQuran,
  dailyHadith,
  onNextQuran,
  onNextHadith,
  onToggleBookmark,
  onRestoreNow,
  onResume,
  onEnableAuto,
  onOpenSettings,
  onOpenReflect,
  onOpenRamadan,
}: HomeScreenProps) {
  const todayDate = useMemo(() => new Date(nowMs), [nowMs]);
  const hijriLabel = useMemo(
    () =>
      formatHijriShort(gregorianToHijri(todayDate, settings.hijriOffsetDays)),
    [settings.hijriOffsetDays, todayDate],
  );
  const ramadanStatus = useMemo(
    () =>
      getRamadanStatus(
        todayDate,
        settings.hijriOffsetDays,
        settings.ramadanModeOverride,
      ),
    [settings.hijriOffsetDays, settings.ramadanModeOverride, todayDate],
  );

  const fajr = todayWindows.find(w => w.prayer === 'fajr');
  const maghrib = todayWindows.find(w => w.prayer === 'maghrib');
  const lastSurah = surahIndexJson[settings.lastReadSurah - 1] ?? surahIndexJson[0];

  const missingCriticalPermission =
    status.nativeAvailable &&
    (!status.permissions.dndAccess || !status.permissions.exactAlarm);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.brand}>NamazSilent</Text>
          <Text style={styles.date}>
            {formatDateHeader(nowMs)} · {hijriLabel}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            missingCriticalPermission
              ? 'Setup needed, open Settings'
              : 'Open Settings'
          }
          onPress={() =>
            onOpenSettings(missingCriticalPermission ? 'permissions' : undefined)
          }
          style={({pressed}) => [
            styles.iconActionBtn,
            missingCriticalPermission && styles.iconActionBtnWarn,
            pressed && styles.pressed,
          ]}>
          <Icon
            name={missingCriticalPermission ? 'shield' : 'settings'}
            size={20}
            color={missingCriticalPermission ? '#7A540E' : Colors.text}
          />
          {missingCriticalPermission ? <View style={styles.alertDot} /> : null}
        </Pressable>
      </View>

      {ramadanStatus.showCountdownBanner ? (
        <Pressable
          onPress={onOpenRamadan}
          style={({pressed}) => [
            styles.ramadanBanner,
            pressed && styles.pressed,
          ]}>
          <View style={styles.ramadanIconBox}>
            <Icon name="moon" size={18} color={Colors.silentAccent} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.ramadanBannerLabel}>
              RAMADAN {ramadanStatus.hijriYear} AH
            </Text>
            <Text style={styles.ramadanBannerTitle}>
              {ramadanStatus.daysUntilRamadan === 1
                ? 'Ramadan begins tomorrow'
                : `Ramadan begins in ${ramadanStatus.daysUntilRamadan} days`}
            </Text>
            <Text style={styles.ramadanBannerSub}>
              Expected{' '}
              {formatDateHeader(ramadanStatus.nextRamadanDate.getTime())} · Tap
              to prepare
            </Text>
          </View>
          <Icon name="chevron_right" size={18} color={Colors.silentAccent} />
        </Pressable>
      ) : null}

      {/* Hero contains live countdown + all 5 prayer start/end timings */}
      <StatusHero
        nowMs={nowMs}
        use24Hour={settings.use24Hour}
        autoEnabled={settings.autoEnabled}
        madhab={settings.madhab}
        activeSession={status.activeSession}
        pausedUntilMs={status.pausedUntilMs}
        todayWindows={todayWindows}
        nextWindow={nextWindow}
        audioMode={settings.audioMode}
        onRestoreNow={onRestoreNow}
        onResume={onResume}
        onEnableAuto={onEnableAuto}
        onOpenPrayerSettings={() => onOpenSettings('prayers')}
      />

      {ramadanStatus.isRamadan && fajr && maghrib ? (
        <Pressable
          onPress={onOpenRamadan}
          style={({pressed}) => [
            styles.sehriIftarCard,
            pressed && styles.pressed,
          ]}>
          <View style={styles.sehriCol}>
            <Text style={styles.sehriLabel}>
              SEHRI ENDS · DAY {ramadanStatus.ramadanDay}
            </Text>
            <Text style={styles.sehriTime}>
              {formatClock(fajr.prayerStartMs, settings.use24Hour)}
            </Text>
          </View>
          <View style={styles.sehriDivider} />
          <View style={styles.sehriCol}>
            <Text style={styles.sehriLabel}>IFTAR (MAGHRIB)</Text>
            <Text style={styles.sehriTime}>
              {formatClock(maghrib.prayerStartMs, settings.use24Hour)}
            </Text>
          </View>
        </Pressable>
      ) : null}

      <Pressable
        onPress={() => onOpenReflect('quran')}
        style={({pressed}) => [styles.quranShortcut, pressed && styles.pressed]}>
        <View style={styles.quranShortcutIcon}>
          <Icon name="book_filled" size={20} color="#8C6214" />
        </View>
        <View style={styles.flex}>
          <Text style={styles.quranShortcutLabel}>OFFLINE QURAN · 114 SURAHS</Text>
          <Text style={styles.quranShortcutTitle}>
            Continue: {lastSurah.en} ({lastSurah.n})
          </Text>
          <Text style={styles.quranShortcutSub}>
            Arabic Uthmani &amp; English · {lastSurah.cnt} ayahs
          </Text>
        </View>
        <Text style={styles.quranShortcutArabic}>{lastSurah.ar.replace('سُورَةُ ', '')}</Text>
      </Pressable>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Daily Quran &amp; Hadith</Text>
        <Pressable
          onPress={() => onOpenReflect('daily')}
          hitSlop={8}
          style={styles.sectionLinkBtn}>
          <Text style={styles.sectionLink}>Explore all</Text>
          <Icon name="chevron_right" size={14} color={Colors.primary} />
        </Pressable>
      </View>

      <ReflectionCard
        item={dailyQuran}
        badgeLabel="QURAN · TODAY"
        isBookmarked={settings.bookmarkedIds.includes(dailyQuran.id)}
        onToggleBookmark={onToggleBookmark}
        onNext={onNextQuran}
      />

      <ReflectionCard
        item={dailyHadith}
        badgeLabel="HADITH · TODAY"
        isBookmarked={settings.bookmarkedIds.includes(dailyHadith.id)}
        onToggleBookmark={onToggleBookmark}
        onNext={onNextHadith}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    paddingBottom: 32,
    gap: Spacing.md,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  headerText: {
    flex: 1,
  },
  brand: {
    fontSize: 23,
    fontWeight: '800',
    color: Colors.text,
    letterSpacing: -0.4,
  },
  date: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  iconActionBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#13221D',
    shadowOpacity: 0.06,
    shadowRadius: 5,
    shadowOffset: {width: 0, height: 2},
  },
  iconActionBtnWarn: {
    backgroundColor: Colors.accentLight,
    borderColor: 'rgba(201, 150, 59, 0.55)',
  },
  alertDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.danger,
    borderWidth: 1.5,
    borderColor: Colors.accentLight,
  },
  ramadanBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2B2340',
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(229, 178, 93, 0.45)',
    gap: Spacing.md,
    elevation: 3,
    shadowColor: '#2B2340',
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 3},
  },
  ramadanIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(229, 178, 93, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ramadanBannerLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.silentAccent,
    letterSpacing: 0.7,
  },
  ramadanBannerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textOnDark,
    marginTop: 1,
  },
  ramadanBannerSub: {
    fontSize: 11,
    color: '#D2CBE3',
    marginTop: 2,
  },
  sehriIftarCard: {
    flexDirection: 'row',
    backgroundColor: '#FCF8F0',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(201, 150, 59, 0.4)',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    alignItems: 'center',
    elevation: 1,
  },
  sehriCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  sehriDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(201, 150, 59, 0.35)',
  },
  sehriLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#8C6214',
    letterSpacing: 0.5,
  },
  sehriTime: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.text,
    fontVariant: ['tabular-nums'],
  },
  quranShortcut: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(201, 150, 59, 0.35)',
    gap: Spacing.md,
    elevation: 2,
    shadowColor: '#13221D',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 2},
  },
  quranShortcutIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quranShortcutLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#8C6214',
    letterSpacing: 0.5,
  },
  quranShortcutTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
    marginTop: 1,
  },
  quranShortcutSub: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  quranShortcutArabic: {
    fontSize: 19,
    color: Colors.primary,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  sectionLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  sectionLink: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
  },
  pressed: {
    opacity: 0.78,
  },
});
