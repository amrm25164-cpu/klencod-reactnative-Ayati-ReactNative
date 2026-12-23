import React, {useEffect, useRef, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {launchImageLibrary} from 'react-native-image-picker';
import Share from 'react-native-share';
import Svg, {Circle, Polygon} from 'react-native-svg';
import Video from 'react-native-video';
import {OctagonMarker} from './src/components/OctagonMarker';
import {
  ALL_SURAHS,
  ARTWORKS,
  ASPECT_RATIOS,
  COLORS,
  DEDICATION_ABOUT,
  DEDICATION_SPLASH,
  FONTS,
  NUMBER_STYLES,
  QUALITIES,
  RECITERS,
  RESOLUTIONS,
  SOLID_BACKGROUNDS,
  TAFSIR_OPTIONS,
  TEXT_COLORS,
  fontById,
  reciterById,
  surahByNumber,
  toArabicDigits,
} from './src/constants/catalogs';
import {resolveAyahAudio} from './src/services/audioService';
import {
  deleteLibraryVideo,
  listLibraryVideos,
  runNativeFfmpegExport,
} from './src/services/nativeBridge';
import {loadAyahRange} from './src/services/quranService';
import {DEFAULT_SETTINGS, loadSettings, saveSettings} from './src/storage/settingsStore';
import {
  AyahItem,
  AyatiSettings,
  LibraryVideo,
  StylePreset,
  computeExportDimensions,
  estimateFileSizeBytes,
} from './src/types';

type TabKey = 'editor' | 'style' | 'export' | 'library' | 'about';

function formatDuration(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function formatBytes(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [tab, setTab] = useState<TabKey>('editor');
  const [settings, setSettings] = useState<AyatiSettings>(DEFAULT_SETTINGS);
  const [ayahs, setAyahs] = useState<AyahItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [loadingAyahs, setLoadingAyahs] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [errorAr, setErrorAr] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const [surahModalOpen, setSurahModalOpen] = useState(false);
  const [reciterModalOpen, setReciterModalOpen] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastExportPath, setLastExportPath] = useState<string | null>(null);
  const [library, setLibrary] = useState<LibraryVideo[]>([]);

  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    // Non-blocking settings load (has internal timeout)
    loadSettings().then(loaded => {
      if (mountedRef.current) setSettings(loaded);
    });
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const updateSettings = (patch: Partial<AyatiSettings>) => {
    setSettings(prev => {
      const next = {...prev, ...patch};
      saveSettings(next);
      return next;
    });
  };

  const fetchSelection = async (s: AyatiSettings) => {
    setLoadingAyahs(true);
    setErrorAr(null);
    setActiveIndex(0);
    setIsPlaying(false);

    const res = await loadAyahRange(s.lastSurahNumber, s.fromAyah, s.toAyah, s.tafsirSourceId);
    if (!mountedRef.current) return;

    if ('errorAr' in res) {
      setAyahs([]);
      setErrorAr(res.errorAr);
      setLoadingAyahs(false);
      return;
    }

    setAyahs(res.ayahs);
    setIsOffline(res.offline);
    setLoadingAyahs(false);

    // Resolve per-ayah audio sequentially & measure real duration
    const reciter = reciterById(s.reciterId);
    const updated: AyahItem[] = [];
    for (const item of res.ayahs) {
      const audio = await resolveAyahAudio(reciter, item.surahNumber, item.ayahNumber);
      updated.push(
        audio ? {...item, audioPath: audio.path, durationMs: audio.durationMs} : item,
      );
      if (!mountedRef.current) return;
      setAyahs([...updated, ...res.ayahs.slice(updated.length)]);
    }
  };

  const refreshLibrary = async () => {
    const items = await listLibraryVideos();
    if (mountedRef.current) setLibrary(items);
  };

  const handleEnter = () => {
    setShowSplash(false);
    fetchSelection(settings);
    refreshLibrary();
  };

  const selectSurah = (num: number) => {
    const meta = surahByNumber(num);
    const to = Math.min(meta.ayahCount, 5);
    const next: AyatiSettings = {
      ...settings,
      lastSurahNumber: num,
      fromAyah: 1,
      toAyah: to,
      lastFileName: `ayati_${num}_1_${to}`,
    };
    setSettings(next);
    saveSettings(next);
    setSurahModalOpen(false);
    fetchSelection(next);
  };

  const changeRange = (from: number, to: number) => {
    const meta = surahByNumber(settings.lastSurahNumber);
    const cf = Math.max(1, Math.min(meta.ayahCount, from));
    const ct = Math.max(cf, Math.min(meta.ayahCount, to));
    const next: AyatiSettings = {
      ...settings,
      fromAyah: cf,
      toAyah: ct,
      lastFileName: `ayati_${meta.number}_${cf}_${ct}`,
    };
    setSettings(next);
    saveSettings(next);
    fetchSelection(next);
  };

  const handleExport = async () => {
    if (exporting || ayahs.length === 0) return;
    setExporting(true);
    setExportError(null);
    setLastExportPath(null);

    const res = await runNativeFfmpegExport({
      ayahs,
      surahNameAr: surahByNumber(settings.lastSurahNumber).nameArabic,
      settings,
    });

    if (!mountedRef.current) return;
    setExporting(false);

    if (res.ok) {
      setLastExportPath(res.outputPath);
      refreshLibrary();
    } else {
      setExportError(res.errorAr);
    }
  };

  const shareFile = async (path: string) => {
    try {
      await Share.open({url: `file://${path}`, type: 'video/mp4'});
    } catch {
      // user dismissed share sheet
    }
  };

  const pickMedia = async (mediaType: 'photo' | 'video') => {
    const result = await launchImageLibrary({mediaType, selectionLimit: 1});
    const asset = result.assets?.[0];
    if (asset?.uri) {
      updateSettings({
        backgroundTypeId: mediaType === 'photo' ? 'imported_image' : 'imported_video',
        importedMediaUri: asset.uri,
      });
    }
  };

  const savePreset = () => {
    const preset: StylePreset = {
      id: `preset_${Date.now()}`,
      nameAr: newPresetName.trim() || 'قالب محفوظ',
      fontId: settings.fontId,
      fontSizeSp: settings.fontSizeSp,
      textColorHex: settings.textColorHex,
      verticalPosition: settings.verticalPosition,
      numberStyleId: settings.numberStyleId,
      backgroundTypeId: settings.backgroundTypeId,
      backgroundColorHex: settings.backgroundColorHex,
      artworkId: settings.artworkId,
      tafsirSourceId: settings.tafsirSourceId,
      aspectRatioId: settings.aspectRatioId,
    };
    updateSettings({presets: [preset, ...settings.presets]});
    setNewPresetName('');
  };

  const applyPreset = (p: StylePreset) => {
    const next: AyatiSettings = {
      ...settings,
      fontId: p.fontId,
      fontSizeSp: p.fontSizeSp,
      textColorHex: p.textColorHex,
      verticalPosition: p.verticalPosition,
      numberStyleId: p.numberStyleId,
      backgroundTypeId: p.backgroundTypeId,
      backgroundColorHex: p.backgroundColorHex,
      artworkId: p.artworkId,
      tafsirSourceId: p.tafsirSourceId,
      aspectRatioId: p.aspectRatioId,
    };
    setSettings(next);
    saveSettings(next);
    fetchSelection(next);
  };

  const currentSurah = surahByNumber(settings.lastSurahNumber);
  const currentReciter = reciterById(settings.reciterId);
  const currentFont = fontById(settings.fontId);
  const activeAyah = ayahs[activeIndex];
  const totalDurationMs = ayahs.reduce((sum, a) => sum + (a.durationMs || 0), 0);
  const dims = computeExportDimensions(settings);
  const estimatedBytes = estimateFileSizeBytes(settings, Math.max(totalDurationMs, 10000));
  const artwork = ARTWORKS.find(a => a.id === settings.artworkId) ?? ARTWORKS[0];

  if (showSplash) {
    return (
      <SafeAreaView style={styles.splash}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.bgDark} />
        <Pressable style={styles.splashInner} onPress={handleEnter}>
          <Svg width={116} height={116} viewBox="0 0 116 116">
            <Polygon points="58,10 106,58 58,106 10,58" fill="none" stroke={COLORS.gold} strokeWidth={2.5} />
            <Polygon points="24,24 92,24 92,92 24,92" fill="none" stroke={COLORS.gold} strokeWidth={2.5} />
            <Circle cx={58} cy={58} r={22} fill={COLORS.greenBright} fillOpacity={0.22} />
          </Svg>
          <Text style={styles.splashTitle}>آياتي</Text>
          <Text style={styles.splashDedication}>{DEDICATION_SPLASH}</Text>
          <View style={styles.splashBtn}>
            <Text style={styles.splashBtnText}>اضغط للدخول</Text>
          </View>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.bgDark} />

      {/* Hidden Media3 ExoPlayer audio playback for active ayah */}
      {isPlaying && activeAyah?.audioPath ? (
        <Video
          source={{uri: `file://${activeAyah.audioPath}`}}
          audioOnly
          paused={!isPlaying}
          onEnd={() => {
            if (activeIndex < ayahs.length - 1) {
              setActiveIndex(prev => prev + 1);
            } else {
              setIsPlaying(false);
            }
          }}
          onError={() => setIsPlaying(false)}
          style={styles.hiddenPlayer}
        />
      ) : null}

      <View style={styles.body}>
        {tab === 'editor' && (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.headerRow}>
              <Text style={styles.brand}>آياتي</Text>
              {isOffline && <Text style={styles.offlineBadge}>وضع أوفلاين</Text>}
            </View>

            {/* Synced Preview (never blanks out between ayahs) */}
            <View
              style={[
                styles.previewBox,
                {
                  backgroundColor:
                    settings.backgroundTypeId === 'solid' ? settings.backgroundColorHex : artwork.topColor,
                },
              ]}>
              {settings.backgroundTypeId === 'imported_image' && settings.importedMediaUri && (
                <Image
                  source={{uri: settings.importedMediaUri}}
                  style={StyleSheet.absoluteFill}
                  resizeMode="cover"
                />
              )}
              <View style={styles.previewScrim}>
                <Text style={styles.previewSurahHeader}>سُورَةُ {currentSurah.nameArabic}</Text>
                {activeAyah ? (
                  <View style={styles.previewTextGroup}>
                    <Text
                      style={[
                        styles.previewAyahText,
                        {
                          color: settings.textColorHex,
                          fontFamily: currentFont.fontFamily,
                          fontSize: Math.min(30, Math.max(18, settings.fontSizeSp * 0.56)),
                        },
                      ]}>
                      {settings.numberStyleId === 'brackets'
                        ? `${activeAyah.textUthmani}  ﴿${toArabicDigits(activeAyah.ayahNumber)}﴾`
                        : activeAyah.textUthmani}
                    </Text>

                    {(settings.numberStyleId === 'octagon' || settings.numberStyleId === 'circle') && (
                      <View style={styles.markerWrap}>
                        <OctagonMarker
                          numberText={toArabicDigits(activeAyah.ayahNumber)}
                          color={settings.tafsirColorHex}
                          variant={settings.numberStyleId}
                        />
                      </View>
                    )}

                    {settings.tafsirSourceId !== 'none' && activeAyah.tafsirText ? (
                      <Text style={[styles.previewTafsir, {color: settings.tafsirColorHex}]} numberOfLines={3}>
                        {activeAyah.tafsirText}
                      </Text>
                    ) : null}
                  </View>
                ) : loadingAyahs ? (
                  <ActivityIndicator color={COLORS.gold} />
                ) : (
                  <Text style={styles.errorText}>{errorAr ?? 'اختر سورة للبدء'}</Text>
                )}

                <TouchableOpacity
                  style={styles.playBtn}
                  onPress={() => setIsPlaying(p => !p)}>
                  <Text style={styles.playBtnText}>{isPlaying ? 'إيقاف ❚❚' : 'تشغيل ▶'}</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity style={styles.selectBtn} onPress={() => setSurahModalOpen(true)}>
              <Text style={styles.selectBtnText}>
                السورة: {currentSurah.number}. {currentSurah.nameArabic} ({currentSurah.ayahCount} آية)
              </Text>
            </TouchableOpacity>

            <View style={styles.rowGap}>
              <View style={styles.stepper}>
                <TouchableOpacity onPress={() => changeRange(settings.fromAyah - 1, settings.toAyah)}>
                  <Text style={styles.stepIcon}>−</Text>
                </TouchableOpacity>
                <View style={styles.stepMid}>
                  <Text style={styles.stepLabel}>من آية</Text>
                  <Text style={styles.stepVal}>{settings.fromAyah}</Text>
                </View>
                <TouchableOpacity onPress={() => changeRange(settings.fromAyah + 1, settings.toAyah)}>
                  <Text style={styles.stepIcon}>+</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.stepper}>
                <TouchableOpacity onPress={() => changeRange(settings.fromAyah, settings.toAyah - 1)}>
                  <Text style={styles.stepIcon}>−</Text>
                </TouchableOpacity>
                <View style={styles.stepMid}>
                  <Text style={styles.stepLabel}>إلى آية</Text>
                  <Text style={styles.stepVal}>{settings.toAyah}</Text>
                </View>
                <TouchableOpacity onPress={() => changeRange(settings.fromAyah, settings.toAyah + 1)}>
                  <Text style={styles.stepIcon}>+</Text>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity style={styles.selectBtn} onPress={() => setReciterModalOpen(true)}>
              <Text style={styles.selectBtnText}>
                القارئ: {currentReciter.nameAr} ({currentReciter.styleAr})
              </Text>
            </TouchableOpacity>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {TAFSIR_OPTIONS.map(t => (
                <TouchableOpacity
                  key={t.id}
                  style={[styles.chip, settings.tafsirSourceId === t.id && styles.chipActive]}
                  onPress={() => {
                    const next = {...settings, tafsirSourceId: t.id};
                    setSettings(next);
                    saveSettings(next);
                    fetchSelection(next);
                  }}>
                  <Text style={[styles.chipText, settings.tafsirSourceId === t.id && styles.chipTextActive]}>
                    {t.labelAr}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {ayahs.length > 0 && (
              <Text style={styles.metaLine}>
                الآيات ({ayahs.length}) • المدة الفعلية: {formatDuration(totalDurationMs)}
              </Text>
            )}

            {ayahs.map((a, idx) => (
              <TouchableOpacity
                key={`${a.surahNumber}-${a.ayahNumber}`}
                style={[styles.ayahRow, idx === activeIndex && styles.ayahRowActive]}
                onPress={() => setActiveIndex(idx)}>
                <Text style={styles.ayahRowText}>
                  {a.textUthmani}  ﴿{a.ayahNumber}﴾
                </Text>
              </TouchableOpacity>
            ))}

            <TouchableOpacity style={styles.primaryBtn} onPress={() => setTab('export')}>
              <Text style={styles.primaryBtnText}>الانتقال للتصدير</Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {tab === 'style' && (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <Text style={styles.sectionTitle}>التصميم والخطوط</Text>

            <Text style={styles.label}>الخط العربي (١١ خطاً مفتوح الترخيص)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {FONTS.map(f => (
                <TouchableOpacity
                  key={f.id}
                  style={[styles.chip, settings.fontId === f.id && styles.chipActive]}
                  onPress={() => updateSettings({fontId: f.id})}>
                  <Text style={[styles.chipText, settings.fontId === f.id && styles.chipTextActive]}>
                    {f.displayNameAr}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>لون النص</Text>
            <View style={styles.swatchRow}>
              {TEXT_COLORS.map(hex => (
                <TouchableOpacity
                  key={hex}
                  style={[
                    styles.swatch,
                    {backgroundColor: hex},
                    settings.textColorHex === hex && styles.swatchActive,
                  ]}
                  onPress={() => updateSettings({textColorHex: hex})}
                />
              ))}
            </View>

            <Text style={styles.label}>شكل رقم الآية</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {NUMBER_STYLES.map(ns => (
                <TouchableOpacity
                  key={ns.id}
                  style={[styles.chip, settings.numberStyleId === ns.id && styles.chipActive]}
                  onPress={() => updateSettings({numberStyleId: ns.id})}>
                  <Text style={[styles.chipText, settings.numberStyleId === ns.id && styles.chipTextActive]}>
                    {ns.labelAr}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>الخلفيات الجاهزة</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {ARTWORKS.map(a => (
                <TouchableOpacity
                  key={a.id}
                  style={[
                    styles.chip,
                    settings.backgroundTypeId === 'artwork' && settings.artworkId === a.id && styles.chipActive,
                  ]}
                  onPress={() => updateSettings({backgroundTypeId: 'artwork', artworkId: a.id})}>
                  <Text style={styles.chipText}>{a.labelAr}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>ألوان ثابتة</Text>
            <View style={styles.swatchRow}>
              {SOLID_BACKGROUNDS.map(hex => (
                <TouchableOpacity
                  key={hex}
                  style={[
                    styles.swatchRect,
                    {backgroundColor: hex},
                    settings.backgroundTypeId === 'solid' && settings.backgroundColorHex === hex && styles.swatchActive,
                  ]}
                  onPress={() => updateSettings({backgroundTypeId: 'solid', backgroundColorHex: hex})}
                />
              ))}
            </View>

            <View style={styles.rowGap}>
              <TouchableOpacity style={[styles.selectBtn, styles.flex1]} onPress={() => pickMedia('photo')}>
                <Text style={styles.selectBtnText}>استيراد صورة</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.selectBtn, styles.flex1]} onPress={() => pickMedia('video')}>
                <Text style={styles.selectBtnText}>استيراد فيديو</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>القوالب المحفوظة</Text>
            <View style={styles.rowGap}>
              <TextInput
                style={[styles.input, styles.flex1]}
                placeholder="اسم القالب الجديد"
                placeholderTextColor={COLORS.textSecondary}
                value={newPresetName}
                onChangeText={setNewPresetName}
              />
              <TouchableOpacity style={styles.saveSmallBtn} onPress={savePreset}>
                <Text style={styles.saveSmallBtnText}>حفظ</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {settings.presets.map(p => (
                <TouchableOpacity key={p.id} style={styles.chip} onPress={() => applyPreset(p)}>
                  <Text style={styles.chipText}>{p.nameAr}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </ScrollView>
        )}

        {tab === 'export' && (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <Text style={styles.sectionTitle}>إعدادات التصدير</Text>
            <Text style={styles.label}>أبعاد الفيديو ({dims.width}×{dims.height})</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {ASPECT_RATIOS.map(r => (
                <TouchableOpacity
                  key={r.id}
                  style={[styles.chip, settings.aspectRatioId === r.id && styles.chipActive]}
                  onPress={() => updateSettings({aspectRatioId: r.id})}>
                  <Text style={[styles.chipText, settings.aspectRatioId === r.id && styles.chipTextActive]}>
                    {r.labelAr}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.label}>الدقة</Text>
            <View style={styles.chipRow}>
              {RESOLUTIONS.map(r => (
                <TouchableOpacity
                  key={r.id}
                  style={[styles.chip, settings.resolutionId === r.id && styles.chipActive]}
                  onPress={() => updateSettings({resolutionId: r.id})}>
                  <Text style={[styles.chipText, settings.resolutionId === r.id && styles.chipTextActive]}>
                    {r.labelAr}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>معدل الإطارات</Text>
            <View style={styles.chipRow}>
              {([30, 60] as const).map(fps => (
                <TouchableOpacity
                  key={fps}
                  style={[styles.chip, settings.fps === fps && styles.chipActive]}
                  onPress={() => updateSettings({fps})}>
                  <Text style={[styles.chipText, settings.fps === fps && styles.chipTextActive]}>
                    {fps} fps
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>الجودة</Text>
            <View style={styles.chipRow}>
              {QUALITIES.map(q => (
                <TouchableOpacity
                  key={q.id}
                  style={[styles.chip, settings.qualityId === q.id && styles.chipActive]}
                  onPress={() => updateSettings({qualityId: q.id})}>
                  <Text style={[styles.chipText, settings.qualityId === q.id && styles.chipTextActive]}>
                    {q.labelAr}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={styles.input}
              placeholder="اسم الملف"
              placeholderTextColor={COLORS.textSecondary}
              value={settings.lastFileName}
              onChangeText={t => updateSettings({lastFileName: t})}
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>تصدير بدون صوت</Text>
              <Switch
                value={settings.exportWithoutAudio}
                onValueChange={v => updateSettings({exportWithoutAudio: v})}
                trackColor={{false: COLORS.divider, true: COLORS.greenBright}}
                thumbColor={COLORS.gold}
              />
            </View>

            <Text style={styles.metaLine}>
              الحجم المتوقع: ~{formatBytes(estimatedBytes)} • MP4 (H.264 + AAC + faststart)
            </Text>

            {exporting && <ActivityIndicator color={COLORS.gold} size="large" />}
            {exportError && <Text style={styles.errorText}>{exportError}</Text>}
            {lastExportPath && (
              <TouchableOpacity style={styles.selectBtn} onPress={() => shareFile(lastExportPath)}>
                <Text style={styles.selectBtnText}>تم التصدير! اضغط للمشاركة</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.primaryBtn, (exporting || ayahs.length === 0) && styles.btnDisabled]}
              disabled={exporting || ayahs.length === 0}
              onPress={handleExport}>
              <Text style={styles.primaryBtnText}>
                {exporting ? 'جاري التصدير...' : 'تصدير الفيديو الآن'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {tab === 'library' && (
          <View style={styles.scrollContent}>
            <Text style={styles.sectionTitle}>مكتبة الفيديوهات</Text>
            {library.length === 0 ? (
              <Text style={styles.metaLine}>لا توجد فيديوهات مصدّرة بعد.</Text>
            ) : (
              <FlatList
                data={library}
                keyExtractor={item => item.filePath}
                renderItem={({item}) => (
                  <View style={styles.libRow}>
                    <View style={styles.flex1}>
                      <Text style={styles.libName} numberOfLines={1}>{item.fileName}</Text>
                      <Text style={styles.metaLine}>
                        {formatDuration(item.durationMs)} • {formatBytes(item.sizeBytes)}
                      </Text>
                    </View>
                    <TouchableOpacity onPress={() => shareFile(item.filePath)} style={styles.libAction}>
                      <Text style={{color: COLORS.gold}}>مشاركة</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={async () => {
                        await deleteLibraryVideo(item.filePath);
                        refreshLibrary();
                      }}
                      style={styles.libAction}>
                      <Text style={{color: COLORS.error}}>حذف</Text>
                    </TouchableOpacity>
                  </View>
                )}
              />
            )}
          </View>
        )}

        {tab === 'about' && (
          <ScrollView contentContainerStyle={[styles.scrollContent, {alignItems: 'center'}]}>
            <Text style={styles.splashTitle}>آياتي</Text>
            <Text style={styles.aboutDedication}>{DEDICATION_ABOUT}</Text>
            <View style={styles.divider} />
            <Text style={styles.aboutCredits}>
              {'مصادر البيانات الموثقة:\n' +
                '• نص القرآن العثماني: KFGQPC Uthmani Hafs (api.alquran.cloud)\n' +
                '• التفسير: التفسير الميسر وتفسير الجلالين\n' +
                '• الصوت (ملف لكل آية): EveryAyah.com\n' +
                '• المحرك: FFmpegKit (LGPL v3) + Media3 ExoPlayer\n' +
                '• الخطوط: ١١ خطاً عربياً مفتوح الترخيص (SIL OFL 1.1)'}
            </Text>
          </ScrollView>
        )}
      </View>

      {/* Bottom Tabs */}
      <View style={styles.tabBar}>
        {(
          [
            ['editor', 'إنشاء'],
            ['style', 'التصميم'],
            ['export', 'تصدير'],
            ['library', 'المكتبة'],
            ['about', 'عن التطبيق'],
          ] as [TabKey, string][]
        ).map(([k, label]) => (
          <TouchableOpacity
            key={k}
            style={styles.tabItem}
            onPress={() => {
              setTab(k);
              if (k === 'library') refreshLibrary();
            }}>
            <Text style={[styles.tabText, tab === k && styles.tabTextActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Surah Picker Modal (All 114) */}
      <Modal visible={surahModalOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.sectionTitle}>اختر السورة (١١٤)</Text>
            <FlatList
              data={ALL_SURAHS}
              keyExtractor={s => String(s.number)}
              renderItem={({item}) => (
                <TouchableOpacity style={styles.modalRow} onPress={() => selectSurah(item.number)}>
                  <Text style={styles.modalRowText}>
                    {item.number}. {item.nameArabic} ({item.ayahCount} آية • {item.revelationType})
                  </Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.selectBtn} onPress={() => setSurahModalOpen(false)}>
              <Text style={styles.selectBtnText}>إغلاق</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Reciter Picker Modal */}
      <Modal visible={reciterModalOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <Text style={styles.sectionTitle}>اختر القارئ</Text>
            {RECITERS.map(r => (
              <TouchableOpacity
                key={r.id}
                style={styles.modalRow}
                onPress={() => {
                  const next = {...settings, reciterId: r.id};
                  setSettings(next);
                  saveSettings(next);
                  setReciterModalOpen(false);
                  fetchSelection(next);
                }}>
                <Text style={styles.modalRowText}>
                  {r.nameAr} — {r.styleAr}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.selectBtn} onPress={() => setReciterModalOpen(false)}>
              <Text style={styles.selectBtnText}>إغلاق</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1, backgroundColor: COLORS.bgDark},
  body: {flex: 1},
  flex1: {flex: 1},
  hiddenPlayer: {width: 0, height: 0},
  splash: {flex: 1, backgroundColor: COLORS.bgDark},
  splashInner: {flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28},
  splashTitle: {color: COLORS.gold, fontSize: 42, fontWeight: 'bold', marginTop: 18},
  splashDedication: {color: COLORS.textPrimary, fontSize: 18, textAlign: 'center', lineHeight: 28, marginTop: 14},
  splashBtn: {
    marginTop: 40,
    backgroundColor: COLORS.gold,
    paddingHorizontal: 40,
    paddingVertical: 14,
    borderRadius: 14,
  },
  splashBtnText: {color: '#07130D', fontSize: 16, fontWeight: 'bold'},
  scrollContent: {padding: 14, gap: 12, paddingBottom: 28},
  headerRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  brand: {color: COLORS.gold, fontSize: 22, fontWeight: 'bold'},
  offlineBadge: {
    color: COLORS.greenBright,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    fontSize: 12,
  },
  previewBox: {height: 280, borderRadius: 14, overflow: 'hidden'},
  previewScrim: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.28)',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
  },
  previewSurahHeader: {color: COLORS.goldSoft, fontSize: 14},
  previewTextGroup: {alignItems: 'center', gap: 8},
  previewAyahText: {textAlign: 'center', lineHeight: 36},
  markerWrap: {marginTop: 2},
  previewTafsir: {fontSize: 12, textAlign: 'center', lineHeight: 19},
  playBtn: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.gold,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  playBtnText: {color: '#07130D', fontWeight: 'bold', fontSize: 12},
  selectBtn: {
    borderWidth: 1,
    borderColor: COLORS.divider,
    backgroundColor: COLORS.surfaceDark,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  selectBtnText: {color: COLORS.textPrimary, fontSize: 14},
  rowGap: {flexDirection: 'row', gap: 10, alignItems: 'center'},
  stepper: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceDark,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  stepIcon: {color: COLORS.gold, fontSize: 22, paddingHorizontal: 8},
  stepMid: {alignItems: 'center'},
  stepLabel: {color: COLORS.textSecondary, fontSize: 10},
  stepVal: {color: COLORS.textPrimary, fontSize: 16, fontWeight: 'bold'},
  chipRow: {flexDirection: 'row', gap: 8, paddingVertical: 2},
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surfaceDark,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  chipActive: {backgroundColor: COLORS.greenPrimary, borderColor: COLORS.gold},
  chipText: {color: COLORS.textPrimary, fontSize: 12},
  chipTextActive: {color: COLORS.goldSoft, fontWeight: 'bold'},
  ayahRow: {padding: 10, borderRadius: 10, backgroundColor: COLORS.surfaceDark},
  ayahRowActive: {backgroundColor: 'rgba(31,111,80,0.4)', borderWidth: 1, borderColor: COLORS.gold},
  ayahRowText: {color: COLORS.textPrimary, fontSize: 15, lineHeight: 26, textAlign: 'right'},
  primaryBtn: {
    backgroundColor: COLORS.gold,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  btnDisabled: {opacity: 0.45},
  primaryBtnText: {color: '#07130D', fontSize: 16, fontWeight: 'bold'},
  sectionTitle: {color: COLORS.gold, fontSize: 20, fontWeight: 'bold'},
  label: {color: COLORS.goldSoft, fontSize: 13, marginTop: 4},
  swatchRow: {flexDirection: 'row', flexWrap: 'wrap', gap: 10},
  swatch: {width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: COLORS.divider},
  swatchRect: {width: 32, height: 32, borderRadius: 8, borderWidth: 1, borderColor: COLORS.divider},
  swatchActive: {borderColor: COLORS.gold, borderWidth: 2.5},
  input: {
    backgroundColor: COLORS.surfaceDark,
    borderWidth: 1,
    borderColor: COLORS.divider,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: COLORS.textPrimary,
    textAlign: 'right',
  },
  saveSmallBtn: {
    backgroundColor: COLORS.greenPrimary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
  },
  saveSmallBtnText: {color: COLORS.textPrimary, fontWeight: 'bold'},
  switchRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6},
  switchLabel: {color: COLORS.textPrimary, fontSize: 14},
  metaLine: {color: COLORS.textSecondary, fontSize: 12},
  errorText: {color: COLORS.error, fontSize: 13, textAlign: 'center'},
  libRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceDark,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  libName: {color: COLORS.textPrimary, fontSize: 13},
  libAction: {paddingHorizontal: 8},
  aboutDedication: {color: COLORS.textPrimary, fontSize: 16, textAlign: 'center', lineHeight: 28, marginVertical: 10},
  aboutCredits: {color: COLORS.textSecondary, fontSize: 13, lineHeight: 22, alignSelf: 'stretch'},
  divider: {height: 1, backgroundColor: COLORS.divider, alignSelf: 'stretch', marginVertical: 8},
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceDark,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    paddingVertical: 10,
  },
  tabItem: {flex: 1, alignItems: 'center'},
  tabText: {color: COLORS.textSecondary, fontSize: 12},
  tabTextActive: {color: COLORS.gold, fontWeight: 'bold'},
  modalBackdrop: {flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end'},
  modalSheet: {
    backgroundColor: COLORS.surfaceElevated,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 16,
    maxHeight: '72%',
    gap: 10,
  },
  modalRow: {paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.divider},
  modalRowText: {color: COLORS.textPrimary, fontSize: 14, textAlign: 'right'},
});