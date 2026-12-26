export const en = {
  tabs: {
    home: 'Home',
    expenses: 'Expenses',
    clients: 'Clients',
    creations: 'Creations',
    reports: 'Reports',
  },
  common: {
    add: 'Add',
    back: 'Back',
    cancel: 'Cancel',
    close: 'Close',
    clear: 'Clear',
    save: 'Save',
    saved: 'Saved',
    loading: 'One moment…',
    retry: 'Try again',
    currency: 'MAD',
    chooseDate: 'Choose a date',
    previousMonth: 'Previous month',
    nextMonth: 'Next month',
    today: 'Today',
  },
  home: {
    welcome: 'Welcome',
    welcomeName: 'Welcome, {{name}}',
    todayExpenses: 'Spent today',
    monthExpenses: 'This month',
    activeOrders: 'Orders in progress',
    readyOrders: 'Ready to deliver',
    quickActions: 'What would you like to do?',
  },
  actions: {
    addExpense: 'Add an expense',
    addClient: 'Add a client',
    addCreation: 'Add a creation',
    viewOrders: 'View orders',
  },
  expenses: {
    title: 'My expenses',
    emptyTitle: 'No expenses yet',
    emptyText: 'Everything you buy will be listed here, with the total.',
  },
  clients: {
    title: 'My clients',
    emptyTitle: 'No clients yet',
    emptyText: 'Your clients and their measurements will be kept here.',
  },
  creations: {
    title: 'My creations',
    emptyTitle: 'No creations yet',
    emptyText: 'Photos of everything you sew will be collected here.',
  },
  reports: {
    title: 'My reports',
    emptyTitle: 'Nothing to show yet',
    emptyText: 'Your totals will appear here once you record expenses and orders.',
  },
  orders: {
    title: 'My orders',
    emptyTitle: 'No orders yet',
    emptyText: 'Your clients’ orders and delivery dates will be listed here.',
  },
  comingSoon: {
    title: 'Coming soon',
    text: 'This page is still being sewn. It will arrive in a coming update.',
  },
  settings: {
    title: 'Settings',
    language: 'Language',
    languageChanged: 'Language changed',
    yourName: 'Your name',
    yourNameHint: 'Shown on the home page',
    components: 'Design components',
  },
  errors: {
    nameTooLong: 'This name is too long',
    saveFailed: 'It was not saved. Please try again.',
    loadFailed: 'This could not be loaded.',
    startFailed: 'The app could not open your notebook. Your data has not been deleted.',
  },
  demo: {
    search: 'Search',
    confirmTitle: 'Delete this?',
    confirmText: 'You will not be able to get it back.',
    confirm: 'Yes, delete',
  },
  dates: {
    months: [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ],
    weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    weekdaysShort: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
    full: '{{weekday}}, {{month}} {{day}}, {{year}}',
  },
};

/** Every other language must have exactly these keys, or TypeScript fails. */
export type Translation = typeof en;
