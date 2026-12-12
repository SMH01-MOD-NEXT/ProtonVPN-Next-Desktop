/**
 * Text shown by the Electron main process before the UI is up (startup and
 * backend failure dialogs). The renderer has its own translations in
 * frontend/src/i18n.js; keep the language list in step with it.
 */
const STRINGS = {
  en: {
    backend_failure_title: 'ProtonVPN-Next: VPN service error',
    backend_crashed: 'The VPN service stopped unexpectedly (exit code {0}).',
    backend_start_failed: 'Could not start the VPN service: {0}\nPath: {1}',
    backend_failure_detail: 'Last output:\n{0}\n\nLog file: {1}',
    backend_failure_detail_no_output: 'Log file: {0}',
  },
  ru: {
    backend_failure_title: 'ProtonVPN-Next: ошибка VPN-службы',
    backend_crashed: 'VPN-служба неожиданно завершилась (код выхода {0}).',
    backend_start_failed: 'Не удалось запустить VPN-службу: {0}\nПуть: {1}',
    backend_failure_detail: 'Последний вывод:\n{0}\n\nЖурнал: {1}',
    backend_failure_detail_no_output: 'Журнал: {0}',
  },
  be: {
    backend_failure_title: 'ProtonVPN-Next: памылка VPN-службы',
    backend_crashed: 'VPN-служба нечакана спынілася (код выхаду {0}).',
    backend_start_failed: 'Не ўдалося запусціць VPN-службу: {0}\nШлях: {1}',
    backend_failure_detail: 'Апошні вывад:\n{0}\n\nЖурнал: {1}',
    backend_failure_detail_no_output: 'Журнал: {0}',
  },
  uk: {
    backend_failure_title: 'ProtonVPN-Next: помилка VPN-служби',
    backend_crashed: 'VPN-служба несподівано завершилася (код виходу {0}).',
    backend_start_failed: 'Не вдалося запустити VPN-службу: {0}\nШлях: {1}',
    backend_failure_detail: 'Останній вивід:\n{0}\n\nЖурнал: {1}',
    backend_failure_detail_no_output: 'Журнал: {0}',
  },
  fa: {
    backend_failure_title: 'ProtonVPN-Next: خطای سرویس VPN',
    backend_crashed: 'سرویس VPN به‌طور غیرمنتظره متوقف شد (کد خروج {0}).',
    backend_start_failed: 'راه‌اندازی سرویس VPN ممکن نشد: {0}\nمسیر: {1}',
    backend_failure_detail: 'آخرین خروجی:\n{0}\n\nفایل گزارش: {1}',
    backend_failure_detail_no_output: 'فایل گزارش: {0}',
  },
  kk: {
    backend_failure_title: 'ProtonVPN-Next: VPN қызметінің қатесі',
    backend_crashed: 'VPN қызметі күтпеген жерден тоқтады (шығу коды {0}).',
    backend_start_failed: 'VPN қызметін іске қосу мүмкін болмады: {0}\nЖол: {1}',
    backend_failure_detail: 'Соңғы шығыс:\n{0}\n\nЖурнал файлы: {1}',
    backend_failure_detail_no_output: 'Журнал файлы: {0}',
  },
  zh: {
    backend_failure_title: 'ProtonVPN-Next：VPN 服务错误',
    backend_crashed: 'VPN 服务意外停止（退出代码 {0}）。',
    backend_start_failed: '无法启动 VPN 服务：{0}\n路径：{1}',
    backend_failure_detail: '最后输出：\n{0}\n\n日志文件：{1}',
    backend_failure_detail_no_output: '日志文件：{0}',
  },
};

/** Language code for an Electron locale such as "ru-RU" or "zh-CN"; English if unsupported. */
function pickLanguage(locale) {
  const lang = String(locale || '').toLowerCase().split(/[-_]/)[0];
  return Object.prototype.hasOwnProperty.call(STRINGS, lang) ? lang : 'en';
}

/** Translated text for key, with {0}, {1}, ... replaced by args. */
function t(locale, key, ...args) {
  const text = STRINGS[pickLanguage(locale)][key] ?? STRINGS.en[key] ?? key;
  return text.replace(/\{(\d+)\}/g, (match, index) => (args[index] !== undefined ? String(args[index]) : match));
}

module.exports = { STRINGS, pickLanguage, t };
