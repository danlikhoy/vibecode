<div align="center">

<img src="docs/banner.png" alt="VibeCode — вайбкодинг на смартфоне" width="100%" />

# VibeCode

**Вайбкодинг на смартфоне: ИИ-агент пишет код, превью обновляется на лету.**

[![Скачать APK](https://img.shields.io/github/v/release/danlikhoy/vibecode?label=%D0%A1%D0%BA%D0%B0%D1%87%D0%B0%D1%82%D1%8C%20APK&logo=android&logoColor=white&color=007AFF&style=for-the-badge)](https://github.com/danlikhoy/vibecode/releases/latest)
[![Поддержать на Boosty](https://img.shields.io/badge/Boosty-%D0%BF%D0%BE%D0%B4%D0%B4%D0%B5%D1%80%D0%B6%D0%B0%D1%82%D1%8C-F15F2C?style=for-the-badge)](https://boosty.to/danlikhoy)

![Платформа Android](https://img.shields.io/badge/%D0%BF%D0%BB%D0%B0%D1%82%D1%84%D0%BE%D1%80%D0%BC%D0%B0-Android-3DDC84?logo=android&logoColor=white)
![React Native и Expo](https://img.shields.io/badge/React%20Native-Expo-000020?logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
[![Лицензия MIT](https://img.shields.io/badge/%D0%BB%D0%B8%D1%86%D0%B5%D0%BD%D0%B7%D0%B8%D1%8F-MIT-blue.svg)](LICENSE)
![Интерфейс: русский и английский](https://img.shields.io/badge/%D0%B8%D0%BD%D1%82%D0%B5%D1%80%D1%84%D0%B5%D0%B9%D1%81-%D1%80%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%B9%20%7C%20%D0%B0%D0%BD%D0%B3%D0%BB%D0%B8%D0%B9%D1%81%D0%BA%D0%B8%D0%B9-5E5CE6)

[**Скачать**](#-скачать-apk) · [**Возможности**](#-возможности) · [**Авторы**](#-авторы-и-как-создавался-проект) · [**Запуск**](#-локальный-запуск-и-сборка)

</div>

---

## 📲 Скачать APK

<div align="center">

### [⬇️ Скачать VibeCode.apk — последний релиз](https://github.com/danlikhoy/vibecode/releases/latest)

</div>

1. Откройте [страницу релиза](https://github.com/danlikhoy/vibecode/releases/latest) на телефоне и скачайте файл **`VibeCode.apk`**.
2. Откройте скачанный файл. Если Android попросит, разрешите установку из этого источника (*Настройки → Безопасность → Установка неизвестных приложений*).
3. Нажмите **«Установить»** и запустите VibeCode. Приложение бесплатное, регистрация не нужна.

> Проверить целостность файла можно по контрольной сумме SHA-256 из описания релиза.

## ✨ Возможности

VibeCode переносит на экран телефона привычный цикл работы: попросил агента → получил правки → посмотрел результат. Внутри — виртуальный проект, команды агента, которые действительно правят файлы, показ изменений и живое превью.

| | |
| --- | --- |
| 🪟 **Дизайн в духе Apple iOS 26** | Стеклянные панели в стиле «жидкого стекла» и по принципам Apple для интерфейсов; светлая и тёмная темы, адаптация под разные экраны. |
| 💬 **Агент** | Чат с ИИ-агентом: режимы «Агент» и «План», быстрые команды (`/fix`, `/style`, `/add`, `/refactor`, `/plan`), выбор файла через `@`, контрольные точки и откат изменений. |
| 👁 **Превью** | Живое превью проекта (HTML/CSS/JS) с консолью. Ошибку можно отправить агенту кнопкой «Починить агентом». |
| 📁 **Файлы** | Дерево файлов, подсветка синтаксиса, просмотр кода и изменений, в том числе на весь экран. |
| ⚙️ **Настройки** | Провайдеры и ключи (ключи хранятся в защищённом хранилище устройства), язык, тема. |
| 🤖 **8 ИИ-провайдеров** | **Алиса AI** (Yandex Cloud), DeepSeek Free, OpenRouter, Claude, OpenAI, Gemini, Groq — и любой сервис с совместимым с OpenAI интерфейсом по своему адресу. |
| 🧪 **Офлайн-демо** | Песочница без ключа: те же инструменты работают прямо на устройстве, поэтому все экраны доступны сразу. |
| 🧭 **Знакомство с приложением** | 4 коротких шага при первом запуске. |
| 🌍 **Русский и английский** | Интерфейс полностью переведён на оба языка: при первом запуске язык берётся с устройства, потом его можно переключить в настройках. |

## 🧩 Как это устроено

```text
src/app         маршруты Expo Router (4 вкладки)
src/screens     Агент · Превью · Файлы · Настройки
src/lib         файловая система, сравнение версий, инструменты, провайдеры, превью, демо-агент
src/data        стартовые проекты и палитры
src/storage     локальное хранилище проекта и защищённое хранение ключей
src/i18n        тексты интерфейса на русском и английском
android/        нативный проект Android (Gradle)
docs/           баннер и скрипт его генерации
```

## 👥 Авторы и как создавался проект

> **✨ Автор — вайбкодер Даниил Лихой (`danlikhoy`).**
> **🤖 Код написан через Grok.**

- 👤 **Автор:** вайбкодер Даниил Лихой — [GitHub](https://github.com/danlikhoy)
- 🤖 **Код:** написан через Grok

### 💛 Поддержать автора

Приложение полностью бесплатное, а пожертвование — добровольное. Если VibeCode вам полезен, поддержать проекты автора можно на Boosty: **https://boosty.to/danlikhoy**

[![Поддержать на Boosty](https://img.shields.io/badge/%D0%BF%D0%BE%D0%B4%D0%B4%D0%B5%D1%80%D0%B6%D0%B0%D1%82%D1%8C-%D0%BD%D0%B0%20Boosty-F15F2C?style=for-the-badge)](https://boosty.to/danlikhoy)

## 🛠 Локальный запуск и сборка

Нужны Node.js и npm.

```bash
git clone https://github.com/danlikhoy/vibecode.git
cd vibecode
npm install
npx expo start        # откройте приложение в Expo Go, отсканировав QR-код
```

Проверки:

```bash
npm test              # модульные тесты (vitest)
npm run typecheck     # проверка типов (tsc --noEmit)
```

Сборка на Android (нужны JDK и Android SDK):

```bash
npm run android                                  # expo run:android — запуск на устройстве или эмуляторе
cd android && ./gradlew assembleRelease          # APK появится в android/app/build/outputs/apk/release/
```

Если своя подпись релиза не настроена (путь к файлу с параметрами подписи задаётся через `-PvibecodeSigningProps=/путь` или переменную окружения `VIBECODE_SIGNING_PROPS`), релизная сборка подписывается отладочным ключом — для личного использования этого достаточно.

## 📄 Лицензия

[MIT](LICENSE) © 2026 Даниил Лихой (Daniil Likhoy)
