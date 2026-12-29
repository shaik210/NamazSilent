import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import surahIndexJson from '../content/surahIndex.json';
import {
  loadSurah,
  QuranSurahData,
  QuranSurahMeta,
} from '../native/NamazSilentBridge';
import {Colors, Radius, Spacing} from '../theme';
import {Icon} from './Icon';

const SURAH_INDEX = surahIndexJson as QuranSurahMeta[];
const BISMILLAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';

interface QuranReaderProps {
  lastReadSurah: number;
  fontSize: number;
  onChangeLastRead: (surahNumber: number) => void;
  onChangeFontSize: (size: number) => void;
  onNotify?: (message: string) => void;
}

export function QuranReader({
  lastReadSurah,
  fontSize,
  onChangeLastRead,
  onChangeFontSize,
}: QuranReaderProps) {
  const [query, setQuery] = useState('');
  const [openSurahNum, setOpenSurahNum] = useState<number | null>(null);
  const [surahData, setSurahData] = useState<QuranSurahData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const openSurah = useCallback(
    async (num: number) => {
      setOpenSurahNum(num);
      setLoading(true);
      setError(null);
      setSurahData(null);
      try {
        const data = await loadSurah(num);
        setSurahData(data);
        onChangeLastRead(num);
      } catch (e) {
        setError(
          e instanceof Error ? e.message : 'Unable to load surah offline.',
        );
      } finally {
        setLoading(false);
      }
    },
    [onChangeLastRead],
  );

  // Android hardware back returns to Surah index
  useEffect(() => {
    if (openSurahNum === null) {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setOpenSurahNum(null);
      return true;
    });
    return () => sub.remove();
  }, [openSurahNum]);

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return SURAH_INDEX;
    }
    return SURAH_INDEX.filter(
      s =>
        String(s.n) === q ||
        s.en.toLowerCase().includes(q) ||
        s.tr.toLowerCase().includes(q) ||
        s.ar.includes(q),
    );
  }, [query]);

  if (openSurahNum !== null) {
    const meta = SURAH_INDEX[openSurahNum - 1];
    const showBismillah = openSurahNum !== 1 && openSurahNum !== 9;

    return (
      <View style={styles.readerWrap}>
        <View style={styles.readerHeader}>
          <Pressable
            onPress={() => setOpenSurahNum(null)}
            hitSlop={8}
            style={({pressed}) => [styles.backBtn, pressed && styles.pressed]}>
            <Icon name="chevron_left" size={18} color={Colors.primary} />
            <Text style={styles.backText}>Surahs</Text>
          </Pressable>

          <View style={styles.readerTitleCol}>
            <Text style={styles.readerEn} numberOfLines={1}>
              {meta.n}. {meta.en}
            </Text>
            <Text style={styles.readerSub} numberOfLines={1}>
              {meta.tr} · {meta.cnt} ayahs
            </Text>
          </View>

          <View style={styles.fontControls}>
            <Pressable
              onPress={() => onChangeFontSize(Math.max(18, fontSize - 2))}
              style={styles.fontBtn}>
              <Text style={styles.fontBtnText}>A−</Text>
            </Pressable>
            <Pressable
              onPress={() => onChangeFontSize(Math.min(36, fontSize + 2))}
              style={styles.fontBtn}>
              <Text style={styles.fontBtnText}>A+</Text>
            </Pressable>
          </View>
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.helper}>Loading Surah {meta.en}…</Text>
          </View>
        ) : error ? (
          <View style={styles.centerBox}>
            <Icon name="alert" size={28} color={Colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : surahData ? (
          <FlatList
            data={surahData.a}
            keyExtractor={item => String(item[0])}
            contentContainerStyle={styles.ayahList}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <View style={styles.surahBanner}>
                <Text style={styles.surahBannerAr}>{surahData.ar}</Text>
                <Text style={styles.surahBannerMeta}>
                  {surahData.rev} · {surahData.cnt} Ayahs
                </Text>
                {showBismillah ? (
                  <Text style={styles.bismillah}>{BISMILLAH}</Text>
                ) : null}
              </View>
            }
            renderItem={({item}) => {
              const [num, arabic, english] = item;
              return (
                <View style={styles.ayahCard}>
                  <View style={styles.ayahTop}>
                    <View style={styles.ayahNumBadge}>
                      <Text style={styles.ayahNumText}>{num}</Text>
                    </View>
                    <Pressable
                      hitSlop={8}
                      onPress={() =>
                        Share.share({
                          message: `${arabic}\n\n“${english}”\n— ${surahData.en} ${surahData.n}:${num}\n\nShared from NamazSilent`,
                        }).catch(() => {})
                      }
                      style={styles.ayahShareBtn}>
                      <Icon name="share" size={14} color={Colors.textMuted} />
                    </Pressable>
                  </View>
                  <Text
                    style={[
                      styles.ayahArabic,
                      {fontSize, lineHeight: Math.round(fontSize * 1.75)},
                    ]}>
                    {arabic}
                  </Text>
                  <Text style={styles.ayahEnglish}>{english}</Text>
                </View>
              );
            }}
            ListFooterComponent={
              <View style={styles.navFooter}>
                <Pressable
                  disabled={openSurahNum <= 1}
                  onPress={() => openSurah(openSurahNum - 1)}
                  style={[
                    styles.navFooterBtn,
                    openSurahNum <= 1 && styles.disabled,
                  ]}>
                  <Icon name="chevron_left" size={15} color={Colors.primary} />
                  <Text style={styles.navFooterText}>Prev Surah</Text>
                </Pressable>
                <Pressable
                  disabled={openSurahNum >= 114}
                  onPress={() => openSurah(openSurahNum + 1)}
                  style={[
                    styles.navFooterBtn,
                    openSurahNum >= 114 && styles.disabled,
                  ]}>
                  <Text style={styles.navFooterText}>Next Surah</Text>
                  <Icon name="chevron_right" size={15} color={Colors.primary} />
                </Pressable>
              </View>
            }
          />
        ) : null}
      </View>
    );
  }

  const lastMeta = SURAH_INDEX[lastReadSurah - 1] ?? SURAH_INDEX[0];

  return (
    <View style={styles.listWrap}>
      <Pressable
        onPress={() => openSurah(lastMeta.n)}
        style={({pressed}) => [styles.continueCard, pressed && styles.pressed]}>
        <View style={styles.continueIcon}>
          <Icon name="bookmark_filled" size={18} color={Colors.silentAccent} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.continueLabel}>CONTINUE READING</Text>
          <Text style={styles.continueTitle}>
            {lastMeta.n}. {lastMeta.en} · {lastMeta.tr}
          </Text>
        </View>
        <Text style={styles.continueAr}>{lastMeta.ar.replace('سُورَةُ ', '')}</Text>
      </Pressable>

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search surah name, meaning, or number (e.g. Yaseen, 36)"
        placeholderTextColor={Colors.textSubtle}
        style={styles.searchInput}
      />

      <FlatList
        data={filteredSurahs}
        keyExtractor={item => String(item.n)}
        contentContainerStyle={styles.surahList}
        showsVerticalScrollIndicator={false}
        renderItem={({item}) => (
          <Pressable
            onPress={() => openSurah(item.n)}
            style={({pressed}) => [
              styles.surahRow,
              pressed && styles.pressed,
            ]}>
            <View style={styles.surahNum}>
              <Text style={styles.surahNumText}>{item.n}</Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.surahEn}>{item.en}</Text>
              <Text style={styles.surahMeta}>
                {item.tr} · {item.rev} · {item.cnt} ayahs
              </Text>
            </View>
            <Text style={styles.surahAr}>{item.ar.replace('سُورَةُ ', '')}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  listWrap: {
    flex: 1,
    gap: Spacing.sm,
  },
  continueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceDark,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  continueIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(229, 178, 93, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.silentAccent,
    letterSpacing: 0.6,
  },
  continueTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textOnDark,
    marginTop: 1,
  },
  continueAr: {
    fontSize: 19,
    color: '#A7F3D0',
    fontWeight: '600',
  },
  searchInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    color: Colors.text,
  },
  surahList: {
    paddingBottom: Spacing.xxl,
    gap: 8,
  },
  surahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingVertical: 11,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  surahNum: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  surahNumText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.primary,
  },
  surahEn: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text,
  },
  surahMeta: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 1,
  },
  surahAr: {
    fontSize: 18,
    color: Colors.primary,
    fontWeight: '600',
  },
  readerWrap: {
    flex: 1,
  },
  readerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
    paddingRight: 4,
  },
  backText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  readerTitleCol: {
    flex: 1,
    alignItems: 'center',
  },
  readerEn: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  readerSub: {
    fontSize: 11,
    color: Colors.textMuted,
  },
  fontControls: {
    flexDirection: 'row',
    gap: 4,
  },
  fontBtn: {
    backgroundColor: Colors.surfaceAlt,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  fontBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    paddingVertical: 48,
  },
  helper: {
    fontSize: 13,
    color: Colors.textMuted,
  },
  errorText: {
    fontSize: 13,
    color: Colors.danger,
    textAlign: 'center',
  },
  ayahList: {
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
  },
  surahBanner: {
    backgroundColor: '#FCF8F0',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(201, 150, 59, 0.35)',
    padding: Spacing.lg,
    alignItems: 'center',
    gap: 4,
    marginBottom: Spacing.xs,
  },
  surahBannerAr: {
    fontSize: 26,
    color: Colors.surfaceDark,
    fontWeight: '700',
  },
  surahBannerMeta: {
    fontSize: 11,
    color: '#8C6214',
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  bismillah: {
    fontSize: 22,
    lineHeight: 38,
    color: Colors.primary,
    marginTop: 6,
    textAlign: 'center',
  },
  ayahCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  ayahTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ayahNumBadge: {
    minWidth: 28,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ayahNumText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.primary,
  },
  ayahShareBtn: {
    padding: 5,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceAlt,
  },
  ayahArabic: {
    textAlign: 'right',
    color: '#172821',
    fontWeight: '500',
  },
  ayahEnglish: {
    fontSize: 13,
    lineHeight: 20,
    color: Colors.textMuted,
  },
  navFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  navFooterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingVertical: 11,
  },
  navFooterText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
  },
  disabled: {
    opacity: 0.4,
  },
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.78,
  },
});
