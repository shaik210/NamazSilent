import React from 'react';
import {Pressable, Share, StyleSheet, Text, View} from 'react-native';
import {formatShareMessage, ReflectionItem} from '../content/reflections';
import {Colors, Radius, Spacing} from '../theme';
import {Icon} from './Icon';

interface ReflectionCardProps {
  item: ReflectionItem;
  badgeLabel?: string;
  isBookmarked: boolean;
  onToggleBookmark: (id: string) => void;
  onNext?: () => void;
}

export function ReflectionCard({
  item,
  badgeLabel,
  isBookmarked,
  onToggleBookmark,
  onNext,
}: ReflectionCardProps) {
  const isQuran = item.kind === 'quran';

  const handleShare = () => {
    Share.share({message: formatShareMessage(item)}).catch(() => {});
  };

  return (
    <View style={[styles.card, isQuran ? styles.quranCard : styles.hadithCard]}>
      <View style={styles.topRow}>
        <View
          style={[
            styles.badge,
            isQuran ? styles.quranBadge : styles.hadithBadge,
          ]}>
          <Icon
            name={isQuran ? 'book' : 'moon'}
            size={11}
            color={isQuran ? '#8C6214' : Colors.primary}
          />
          <Text
            style={[
              styles.badgeText,
              isQuran ? styles.quranBadgeText : styles.hadithBadgeText,
            ]}>
            {badgeLabel ?? (isQuran ? 'QURAN' : 'HADITH')}
          </Text>
        </View>
        <Text style={styles.topicText}>
          {item.topic.charAt(0).toUpperCase() + item.topic.slice(1)}
        </Text>
      </View>

      {item.arabic ? (
        <Text style={styles.arabicText}>{item.arabic}</Text>
      ) : null}

      <Text style={styles.bodyText}>“{item.text}”</Text>
      <Text style={styles.sourceText}>— {item.source}</Text>

      {item.note ? <Text style={styles.noteText}>{item.note}</Text> : null}

      <View style={styles.actionsRow}>
        <View style={styles.leftActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isBookmarked ? 'Remove bookmark' : 'Save reminder'}
            onPress={() => onToggleBookmark(item.id)}
            style={({pressed}) => [
              styles.actionBtn,
              isBookmarked && styles.actionBtnSaved,
              pressed && styles.pressed,
            ]}>
            <Icon
              name={isBookmarked ? 'bookmark_filled' : 'bookmark'}
              size={14}
              color={isBookmarked ? '#8C6214' : Colors.textMuted}
            />
            <Text
              style={[
                styles.actionText,
                isBookmarked && styles.actionTextSaved,
              ]}>
              {isBookmarked ? 'Saved' : 'Save'}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Share reminder"
            onPress={handleShare}
            style={({pressed}) => [
              styles.actionBtn,
              pressed && styles.pressed,
            ]}>
            <Icon name="share" size={14} color={Colors.textMuted} />
            <Text style={styles.actionText}>Share</Text>
          </Pressable>
        </View>

        {onNext ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show another reminder"
            onPress={onNext}
            style={({pressed}) => [
              styles.nextBtn,
              pressed && styles.pressed,
            ]}>
            <Icon name="refresh" size={13} color={Colors.primary} />
            <Text style={styles.nextText}>Another</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    gap: Spacing.sm,
    elevation: 2,
    shadowColor: '#13221D',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: {width: 0, height: 2},
  },
  quranCard: {
    backgroundColor: '#FCF8F0',
    borderColor: 'rgba(201, 150, 59, 0.35)',
  },
  hadithCard: {
    backgroundColor: Colors.surface,
    borderColor: Colors.border,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  quranBadge: {
    backgroundColor: 'rgba(201, 150, 59, 0.16)',
  },
  hadithBadge: {
    backgroundColor: Colors.primaryLight,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  quranBadgeText: {
    color: '#8C6214',
  },
  hadithBadgeText: {
    color: Colors.primary,
  },
  topicText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSubtle,
  },
  arabicText: {
    fontSize: 22,
    lineHeight: 36,
    textAlign: 'right',
    color: '#1C2E26',
    fontWeight: '500',
    marginTop: 2,
  },
  bodyText: {
    fontSize: 14,
    lineHeight: 21,
    color: Colors.text,
    fontWeight: '500',
  },
  sourceText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  noteText: {
    fontSize: 12,
    lineHeight: 17,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(19, 34, 29, 0.06)',
    marginTop: 2,
  },
  leftActions: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: 'rgba(19, 34, 29, 0.05)',
  },
  actionBtnSaved: {
    backgroundColor: Colors.accentLight,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  actionTextSaved: {
    color: '#8C6214',
  },
  nextBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    backgroundColor: Colors.primaryLight,
  },
  nextText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  pressed: {
    opacity: 0.72,
  },
});
