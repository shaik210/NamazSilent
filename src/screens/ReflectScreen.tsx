import React, {useMemo, useState} from 'react';
import {Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {QuranReader} from '../components/QuranReader';
import {ReflectionCard} from '../components/ReflectionCard';
import {
  ALL_REFLECTIONS,
  HADITH_REFLECTIONS,
  QURAN_REFLECTIONS,
  ReflectionTopic,
  TOPIC_OPTIONS,
} from '../content/reflections';
import {Colors, Radius, Spacing} from '../theme';

export type ReflectMode = 'quran' | 'daily' | 'hadith' | 'saved';

interface ReflectScreenProps {
  initialMode?: ReflectMode;
  bookmarkedIds: string[];
  lastReadSurah: number;
  quranFontSize: number;
  onToggleBookmark: (id: string) => void;
  onChangeLastRead: (surah: number) => void;
  onChangeFontSize: (size: number) => void;
}

export function ReflectScreen({
  initialMode = 'quran',
  bookmarkedIds,
  lastReadSurah,
  quranFontSize,
  onToggleBookmark,
  onChangeLastRead,
  onChangeFontSize,
}: ReflectScreenProps) {
  const [filter, setFilter] = useState<ReflectMode>(initialMode);
  const [topic, setTopic] = useState<ReflectionTopic>('all');

  const items = useMemo(() => {
    const base =
      filter === 'hadith'
        ? HADITH_REFLECTIONS
        : filter === 'saved'
        ? ALL_REFLECTIONS.filter(r => bookmarkedIds.includes(r.id))
        : [...QURAN_REFLECTIONS, ...HADITH_REFLECTIONS];

    if (topic === 'all') {
      return base;
    }
    return base.filter(r => r.topic === topic);
  }, [bookmarkedIds, filter, topic]);

  const filterTabs: Array<{id: ReflectMode; label: string}> = [
    {id: 'quran', label: 'Quran'},
    {id: 'daily', label: 'Daily'},
    {id: 'hadith', label: 'Hadith'},
    {id: 'saved', label: `Saved (${bookmarkedIds.length})`},
  ];

  return (
    <View style={styles.root}>
      <View style={styles.headerBlock}>
        <Text style={styles.title}>Quran &amp; Reflections</Text>
        <Text style={styles.subtitle}>
          Complete 114-surah offline Quran, Ayat &amp; authentic Hadith.
        </Text>

        <View style={styles.segmentRow}>
          {filterTabs.map(tab => {
            const active = filter === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setFilter(tab.id)}
                style={[styles.segment, active && styles.segmentActive]}>
                <Text
                  style={[
                    styles.segmentText,
                    active && styles.segmentTextActive,
                  ]}
                  numberOfLines={1}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {filter === 'quran' ? (
        <View style={styles.readerContainer}>
          <QuranReader
            lastReadSurah={lastReadSurah}
            fontSize={quranFontSize}
            onChangeLastRead={onChangeLastRead}
            onChangeFontSize={onChangeFontSize}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.topicRow}>
            {TOPIC_OPTIONS.map(opt => {
              const active = topic === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => setTopic(opt.id)}
                  style={[styles.topicChip, active && styles.topicChipActive]}>
                  <Text
                    style={[
                      styles.topicChipText,
                      active && styles.topicChipTextActive,
                    ]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {items.length > 0 ? (
            <View style={styles.list}>
              {items.map(item => (
                <ReflectionCard
                  key={item.id}
                  item={item}
                  isBookmarked={bookmarkedIds.includes(item.id)}
                  onToggleBookmark={onToggleBookmark}
                />
              ))}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>
                {filter === 'saved'
                  ? 'No saved reminders yet'
                  : 'No matches for this topic'}
              </Text>
              <Text style={styles.emptySub}>
                {filter === 'saved'
                  ? 'Tap Save on any verse or hadith to keep it here for quick reading.'
                  : 'Try picking a different topic filter above.'}
              </Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerBlock: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  readerContainer: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
  },
  container: {
    paddingHorizontal: Spacing.lg,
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
    marginTop: -4,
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
    paddingVertical: 8,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  segmentActive: {
    backgroundColor: Colors.primary,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  segmentTextActive: {
    color: Colors.textOnDark,
  },
  topicRow: {
    gap: Spacing.sm,
    paddingVertical: 2,
  },
  topicChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  topicChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  topicChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  topicChipTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  list: {
    gap: Spacing.md,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    gap: Spacing.xs,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  emptySub: {
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
});
