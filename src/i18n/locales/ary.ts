import type { Translation } from './en';

/** Moroccan Darija, in the words used at home rather than Standard Arabic. */
export const ary: Translation = {
  tabs: {
    home: 'البداية',
    expenses: 'المصروف',
    clients: 'الكليانات',
    creations: 'خدمتي',
    reports: 'الحساب',
  },
  common: {
    add: 'زيدي',
    back: 'رجعي',
    cancel: 'لا، خليه',
    close: 'سدّي',
    clear: 'مسحي',
    save: 'سجلي',
    saved: 'تسجل',
    loading: 'صبري شوية…',
    retry: 'عاودي جربي',
    currency: 'درهم',
    chooseDate: 'ختاري النهار',
    previousMonth: 'الشهر اللي فات',
    nextMonth: 'الشهر الجاي',
    today: 'اليوم',
  },
  home: {
    welcome: 'مرحبا بيك',
    welcomeName: 'مرحبا {{name}}',
    todayExpenses: 'شحال صرفتي اليوم',
    monthExpenses: 'هاد الشهر',
    activeOrders: 'كوموندات خدامة فيهم',
    readyOrders: 'واجدين للتسليم',
    quickActions: 'شنو بغيتي ديري؟',
  },
  actions: {
    addExpense: 'زيدي مصروف',
    addClient: 'زيدي كليانة',
    addCreation: 'زيدي خياطة',
    viewOrders: 'شوفي الكوموندات',
  },
  expenses: {
    title: 'المصروف ديالي',
    emptyTitle: 'مازال ما كاين حتى مصروف',
    emptyText: 'هنا غادي تلقاي كل حاجة شريتيها وشحال صرفتي.',
  },
  clients: {
    title: 'الكليانات ديالي',
    emptyTitle: 'مازال ما كاينة حتى كليانة',
    emptyText: 'هنا غادي يبقاو الكليانات والعبار ديالهم.',
  },
  creations: {
    title: 'الخدمة ديالي',
    emptyTitle: 'مازال ما كاين والو هنا',
    emptyText: 'هنا غادي يتجمعو تصاور كل حاجة خيطتيها.',
  },
  reports: {
    title: 'الحساب ديالي',
    emptyTitle: 'مازال ما كاين ما يبان',
    emptyText: 'ملي تسجلي المصروف والكوموندات، غادي يبان الحساب هنا.',
  },
  orders: {
    title: 'الكوموندات ديالي',
    emptyTitle: 'مازال ما كاينة حتى كوموند',
    emptyText: 'هنا غادي تلقاي الكوموندات وإمتى خاصهم يتسلمو.',
  },
  comingSoon: {
    title: 'قريب إن شاء الله',
    text: 'هاد الصفحة مازال كتتخيط. غادي تجي فالتحديث الجاي.',
  },
  settings: {
    title: 'الإعدادات',
    language: 'اللغة',
    languageChanged: 'تبدلات اللغة',
    yourName: 'سميتك',
    yourNameHint: 'غادي تبان فالصفحة اللولة',
    components: 'قطع الديزاين',
  },
  errors: {
    nameTooLong: 'هاد السمية طويلة بزاف',
    saveFailed: 'ما تسجلش. عاودي جربي.',
    loadFailed: 'ما قدرناش نجيبو المعلومات.',
    startFailed: 'ما قدرناش نحلو الكناش ديالك. المعلومات ديالك ما تمسحوش.',
  },
  demo: {
    search: 'قلبي',
    confirmTitle: 'بغيتي تمسحيه؟',
    confirmText: 'إلا مسحتيه ما غاديش يرجع.',
    confirm: 'إيه، مسحيه',
  },
  dates: {
    months: [
      'يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو',
      'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر',
    ],
    weekdays: ['الحد', 'التنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'],
    weekdaysShort: ['حد', 'تني', 'تلا', 'أرب', 'خمي', 'جمع', 'سبت'],
    full: '{{weekday}} {{day}} {{month}} {{year}}',
  },
};
