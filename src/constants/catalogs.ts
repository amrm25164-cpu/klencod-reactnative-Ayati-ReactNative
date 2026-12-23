import {
  ArtworkPreset,
  AspectRatioId,
  AyahNumberStyleId,
  FontOption,
  QualityId,
  ReciterInfo,
  ResolutionId,
  StylePreset,
  SurahMeta,
  TafsirSourceId,
} from '../types';

export const COLORS = {
  bgDark: '#06130E',
  surfaceDark: '#0D2118',
  surfaceElevated: '#122C20',
  greenPrimary: '#1F6F50',
  greenBright: '#2E9B70',
  gold: '#D4AF37',
  goldSoft: '#E6C96E',
  textPrimary: '#F4F7F5',
  textSecondary: '#A6BDB2',
  divider: '#1B3A2D',
  error: '#E06C6C',
};

// Fixed verbatim dedication strings — never paraphrase
export const DEDICATION_SPLASH = 'صدقة جارية على روح منه وإسراء';
export const DEDICATION_ABOUT =
  'التطبيق ده صدقة جارية على روح أختيّ منه وإسراء. اللهم اغفر لهم وارحمهم واجعل قبورهم روضة من رياض الجنة.';

export const RECITERS: ReciterInfo[] = [
  {id: 'alafasy', nameAr: 'مشاري راشد العفاسي', styleAr: 'مرتل', everyAyahFolder: 'Alafasy_128kbps', bitrateKbps: 128},
  {id: 'husary', nameAr: 'محمود خليل الحصري', styleAr: 'مرتل', everyAyahFolder: 'Husary_128kbps', bitrateKbps: 128},
  {id: 'minshawi', nameAr: 'محمد صديق المنشاوي', styleAr: 'مرتل', everyAyahFolder: 'Minshawi_Murattal_128kbps', bitrateKbps: 128},
  {id: 'abdulbasit', nameAr: 'عبد الباسط عبد الصمد', styleAr: 'مرتل', everyAyahFolder: 'Abdul_Basit_Murattal_192kbps', bitrateKbps: 192},
  {id: 'maher', nameAr: 'ماهر المعيقلي', styleAr: 'مرتل', everyAyahFolder: 'Maher_AlMuaiqly_64kbps', bitrateKbps: 64},
  {id: 'husary_muallim', nameAr: 'محمود خليل الحصري', styleAr: 'معلم', everyAyahFolder: 'Husary_Muallim_128kbps', bitrateKbps: 128},
];

// 11 open-license Arabic fonts (SIL OFL 1.1) — run scripts/fetch_assets.py to download TTFs
export const FONTS: FontOption[] = [
  {id: 'amiri_quran', displayNameAr: 'أميري قرآن', fontFamily: 'AmiriQuran-Regular', fileName: 'AmiriQuran-Regular.ttf', license: 'SIL OFL 1.1'},
  {id: 'amiri', displayNameAr: 'أميري نسخ', fontFamily: 'Amiri-Regular', fileName: 'Amiri-Regular.ttf', license: 'SIL OFL 1.1'},
  {id: 'scheherazade', displayNameAr: 'شهرزاد الجديد', fontFamily: 'ScheherazadeNew-Regular', fileName: 'ScheherazadeNew-Regular.ttf', license: 'SIL OFL 1.1'},
  {id: 'noto_naskh', displayNameAr: 'نوتو نسخ عربي', fontFamily: 'NotoNaskhArabic-Regular', fileName: 'NotoNaskhArabic-Regular.ttf', license: 'SIL OFL 1.1'},
  {id: 'lateef', displayNameAr: 'لطيف', fontFamily: 'Lateef-Regular', fileName: 'Lateef-Regular.ttf', license: 'SIL OFL 1.1'},
  {id: 'harmattan', displayNameAr: 'هارماتان', fontFamily: 'Harmattan-Regular', fileName: 'Harmattan-Regular.ttf', license: 'SIL OFL 1.1'},
  {id: 'reem_kufi', displayNameAr: 'ريم كوفي', fontFamily: 'ReemKufi-Regular', fileName: 'ReemKufi-Regular.ttf', license: 'SIL OFL 1.1'},
  {id: 'cairo', displayNameAr: 'القاهرة', fontFamily: 'Cairo-Regular', fileName: 'Cairo-Regular.ttf', license: 'SIL OFL 1.1'},
  {id: 'tajawal', displayNameAr: 'تجول', fontFamily: 'Tajawal-Regular', fileName: 'Tajawal-Regular.ttf', license: 'SIL OFL 1.1'},
  {id: 'markazi', displayNameAr: 'مركزي', fontFamily: 'MarkaziText-Regular', fileName: 'MarkaziText-Regular.ttf', license: 'SIL OFL 1.1'},
  {id: 'aref_ruqaa', displayNameAr: 'عارف رقعة', fontFamily: 'ArefRuqaa-Regular', fileName: 'ArefRuqaa-Regular.ttf', license: 'SIL OFL 1.1'},
];

export const TEXT_COLORS = ['#F4F7F5', '#D4AF37', '#E6C96E', '#FFFFFF', '#BDE0CE'];
export const SOLID_BACKGROUNDS = ['#06130E', '#0A0F14', '#14110A', '#0B1F19', '#1A1423', '#000000', '#1E293B', '#2B1D14'];

export const ARTWORKS: ArtworkPreset[] = [
  {id: 'emerald_arch', labelAr: 'محراب زمردي', topColor: '#0A2419', bottomColor: '#030B08', accentColor: '#D4AF37'},
  {id: 'night_gold', labelAr: 'ليل وذهب', topColor: '#121821', bottomColor: '#05070A', accentColor: '#E6C96E'},
  {id: 'desert_dusk', labelAr: 'غسق صحراوي', topColor: '#1F1811', bottomColor: '#0B0805', accentColor: '#D4A373'},
  {id: 'deep_teal', labelAr: 'أزرق مخضر', topColor: '#092327', bottomColor: '#030B0C', accentColor: '#7FD1B9'},
];

export const TAFSIR_OPTIONS: {id: TafsirSourceId; labelAr: string; apiEdition: string | null}[] = [
  {id: 'none', labelAr: 'بدون تفسير', apiEdition: null},
  {id: 'muyassar', labelAr: 'التفسير الميسر', apiEdition: 'ar.muyassar'},
  {id: 'jalalayn', labelAr: 'تفسير الجلالين', apiEdition: 'ar.jalalayn'},
];

export const NUMBER_STYLES: {id: AyahNumberStyleId; labelAr: string}[] = [
  {id: 'octagon', labelAr: 'علامة المصحف المثمنة'},
  {id: 'brackets', labelAr: 'أقواس مزخرفة ﴿١﴾'},
  {id: 'circle', labelAr: 'دائرة بسيطة'},
  {id: 'none', labelAr: 'بدون رقم'},
];

export const ASPECT_RATIOS: {id: AspectRatioId; labelAr: string}[] = [
  {id: '9:16', labelAr: '٩:١٦ (ريلز / تيك توك)'},
  {id: '16:9', labelAr: '١٦:٩ (يوتيوب)'},
  {id: '1:1', labelAr: '١:١ (مربع)'},
  {id: '4:5', labelAr: '٤:٥ (بوست)'},
  {id: 'custom', labelAr: 'مخصص'},
];

export const RESOLUTIONS: {id: ResolutionId; labelAr: string}[] = [
  {id: '720', labelAr: '720p (سريع)'},
  {id: '1080', labelAr: '1080p (موصى به)'},
  {id: '1440', labelAr: '1440p (فائق)'},
];

export const QUALITIES: {id: QualityId; labelAr: string}[] = [
  {id: 'high', labelAr: 'عالية'},
  {id: 'medium', labelAr: 'متوسطة'},
  {id: 'light', labelAr: 'خفيفة'},
];

export const DEFAULT_PRESETS: StylePreset[] = [
  {
    id: 'classic_green_gold',
    nameAr: 'كلاسيك أخضر وذهبي',
    fontId: 'amiri_quran',
    fontSizeSp: 42,
    textColorHex: '#F4F7F5',
    verticalPosition: 0.48,
    numberStyleId: 'octagon',
    backgroundTypeId: 'artwork',
    backgroundColorHex: '#06130E',
    artworkId: 'emerald_arch',
    tafsirSourceId: 'muyassar',
    aspectRatioId: '9:16',
  },
  {
    id: 'minimal_black',
    nameAr: 'هادئ أسود',
    fontId: 'scheherazade',
    fontSizeSp: 40,
    textColorHex: '#FFFFFF',
    verticalPosition: 0.5,
    numberStyleId: 'brackets',
    backgroundTypeId: 'solid',
    backgroundColorHex: '#000000',
    artworkId: 'night_gold',
    tafsirSourceId: 'none',
    aspectRatioId: '9:16',
  },
];

export const ALL_SURAHS: SurahMeta[] = [
  {number: 1, nameArabic: 'الفاتحة', ayahCount: 7, revelationType: 'مكية'},
  {number: 2, nameArabic: 'البقرة', ayahCount: 286, revelationType: 'مدنية'},
  {number: 3, nameArabic: 'آل عمران', ayahCount: 200, revelationType: 'مدنية'},
  {number: 4, nameArabic: 'النساء', ayahCount: 176, revelationType: 'مدنية'},
  {number: 5, nameArabic: 'المائدة', ayahCount: 120, revelationType: 'مدنية'},
  {number: 6, nameArabic: 'الأنعام', ayahCount: 165, revelationType: 'مكية'},
  {number: 7, nameArabic: 'الأعراف', ayahCount: 206, revelationType: 'مكية'},
  {number: 8, nameArabic: 'الأنفال', ayahCount: 75, revelationType: 'مدنية'},
  {number: 9, nameArabic: 'التوبة', ayahCount: 129, revelationType: 'مدنية'},
  {number: 10, nameArabic: 'يونس', ayahCount: 109, revelationType: 'مكية'},
  {number: 11, nameArabic: 'هود', ayahCount: 123, revelationType: 'مكية'},
  {number: 12, nameArabic: 'يوسف', ayahCount: 111, revelationType: 'مكية'},
  {number: 13, nameArabic: 'الرعد', ayahCount: 43, revelationType: 'مدنية'},
  {number: 14, nameArabic: 'إبراهيم', ayahCount: 52, revelationType: 'مكية'},
  {number: 15, nameArabic: 'الحجر', ayahCount: 99, revelationType: 'مكية'},
  {number: 16, nameArabic: 'النحل', ayahCount: 128, revelationType: 'مكية'},
  {number: 17, nameArabic: 'الإسراء', ayahCount: 111, revelationType: 'مكية'},
  {number: 18, nameArabic: 'الكهف', ayahCount: 110, revelationType: 'مكية'},
  {number: 19, nameArabic: 'مريم', ayahCount: 98, revelationType: 'مكية'},
  {number: 20, nameArabic: 'طه', ayahCount: 135, revelationType: 'مكية'},
  {number: 21, nameArabic: 'الأنبياء', ayahCount: 112, revelationType: 'مكية'},
  {number: 22, nameArabic: 'الحج', ayahCount: 78, revelationType: 'مدنية'},
  {number: 23, nameArabic: 'المؤمنون', ayahCount: 118, revelationType: 'مكية'},
  {number: 24, nameArabic: 'النور', ayahCount: 64, revelationType: 'مدنية'},
  {number: 25, nameArabic: 'الفرقان', ayahCount: 77, revelationType: 'مكية'},
  {number: 26, nameArabic: 'الشعراء', ayahCount: 227, revelationType: 'مكية'},
  {number: 27, nameArabic: 'النمل', ayahCount: 93, revelationType: 'مكية'},
  {number: 28, nameArabic: 'القصص', ayahCount: 88, revelationType: 'مكية'},
  {number: 29, nameArabic: 'العنكبوت', ayahCount: 69, revelationType: 'مكية'},
  {number: 30, nameArabic: 'الروم', ayahCount: 60, revelationType: 'مكية'},
  {number: 31, nameArabic: 'لقمان', ayahCount: 34, revelationType: 'مكية'},
  {number: 32, nameArabic: 'السجدة', ayahCount: 30, revelationType: 'مكية'},
  {number: 33, nameArabic: 'الأحزاب', ayahCount: 73, revelationType: 'مدنية'},
  {number: 34, nameArabic: 'سبأ', ayahCount: 54, revelationType: 'مكية'},
  {number: 35, nameArabic: 'فاطر', ayahCount: 45, revelationType: 'مكية'},
  {number: 36, nameArabic: 'يس', ayahCount: 83, revelationType: 'مكية'},
  {number: 37, nameArabic: 'الصافات', ayahCount: 182, revelationType: 'مكية'},
  {number: 38, nameArabic: 'ص', ayahCount: 88, revelationType: 'مكية'},
  {number: 39, nameArabic: 'الزمر', ayahCount: 75, revelationType: 'مكية'},
  {number: 40, nameArabic: 'غافر', ayahCount: 85, revelationType: 'مكية'},
  {number: 41, nameArabic: 'فصلت', ayahCount: 54, revelationType: 'مكية'},
  {number: 42, nameArabic: 'الشورى', ayahCount: 53, revelationType: 'مكية'},
  {number: 43, nameArabic: 'الزخرف', ayahCount: 89, revelationType: 'مكية'},
  {number: 44, nameArabic: 'الدخان', ayahCount: 59, revelationType: 'مكية'},
  {number: 45, nameArabic: 'الجاثية', ayahCount: 37, revelationType: 'مكية'},
  {number: 46, nameArabic: 'الأحقاف', ayahCount: 35, revelationType: 'مكية'},
  {number: 47, nameArabic: 'محمد', ayahCount: 38, revelationType: 'مدنية'},
  {number: 48, nameArabic: 'الفتح', ayahCount: 29, revelationType: 'مدنية'},
  {number: 49, nameArabic: 'الحجرات', ayahCount: 18, revelationType: 'مدنية'},
  {number: 50, nameArabic: 'ق', ayahCount: 45, revelationType: 'مكية'},
  {number: 51, nameArabic: 'الذاريات', ayahCount: 60, revelationType: 'مكية'},
  {number: 52, nameArabic: 'الطور', ayahCount: 49, revelationType: 'مكية'},
  {number: 53, nameArabic: 'النجم', ayahCount: 62, revelationType: 'مكية'},
  {number: 54, nameArabic: 'القمر', ayahCount: 55, revelationType: 'مكية'},
  {number: 55, nameArabic: 'الرحمن', ayahCount: 78, revelationType: 'مدنية'},
  {number: 56, nameArabic: 'الواقعة', ayahCount: 96, revelationType: 'مكية'},
  {number: 57, nameArabic: 'الحديد', ayahCount: 29, revelationType: 'مدنية'},
  {number: 58, nameArabic: 'المجادلة', ayahCount: 22, revelationType: 'مدنية'},
  {number: 59, nameArabic: 'الحشر', ayahCount: 24, revelationType: 'مدنية'},
  {number: 60, nameArabic: 'الممتحنة', ayahCount: 13, revelationType: 'مدنية'},
  {number: 61, nameArabic: 'الصف', ayahCount: 14, revelationType: 'مدنية'},
  {number: 62, nameArabic: 'الجمعة', ayahCount: 11, revelationType: 'مدنية'},
  {number: 63, nameArabic: 'المنافقون', ayahCount: 11, revelationType: 'مدنية'},
  {number: 64, nameArabic: 'التغابن', ayahCount: 18, revelationType: 'مدنية'},
  {number: 65, nameArabic: 'الطلاق', ayahCount: 12, revelationType: 'مدنية'},
  {number: 66, nameArabic: 'التحريم', ayahCount: 12, revelationType: 'مدنية'},
  {number: 67, nameArabic: 'الملك', ayahCount: 30, revelationType: 'مكية'},
  {number: 68, nameArabic: 'القلم', ayahCount: 52, revelationType: 'مكية'},
  {number: 69, nameArabic: 'الحاقة', ayahCount: 52, revelationType: 'مكية'},
  {number: 70, nameArabic: 'المعارج', ayahCount: 44, revelationType: 'مكية'},
  {number: 71, nameArabic: 'نوح', ayahCount: 28, revelationType: 'مكية'},
  {number: 72, nameArabic: 'الجن', ayahCount: 28, revelationType: 'مكية'},
  {number: 73, nameArabic: 'المزمل', ayahCount: 20, revelationType: 'مكية'},
  {number: 74, nameArabic: 'المدثر', ayahCount: 56, revelationType: 'مكية'},
  {number: 75, nameArabic: 'القيامة', ayahCount: 40, revelationType: 'مكية'},
  {number: 76, nameArabic: 'الإنسان', ayahCount: 31, revelationType: 'مدنية'},
  {number: 77, nameArabic: 'المرسلات', ayahCount: 50, revelationType: 'مكية'},
  {number: 78, nameArabic: 'النبأ', ayahCount: 40, revelationType: 'مكية'},
  {number: 79, nameArabic: 'النازعات', ayahCount: 46, revelationType: 'مكية'},
  {number: 80, nameArabic: 'عبس', ayahCount: 42, revelationType: 'مكية'},
  {number: 81, nameArabic: 'التكوير', ayahCount: 29, revelationType: 'مكية'},
  {number: 82, nameArabic: 'الانفطار', ayahCount: 19, revelationType: 'مكية'},
  {number: 83, nameArabic: 'المطففين', ayahCount: 36, revelationType: 'مكية'},
  {number: 84, nameArabic: 'الانشقاق', ayahCount: 25, revelationType: 'مكية'},
  {number: 85, nameArabic: 'البروج', ayahCount: 22, revelationType: 'مكية'},
  {number: 86, nameArabic: 'الطارق', ayahCount: 17, revelationType: 'مكية'},
  {number: 87, nameArabic: 'الأعلى', ayahCount: 19, revelationType: 'مكية'},
  {number: 88, nameArabic: 'الغاشية', ayahCount: 26, revelationType: 'مكية'},
  {number: 89, nameArabic: 'الفجر', ayahCount: 30, revelationType: 'مكية'},
  {number: 90, nameArabic: 'البلد', ayahCount: 20, revelationType: 'مكية'},
  {number: 91, nameArabic: 'الشمس', ayahCount: 15, revelationType: 'مكية'},
  {number: 92, nameArabic: 'الليل', ayahCount: 21, revelationType: 'مكية'},
  {number: 93, nameArabic: 'الضحى', ayahCount: 11, revelationType: 'مكية'},
  {number: 94, nameArabic: 'الشرح', ayahCount: 8, revelationType: 'مكية'},
  {number: 95, nameArabic: 'التين', ayahCount: 8, revelationType: 'مكية'},
  {number: 96, nameArabic: 'العلق', ayahCount: 19, revelationType: 'مكية'},
  {number: 97, nameArabic: 'القدر', ayahCount: 5, revelationType: 'مكية'},
  {number: 98, nameArabic: 'البينة', ayahCount: 8, revelationType: 'مدنية'},
  {number: 99, nameArabic: 'الزلزلة', ayahCount: 8, revelationType: 'مدنية'},
  {number: 100, nameArabic: 'العاديات', ayahCount: 11, revelationType: 'مكية'},
  {number: 101, nameArabic: 'القارعة', ayahCount: 11, revelationType: 'مكية'},
  {number: 102, nameArabic: 'التكاثر', ayahCount: 8, revelationType: 'مكية'},
  {number: 103, nameArabic: 'العصر', ayahCount: 3, revelationType: 'مكية'},
  {number: 104, nameArabic: 'الهمزة', ayahCount: 9, revelationType: 'مكية'},
  {number: 105, nameArabic: 'الفيل', ayahCount: 5, revelationType: 'مكية'},
  {number: 106, nameArabic: 'قريش', ayahCount: 4, revelationType: 'مكية'},
  {number: 107, nameArabic: 'الماعون', ayahCount: 7, revelationType: 'مكية'},
  {number: 108, nameArabic: 'الكوثر', ayahCount: 3, revelationType: 'مكية'},
  {number: 109, nameArabic: 'الكافرون', ayahCount: 6, revelationType: 'مكية'},
  {number: 110, nameArabic: 'النصر', ayahCount: 3, revelationType: 'مدنية'},
  {number: 111, nameArabic: 'المسد', ayahCount: 5, revelationType: 'مكية'},
  {number: 112, nameArabic: 'الإخلاص', ayahCount: 4, revelationType: 'مكية'},
  {number: 113, nameArabic: 'الفلق', ayahCount: 5, revelationType: 'مكية'},
  {number: 114, nameArabic: 'الناس', ayahCount: 6, revelationType: 'مكية'},
];

export const surahByNumber = (n: number): SurahMeta =>
  ALL_SURAHS.find(s => s.number === n) ?? ALL_SURAHS[ALL_SURAHS.length - 1];

export const reciterById = (id: string): ReciterInfo =>
  RECITERS.find(r => r.id === id) ?? RECITERS[0];

export const fontById = (id: string): FontOption =>
  FONTS.find(f => f.id === id) ?? FONTS[0];

export const toArabicDigits = (n: number): string =>
  n
    .toString()
    .replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
