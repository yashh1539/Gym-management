/**
 * Internationalization strings — English with Hinglish microcopy.
 * All user-facing text lives here so Hindi can be added later.
 */
const en = {
  // App
  appName: 'Gym Manager',

  // Nav
  navHome: 'Home',
  navMembers: 'Members',
  navRenewals: 'Renewals',
  navMore: 'More',

  // Auth
  loginTitle: 'Sign In',
  loginUserId: 'User ID',
  loginPin: 'PIN',
  loginSubmit: 'Sign In',
  loginError: 'Invalid credentials. Please try again.',
  loginLocked: 'Account locked. Try again in 15 minutes.',
  sessionExpired: 'Session expired. Please sign in again.',

  // Home / Dashboard
  homeGreeting: (name: string) => `Hey ${name} 👋`,
  homeLastUpdated: (time: string) => `Last updated ${time}`,
  homeActive: 'Active',
  homeExpiring: 'Expiring Soon',
  homeExpired: 'Expired',
  homePending: 'Pending Payment',
  homeCollectedToday: 'Collected Today',
  homeCollectedMonth: 'This Month',

  // Members
  membersTitle: 'Members',
  membersSearch: 'Search name or phone...',
  membersEmpty: 'Koi member nahi hai abhi. Pehla member add karo! 💪',
  membersEmptyFiltered: 'Koi match nahi mila. Filter change karo ya naya member add karo.',
  membersAdd: 'Add Member',
  memberFilterAll: 'All',
  memberFilterActive: 'Active',
  memberFilterExpiring: 'Expiring',
  memberFilterExpired: 'Expired',
  memberFilterPending: 'Pending',
  memberFilterNoPhone: 'No Phone',

  // Member Form
  memberName: 'Full Name',
  memberPhone: 'Phone Number',
  memberPhoneOptional: 'Phone (optional)',
  memberPlan: 'Plan',
  memberFee: 'Fee (₹)',
  memberStartDate: 'Start Date',
  memberPaidNow: 'Paid Now?',
  memberPaymentMode: 'Payment Mode',
  memberConsent: 'Member agrees to receive WhatsApp membership updates',
  memberSave: 'Save Member',
  memberSaving: 'Saving...',
  memberCreated: 'Member added successfully! 🎉',
  memberUpdated: 'Member updated.',

  // Duplicate phone
  duplicatePhoneTitle: 'Phone Already Exists',
  duplicatePhoneMessage: (name: string) => `This phone number is already registered to ${name}.`,
  duplicatePhoneOpen: 'Open Existing Member',
  duplicatePhoneDifferent: 'This is a different person',

  // Member Profile
  profileCall: 'Call',
  profileWhatsApp: 'WhatsApp',
  profileEdit: 'Edit',
  profileRecordPayment: 'Record Payment',
  profileArchive: 'Archive',
  profilePaymentHistory: 'Payment History',
  profileNoPayments: 'No payments recorded yet.',
  profileConsentActive: 'WhatsApp updates: Opted in',
  profileConsentInactive: 'WhatsApp updates: Not opted in',
  profileWithdrawConsent: 'Withdraw Consent',

  // Payment
  paymentAmount: 'Amount (₹)',
  paymentMode: 'Mode',
  paymentCash: 'Cash',
  paymentUPI: 'UPI',
  paymentConfirm: 'Confirm Payment',
  paymentConfirming: 'Processing...',
  paymentSuccess: 'Payment recorded! ✅',
  paymentNewExpiry: (date: string) => `New expiry: ${date}`,
  paymentShareWhatsApp: 'Share via WhatsApp',

  // Renewals
  renewalsTitle: 'Renewals Due',
  renewalsEmpty: 'Sab badhiya hai! Kisi ka renewal due nahi hai abhi. 🙌',
  renewalsToday: 'Due Today',
  renewalsNext3: 'Next 3 Days',
  renewalsNext7: 'Next 7 Days',
  renewalsRecentlyExpired: 'Recently Expired',

  // Reports
  reportsTitle: 'Reports',
  reportsTotalMembers: 'Total Members',
  reportsMonthlyCollections: 'Monthly Collections',
  reportsPlanMix: 'Plan Mix',

  // Settings
  settingsTitle: 'Settings',
  settingsGymName: 'Gym Name',
  settingsReminderDays: 'Reminder Days (before expiry)',
  settingsStaffList: 'Staff Management',
  settingsAddStaff: 'Add Staff',
  settingsResetPin: 'Reset PIN',
  settingsDisableStaff: 'Disable',
  settingsLogoutAll: 'Logout All Devices',
  settingsLogoutAllConfirm: 'Are you sure? All users will need to sign in again.',
  settingsTheme: 'Theme',
  settingsThemeLight: 'Light',
  settingsThemeDark: 'Dark',
  settingsThemeSystem: 'System',
  settingsInstallApp: 'Install App',
  settingsVersion: 'Version',

  // Status
  statusActive: 'Active',
  statusExpiring: 'Expiring',
  statusExpired: 'Expired',
  statusPaid: 'Paid',
  statusPending: 'Pending',

  // General
  loading: 'Loading...',
  error: 'Something went wrong',
  retry: 'Retry',
  cancel: 'Cancel',
  confirm: 'Confirm',
  save: 'Save',
  delete: 'Delete',
  logout: 'Logout',
  offline: 'You are offline. Changes cannot be saved right now.',
  pullToRefresh: 'Pull to refresh',
  newVersionAvailable: 'New version available',
  refresh: 'Refresh',

  // Plans
  planMonthly: 'Monthly',
  planQuarterly: 'Quarterly',
  planHalfYearly: 'Half-yearly',
  planYearly: 'Yearly',

  // Relative time
  expiresIn: (days: number) => days === 0 ? 'Expires today' : days === 1 ? 'Expires tomorrow' : `Expires in ${days} days`,
  expiredAgo: (days: number) => days === 0 ? 'Expired today' : days === 1 ? 'Expired yesterday' : `Expired ${days} days ago`,
} as const;

export type I18nStrings = typeof en;
export default en;
