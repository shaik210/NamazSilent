import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, Share, StyleSheet, Text, View} from 'react-native';
import {Icon} from '../components/Icon';
import {RAMADAN_DUAS} from '../content/reflections';
import {clamp} from '../prayer/calculator';
import {formatDateHeader} from '../prayer/format';
import {
  buildHijriMonthCells,
  getHijriMonthName,
  getRamadanStatus,
  getUpcomingIslamicEvents,
  gregorianToHijri,
} from '../prayer/hijri';
import {AppSettings, RozaState} from '../prayer/types';
import {Colors, Radius, Spacing} from '../theme';

type CalendarMode = 'hijri' | 'ramadan';

interface CalendarScreenProps {
  nowMs: number;
  settings: AppSettings;
  initialMode?: CalendarMode;
  onChangeOffset: (offset: number) => void;
  onCycleRoza: (hijriYear: number, day: number) => void;
  onToggleJuz: (juz: number) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_30 = Array.from({length: 30}, (_, i) => i + 1);

function rozaStyle(state?: RozaState) {
  if (state === 'kept') {
    return styles.dayKept;
  }
  if (state === 'missed') {
    return styles.dayMissed;
  }
  if (state === 'exempt') {
    return styles.dayExempt;
  }
  return styles.dayUnmarked;
}

function rozaSymbol(state?: RozaState): string {
  if (state === 'kept') {
    return '✓';
  }
  if (state === 'missed') {
    return '!';
  }
  if (state === 'exempt') {
    return '○';
  }
  return '';
}

export function CalendarScreen({
  nowMs,
  settings,
  initialMode = 'hijri',
  onChangeOffset,
  onCycleRoza,
  onToggleJuz,
}: CalendarScreenProps) {
  const today = useMemo(() => new Date(nowMs), [nowMs]);
  const todayHijri = useMemo(
    () => gregorianToHijri(today, settings.hijriOffsetDays),
    [settings.hijriOffsetDays, today],
  );
  const ramadanStatus = useMemo(
    () =>
      getRamadanStatus(
        today,
        settings.hijriOffsetDays,
        settings.ramadanModeOverride,
      ),
    [settings.hijriOffsetDays, settings.ramadanModeOverride, today],
  );

  const [mode, setMode] = useState<CalendarMode>(
    initialMode === 'ramadan' || ramadanStatus.isRamadan ? 'ramadan' : 'hijri',
  );
  const [viewYear, setViewYear] = useState(todayHijri.year);
  const [viewMonth, setViewMonth] = useState(todayHijri.month);

  const cells = useMemo(
    () =>
      buildHijriMonthCells(viewYear, viewMonth, settings.hijriOffsetDays, today),
    [settings.hijriOffsetDays, today, viewMonth, viewYear],
  );

  const upcomingEvents = useMemo(
    () => getUpcomingIslamicEvents(today, settings.hijriOffsetDays, 6),
    [settings.hijriOffsetDays, today],
  );

  const goPrevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear(y => y - 1);
    } else {
      setViewMonth(m => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear(y => y + 1);
    } else {
      setViewMonth(m => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(todayHijri.year);
    setViewMonth(todayHijri.month);
  };

  const rozaYear = ramadanStatus.hijriYear;
  const rozaStats = useMemo(() => {
    let kept = 0;
    let missed = 0;
    let exempt = 0;
    for (const day of DAYS_30) {
      const st = settings.rozaLog[`${rozaYear}-${day}`];
      if (st === 'kept') {
        kept++;
      } else if (st === 'missed') {
        missed++;
      } else if (st === 'exempt') {
        exempt++;
      }
    }
    return {kept, missed, exempt};
  }, [rozaYear, settings.rozaLog]);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>Islamic Calendar</Text>
      <Text style={styles.subtitle}>
        Today: {todayHijri.day} {getHijriMonthName(todayHijri.month)}{' '}
        {todayHijri.year} AH
      </Text>

      <View style={styles.segmentRow}>
        <Pressable
          onPress={() => setMode('hijri')}
          style={[styles.segment, mode === 'hijri' && styles.segmentActive]}>
          <Text
            style={[
              styles.segmentText,
              mode === 'hijri' && styles.segmentTextActive,
            ]}>
            Hijri Calendar
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setMode('ramadan')}
          style={[styles.segment, mode === 'ramadan' && styles.segmentActive]}>
          <Text
            style={[
              styles.segmentText,
              mode === 'ramadan' && styles.segmentTextActive,
            ]}>
            Ramadan Hub
          </Text>
        </Pressable>
      </View>

      {mode === 'hijri' ? (
        <>
          <View style={styles.card}>
            <View style={styles.monthHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous month"
                onPress={goPrevMonth}
                style={({pressed}) => [styles.navBtn, pressed && styles.pressed]}>
                <Icon name="chevron_left" size={18} color={Colors.primary} />
              </Pressable>
              <View style={styles.monthTitleWrap}>
                <Text style={styles.monthTitle}>
                  {getHijriMonthName(viewMonth)} {viewYear}
                </Text>
                <Pressable onPress={goToday} hitSlop={8}>
                  <Text style={styles.todayLink}>Jump to today</Text>
                </Pressable>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next month"
                onPress={goNextMonth}
                style={({pressed}) => [styles.navBtn, pressed && styles.pressed]}>
                <Icon name="chevron_right" size={18} color={Colors.primary} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map(w => (
                <Text key={w} style={styles.weekLabel}>
                  {w}
                </Text>
              ))}
            </View>

            <View style={styles.grid}>
              {cells.map(cell => {
                const isRamadanCell = cell.hijri.month === 9 && cell.inMonth;
                return (
                  <View
                    key={cell.gregorianKey}
                    style={[
                      styles.cell,
                      isRamadanCell && styles.cellRamadan,
                      cell.isToday && styles.cellToday,
                      !cell.inMonth && styles.cellOutside,
                    ]}>
                    <Text
                      style={[
                        styles.cellHijri,
                        cell.isToday && styles.cellTextToday,
                      ]}>
                      {cell.hijri.day}
                    </Text>
                    <Text
                      style={[
                        styles.cellGreg,
                        cell.isToday && styles.cellGregToday,
                      ]}>
                      {cell.gregorianDate.getDate()}
                    </Text>
                    {cell.event ? (
                      <View
                        style={[
                          styles.eventDot,
                          cell.event.kind === 'major' && styles.eventDotMajor,
                        ]}
                      />
                    ) : null}
                  </View>
                );
              })}
            </View>

            <View style={styles.offsetBar}>
              <Text style={styles.offsetLabel}>Moon sighting offset</Text>
              <View style={styles.offsetControls}>
                <Pressable
                  onPress={() =>
                    onChangeOffset(clamp(settings.hijriOffsetDays - 1, -2, 2))
                  }
                  style={styles.offsetBtn}>
                  <Text style={styles.offsetBtnText}>−</Text>
                </Pressable>
                <Text style={styles.offsetVal}>
                  {settings.hijriOffsetDays > 0
                    ? `+${settings.hijriOffsetDays}d`
                    : `${settings.hijriOffsetDays}d`}
                </Text>
                <Pressable
                  onPress={() =>
                    onChangeOffset(clamp(settings.hijriOffsetDays + 1, -2, 2))
                  }
                  style={styles.offsetBtn}>
                  <Text style={styles.offsetBtnText}>+</Text>
                </Pressable>
              </View>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Upcoming Islamic Dates</Text>
          <View style={styles.eventsCard}>
            {upcomingEvents.map((item, idx) => (
              <View
                key={`${item.event.month}-${item.event.day}-${item.daysAway}`}
                style={[styles.eventRow, idx > 0 && styles.dividerTop]}>
                <View style={styles.flex}>
                  <Text style={styles.eventTitle}>{item.event.title}</Text>
                  <Text style={styles.eventSub}>
                    {item.event.day} {getHijriMonthName(item.event.month)} ·{' '}
                    {formatDateHeader(item.date.getTime())}
                  </Text>
                </View>
                <Text style={styles.daysBadge}>
                  {item.daysAway === 0
                    ? 'Today'
                    : item.daysAway === 1
                    ? 'Tomorrow'
                    : `${item.daysAway}d`}
                </Text>
              </View>
            ))}
          </View>
        </>
      ) : (
        <>
          <View style={styles.ramadanHero}>
            <Text style={styles.ramadanHeroBadge}>
              {ramadanStatus.isRamadan ? 'RAMADAN ACTIVE' : 'RAMADAN COUNTDOWN'}
            </Text>
            <Text style={styles.ramadanHeroTitle}>
              {ramadanStatus.isRamadan
                ? `Ramadan Day ${ramadanStatus.ramadanDay}`
                : `${ramadanStatus.daysUntilRamadan} days to Ramadan`}
            </Text>
            <Text style={styles.ramadanHeroSub}>
              {ramadanStatus.isRamadan
                ? `${rozaYear} AH · Sehri alarm, Iftar alert & Taraweeh silent active`
                : `Expected start: ${formatDateHeader(
                    ramadanStatus.nextRamadanDate.getTime(),
                  )} (${rozaYear} AH)`}
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.trackerHeader}>
              <Text style={styles.cardHeading}>Roza (Fast) Tracker</Text>
              <Text style={styles.trackerMeta}>
                ✓ {rozaStats.kept} · ! {rozaStats.missed} · ○ {rozaStats.exempt}
              </Text>
            </View>
            <Text style={styles.helper}>
              Tap any day to cycle: Unmarked → Kept → Missed (Qaza) → Exempt
            </Text>
            <View style={styles.miniGrid}>
              {DAYS_30.map(day => {
                const st = settings.rozaLog[`${rozaYear}-${day}`];
                return (
                  <Pressable
                    key={day}
                    onPress={() => onCycleRoza(rozaYear, day)}
                    style={[styles.miniCell, rozaStyle(st)]}>
                    <Text
                      style={[
                        styles.miniCellNum,
                        st === 'kept' && styles.miniCellTextLight,
                      ]}>
                      {day}
                    </Text>
                    {st ? (
                      <Text
                        style={[
                          styles.miniCellIcon,
                          st === 'kept' && styles.miniCellTextLight,
                        ]}>
                        {rozaSymbol(st)}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.trackerHeader}>
              <Text style={styles.cardHeading}>Quran Juz Progress</Text>
              <Text style={styles.trackerMeta}>
                {settings.juzCompleted.length} / 30 Juz
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {width: `${(settings.juzCompleted.length / 30) * 100}%`},
                ]}
              />
            </View>
            <View style={styles.miniGrid}>
              {DAYS_30.map(juz => {
                const done = settings.juzCompleted.includes(juz);
                return (
                  <Pressable
                    key={juz}
                    onPress={() => onToggleJuz(juz)}
                    style={[
                      styles.miniCell,
                      done ? styles.dayKept : styles.dayUnmarked,
                    ]}>
                    <Text
                      style={[
                        styles.miniCellNum,
                        done && styles.miniCellTextLight,
                      ]}>
                      {juz}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Text style={styles.sectionTitle}>Essential Ramadan Duas</Text>
          {RAMADAN_DUAS.map(dua => (
            <View key={dua.id} style={styles.duaCard}>
              <View style={styles.duaTop}>
                <Text style={styles.duaTitle}>{dua.title}</Text>
                <Pressable
                  onPress={() =>
                    Share.share({
                      message: `${dua.title}\n${dua.arabic}\n${dua.transliteration}\n“${dua.translation}”\n— ${dua.source}\n\nShared from NamazSilent`,
                    }).catch(() => {})
                  }
                  hitSlop={8}
                  style={styles.shareBtn}>
                  <Icon name="share" size={14} color={Colors.primary} />
                </Pressable>
              </View>
              <Text style={styles.arabic}>{dua.arabic}</Text>
              <Text style={styles.translit}>{dua.transliteration}</Text>
              <Text style={styles.translation}>“{dua.translation}”</Text>
              <Text style={styles.source}>— {dua.source}</Text>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.md,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: -6,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    padding: 4,
    gap: 4,
  },
  segment: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: Colors.primary,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  segmentTextActive: {
    color: Colors.textOnDark,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthTitleWrap: {
    alignItems: 'center',
  },
  monthTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.text,
  },
  todayLink: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
    marginTop: 2,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnText: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.primary,
    lineHeight: 22,
  },
  weekRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  weekLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSubtle,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.285%',
    aspectRatio: 0.92,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    paddingVertical: 2,
  },
  cellRamadan: {
    backgroundColor: 'rgba(201, 150, 59, 0.14)',
  },
  cellToday: {
    backgroundColor: Colors.primary,
  },
  cellOutside: {
    opacity: 0.3,
  },
  cellHijri: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  cellTextToday: {
    color: Colors.textOnDark,
  },
  cellGreg: {
    fontSize: 9,
    color: Colors.textSubtle,
  },
  cellGregToday: {
    color: '#A7F3D0',
  },
  eventDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.accent,
    marginTop: 1,
  },
  eventDotMajor: {
    backgroundColor: Colors.danger,
  },
  offsetBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
    marginTop: 4,
  },
  offsetLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  offsetControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  offsetBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offsetBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.primary,
  },
  offsetVal: {
    minWidth: 32,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text,
  },
  eventsCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
  },
  dividerTop: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  flex: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  eventSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
  daysBadge: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  ramadanHero: {
    backgroundColor: '#2B2340',
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(229, 178, 93, 0.35)',
  },
  ramadanHeroBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.silentAccent,
    letterSpacing: 0.8,
  },
  ramadanHeroTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: Colors.textOnDark,
  },
  ramadanHeroSub: {
    fontSize: 13,
    color: '#D2CBE3',
    lineHeight: 18,
  },
  trackerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardHeading: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  trackerMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  helper: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  miniGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  miniCell: {
    width: '14.8%',
    aspectRatio: 1,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  dayUnmarked: {
    backgroundColor: Colors.bg,
    borderColor: Colors.border,
  },
  dayKept: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  dayMissed: {
    backgroundColor: Colors.dangerLight,
    borderColor: Colors.danger,
  },
  dayExempt: {
    backgroundColor: Colors.accentLight,
    borderColor: Colors.accent,
  },
  miniCellNum: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },
  miniCellIcon: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.text,
    lineHeight: 11,
  },
  miniCellTextLight: {
    color: Colors.textOnDark,
  },
  progressTrack: {
    height: 8,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
  },
  duaCard: {
    backgroundColor: '#FCF8F0',
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(201, 150, 59, 0.35)',
    gap: 6,
  },
  duaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  duaTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6E4B0A',
  },
  arabic: {
    fontSize: 20,
    lineHeight: 32,
    textAlign: 'right',
    color: '#1C2E26',
  },
  translit: {
    fontSize: 12,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  translation: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.text,
    fontWeight: '500',
  },
  source: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
  },
  shareBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(15, 106, 82, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
