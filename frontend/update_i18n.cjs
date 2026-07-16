const fs = require('fs');

const i18nPath = '/home/smh01/StudioProjects/ProtonVPN-Next-Desktop/frontend/src/i18n.js';
let content = fs.readFileSync(i18nPath, 'utf8');

const newStrings = {
    en: {
        "settings_split_tunneling_desc": "Route specific apps or IPs outside VPN",
        "settings_st_mode": "Routing Mode",
        "st_mode_exclude": "Exclude",
        "st_mode_exclude_desc": "Selected items will bypass the VPN",
        "st_mode_include": "Include",
        "st_mode_include_desc": "Only selected items will use the VPN",
        "settings_excluded_apps": "Excluded Apps",
        "settings_included_apps": "Included Apps",
        "settings_excluded_ips": "Excluded IPs",
        "settings_included_ips": "Included IPs",
        "settings_excluded_domains": "Excluded Domains",
        "settings_included_domains": "Included Domains",
        "st_apps_selected": "{0} selected",
        "st_ips_selected": "{0} selected",
        "st_domains_selected": "{0} selected",
        "st_show_system_apps": "Show System Apps",
        "st_search_apps_hint": "Search apps...",
        "st_selected_apps_header": "SELECTED ({0})",
        "st_available_apps_header": "AVAILABLE ({0})",
        "st_add_ip_desc": "ADD IP/SUBNET",
        "st_ip_hint": "e.g. 192.168.1.0/24",
        "st_invalid_ip_error": "Invalid IP address or CIDR",
        "st_no_ips_added": "No IPs added yet",
        "st_remove_ip_desc": "Remove IP",
        "st_add_domain_desc": "ADD DOMAIN",
        "st_domain_hint": "e.g. google.com",
        "st_invalid_domain_error": "Invalid domain name",
        "st_no_domains_added": "No domains added yet",
        "st_remove_domain_desc": "Remove domain",
        "st_enabled_subtitle": "Split tunneling is active",
        "st_disabled_subtitle": "All traffic uses VPN",
        "st_add_app_path_desc": "ADD APP BY PATH",
        "st_app_path_hint": "e.g. /usr/bin/curl",
        "st_invalid_app_error": "Invalid path"
    },
    ru: {
        "settings_split_tunneling_desc": "Маршрутизировать приложения или IP вне VPN",
        "settings_st_mode": "Режим маршрутизации",
        "st_mode_exclude": "Исключить",
        "st_mode_exclude_desc": "Выбранные элементы не будут использовать VPN",
        "st_mode_include": "Включить",
        "st_mode_include_desc": "Только выбранные элементы будут использовать VPN",
        "settings_excluded_apps": "Исключенные приложения",
        "settings_included_apps": "Включенные приложения",
        "settings_excluded_ips": "Исключенные IP",
        "settings_included_ips": "Включенные IP",
        "settings_excluded_domains": "Исключенные домены",
        "settings_included_domains": "Включенные домены",
        "st_apps_selected": "Выбрано: {0}",
        "st_ips_selected": "Выбрано: {0}",
        "st_domains_selected": "Выбрано: {0}",
        "st_show_system_apps": "Системные",
        "st_search_apps_hint": "Поиск приложений...",
        "st_selected_apps_header": "ВЫБРАННЫЕ ({0})",
        "st_available_apps_header": "ДОСТУПНЫЕ ({0})",
        "st_add_ip_desc": "ДОБАВИТЬ IP/ПОДСЕТЬ",
        "st_ip_hint": "напр. 192.168.1.0/24",
        "st_invalid_ip_error": "Неверный IP-адрес",
        "st_no_ips_added": "IP еще не добавлены",
        "st_remove_ip_desc": "Удалить IP",
        "st_add_domain_desc": "ДОБАВИТЬ ДОМЕН",
        "st_domain_hint": "напр. google.com",
        "st_invalid_domain_error": "Неверное имя домена",
        "st_no_domains_added": "Домены еще не добавлены",
        "st_remove_domain_desc": "Удалить домен",
        "st_enabled_subtitle": "Раздельное туннелирование активно",
        "st_disabled_subtitle": "Весь трафик идет через VPN",
        "st_add_app_path_desc": "ДОБАВИТЬ ПУТЬ К ПРИЛОЖЕНИЮ",
        "st_app_path_hint": "напр. /usr/bin/curl",
        "st_invalid_app_error": "Неверный путь"
    }
};

const allLangs = ['be', 'uk', 'fa'];
for (const lang of allLangs) {
    newStrings[lang] = { ...newStrings.en };
}

for (const [lang, strings] of Object.entries(newStrings)) {
    const langRegex = new RegExp(`("${lang}"\\s*:\\s*\\{)`);
    const injected = Object.entries(strings).map(([k, v]) => `\n        "${k}": "${v}",`).join('');
    content = content.replace(langRegex, `$1${injected}`);
}

fs.writeFileSync(i18nPath, content, 'utf8');
console.log("Updated i18n.js successfully.");
