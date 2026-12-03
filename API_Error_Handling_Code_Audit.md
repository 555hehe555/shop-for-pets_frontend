# Аудит: Unified API Error Handling (shop-for-pets_frontend)

- **Проєкт:** `D:\github\shop-for-pets\shop-for-pets_frontend`
- **Гілка:** `main`, HEAD `53c4523`, зміни задачі — у робочому дереві (не закомічені, 28 файлів у `git diff --stat`, 587 insertions / 288 deletions; нові файли `src/utils/apiError.ts`, `src/utils/apiError.test.ts`).
- **Режим:** незалежний read-only аудит. Жоден файл проєкту не змінено.
- **Дата:** 2026-12-03

---

## 1. Executive Summary

Централізований механізм обробки API-помилок **справді існує** (`src/utils/apiError.ts`), він добре спроєктований на рівні моделі даних (`ApiError` з `kind`/`status`/`code`/`detail`/`fieldErrors`/`cause`) і коректно закриває низку складних кейсів: тіло відповіді читається рівно один раз, HTTP-статус зберігається навіть для порожнього/не-JSON/malformed body, HTML не витікає в UI, вкладені та DRF-формати частково нормалізуються. Юніт-тести (20) проходять і покривають більшість перелічених у завданні сценаріїв.

Однак **реалізація не є уніфікованою de facto**:

1. `catalogApi.ts` у 4 функціях досі має власну перевірку `if (!response.ok) throw new Error(...)` **перед** викликом `parseApiResponse` (рядки 62–64, 72–74, 82–84, 95–97). Через це деталі товару/брендів/категорій/видів втрачають `ApiError`, статус і `detail`. Наслідок-регрес: перевірка `isApiError(error) && error.isStatus(404)` у `ProductDetailsPage.tsx:22` **ніколи не спрацьовує**, тобто 404 товару не веде на `NotFoundPage`, а UI показує «Непередбачена помилка» без статусу. Це прямий функціональний дефект, а не косметика.
2. Field errors реально доходять до користувача **лише у двох формах** (`LoginForm`, `RegistrationForm`). Для решти мутацій (`createPet`, `updatePet`, `updateUser`, кошик) `getApiErrorMessage()` повертає `message`, який для 400/422 **не містить** текстів полів — користувач бачить «Некоректний запит. Перевірте введені дані.» замість «name: Це поле обов'язкове.».
3. Стани помилки відсутні для `usePets` / `useFavouriteItems` / `useGetMe`: помилка виглядає як порожній стан («У вас поки немає домашніх улюбленців») без retry.
4. Логіка 401/refresh не інтегрована з новим механізмом: `authFetch` на невдалому refresh кидає `new Error("faill refresh")` у чергу, а подію `auth:sync` диспетчерить **до** видалення токенів (`authFetch.ts:75` vs `77–78`), через що `AuthContext` залишається «авторизованим» із мертвим токеном.
5. Документація (`AI_WORKLOG.md:160`) стверджує, що «усі API-модулі переведено на `parseApiResponse`; прибрано дублювання `if (!response.ok) throw new Error(...)`». Для `catalogApi` це **неправда**.

**Загальна оцінка: 6.1 / 10.** Механізм як бібліотека — вище середнього (7.5+), інтеграція в застосунок — посередня. Початкові критерії приймання виконані частково (див. §11).

---

## 2. Загальна оцінка реалізації

**Що зроблено добре:**

- `ApiError` — не «ще один клас-обгортка», а робоча модель: `kind` розрізняє `http`/`network`/`parse`/`unexpected`, збережено `cause` (через `Error` options), є `isStatus`, `hasFieldErrors`, `getFieldError(s)`.
- `createApiErrorFromResponse` читає `response.text()` один раз і далі працює з рядком — повторного читання body немає ніде, крім `authFetch.ts:64` (`refreshResponse.json()`), де body свідомо не передається в загальний парсер.
- Статус не втрачається при порожньому/не-JSON/malformed body (`apiError.ts:289–357`).
- HTML не показується користувачу (`looksLikeMarkup`, `apiError.ts` ~268) — перевірено тестом.
- `parseApiResponse` коректно обробляє 204/205 і не-JSON успішну відповідь.
- `normalizeApiError` не перетворює все на один `Error`: `TypeError` → `network`, `SyntaxError` → `parse`, `AbortError`/`TimeoutError` → окремі гілки зі `cause`.
- `authError.ts` акуратно розділяє field-level та form-level помилки і мапить назви бекенд-полів на поля форм (`password → pass/pass1`), не дублюючи повідомлення в toast і формі (`LoginForm.tsx:62–70`).
- `InfoState` отримав опційні пропси; наявні виклики не зламані, деталі приховані за `Collapse` з `aria-expanded`/`aria-controls`.

**Що зроблено погано / недроблено:**

- Уніфікація не доведена до кінця: `catalogApi` — 4 обходи; `authFetch` — власна, несумісна модель помилок.
- Field errors — «функція для двох форм», а не системна можливість.
- Документація випереджає код (див. §1.5) — це самостійна проблема довіри до артефактів.
- Низка евристик парсера створює хибні спрацювання (будь-який невідомий ключ верхнього рівня стає «помилкою поля»).
- Порожня успішна відповідь 200 трактується як `undefined` для будь-якого `T` — тиха втрата даних.

---

## 3. Таблиця оцінок за критеріями

| № | Критерій | Оцінка | Обґрунтування (1 рядок) |
|---|----------|--------|--------------------------|
| 1 | Архітектура | **6 / 10** | Єдиний модуль є, але 4 ендпоінти каталогу його обходять, а 401/refresh живе окремо. |
| 2 | Типізація | **7 / 10** | Строгі типи, майже без `any`; мінуси — `undefined as T`, `data.access` з `any` у `authFetch`, `onError: (error: Error)`. |
| 3 | Надійність обробки помилок | **6 / 10** | Body одноразово, статуси збережено; але каталог втрачає статус, порожній 200 → `undefined`, abort показується як помилка. |
| 4 | Обробка field errors | **5 / 10** | Парсинг і мапінг працюють для auth; у решті UI тексти полів не показуються; вкладені поля сплощуються. |
| 5 | Інтеграція з API-модулями | **6 / 10** | 4 з 5 модулів — повністю; `catalogApi` — частково, з дублюванням і втратою типізації. |
| 6 | Інтеграція з UI | **5 / 10** | Список/деталі/кошик — добре; 404 товару недосяжний, профіль/тварини/обране — без станів помилки, фільтри — без деталей. |
| 7 | Тестове покриття | **7 / 10** | 20 тестів покривають майже весь чекліст для `apiError.ts`; немає тестів на `authError`, модулі API, порожній 200, abort, майбутні регресії. |
| 8 | Підтримуваність | **7 / 10** | Гарні назви, JSDoc, передбачувана структура; мінуси — мертві пропси `InfoState`, дубльований `formatFieldErrors`, захардкожені укр. рядки в утиліті. |
| | **Середня** | **6.1 / 10** | |

---

## 4. Виявлені проблеми з посиланнями на файли та рядки

### Critical

Не виявлено проблем, які б робили застосунок непрацездатним або призводили до втрати даних користувача.

### Major

**M-1. `catalogApi` обходить централізований обробник (4 місця).**
`src/features/catalog/api/catalogApi.ts:62–64`, `72–74`, `82–84`, `95–97`:

```ts
const response = await fetch(`${BASE_URL}/products/${id}`);
if (!response.ok) {
  throw new Error(`Не вдалося завантажити товар з id ${id}`);
}
return parseApiResponse<Product>(response, "Не вдалося завантажити товар");
```

Наслідки:
- `error` у React Query — звичайний `Error`, без `status`, `detail`, `code`, `fieldErrors`;
- `normalizeApiError` класифікує його як `unexpected`;
- `ProductDetailsPage.tsx:22` (`isApiError(error) && error.isStatus(404)`) **ніколи не істинний** → 404 товару рендерить `InfoState` «Непередбачена помилка / Технічна причина» замість `NotFoundPage`;
- бренди/категорії/види у фільтрах не мають ні статусу, ні деталей;
- пряме порушення заявленої уніфікації та суперечність з `AI_WORKLOG.md:160`.

**M-2. Field errors не доходять до користувача поза auth-формами.**
`src/utils/apiError.ts:461–466`:

```ts
export function getApiErrorMessage(error, fallbackMessage?) {
  return normalizeApiError(error, fallbackMessage).message;
}
```

Для DRF-відповіді `{ "name": ["Це поле обов'язкове."] }` `parseErrorPayload` покладе текст **лише** у `fieldErrors`, а `message` стане `STATUS_MESSAGES[400]` = «Некоректний запит. Перевірте введені дані.».
Споживачі: `useProfileMutations.ts:17,35`, `useAuthMutations.ts:46` (оновлення профілю), `useCartMutations.ts:22,41,60`, `useFavouriteMutations.ts:21,25`. Тобто в `PetModal` користувач не дізнається, **яке саме** поле невалідне.

**M-3. `usePets` / `useFavouriteItems` / `useGetMe` не мають станів помилки.**
- `ProfilePet.tsx:18` — деструктуровано лише `data`; при помилці `pets = []` і рендериться «У вас поки немає домашніх улюбленців» (`:147`) — помилка маскується під порожній стан, retry відсутній.
- `ProfileUser.tsx:27` (`useGetMe`), `:50` (`useFavouriteItems`) — те саме: порожні поля/порожній список без пояснення.
- `ProfilePet.tsx:33–41` — `fetchSpecies()` викликається напряму (повз React Query) і його помилка ковтається (`catch { setSpeciesData([]) }`), через що селект виду тварини мовчки порожній.

**M-4. 401/refresh не інтегровано з `ApiError`, стан сесії неузгоджений.**
`src/features/auth/api/authFetch.ts:74–78`:

```ts
processQueue(new Error("faill refresh"));
window.dispatchEvent(new Event("auth:sync"));   // ← до видалення токенів
localStorage.removeItem("access");
localStorage.removeItem("refresh");
```

- Подія `auth:sync` надсилається **раніше**, ніж токени видалено; `AuthContext` (`syncTokens`) у цей момент читає ще живі токени → `isAuthenticated` лишається `true` з недійсним токеном, `ProtectedRoute` не редіректить, користувач отримує серію 401.
- У чергу потрапляє голий `Error`, а не `ApiError` — тобто навіть усередині auth-шару модель помилок не єдина. Очевидна друкарська помилка в тексті (`"faill refresh"`).
- У `catch` (мережевий збій refresh) токени взагалі не очищаються → повторні спроби з тим самим мертвим токеном.
- Глобального обробника 401 (окрім refresh-черги) немає: `App.tsx` не має `ErrorBoundary`, `QueryClient` не має `QueryCache.onError` на 401.

*Примітка: `authFetch.ts` не змінювався в межах цієї задачі, але критерій «Чи коректно обробляються 401 та 403 / Чи не порушено наявну логіку авторизації» вимагає зафіксувати це як частину інтеграції.*

**M-5. Документація суперечить коду.**
`AI_WORKLOG.md:160` — «Усі API-модулі … переведено на `parseApiResponse`; прибрано дублювання `if (!response.ok) throw new Error(...)`». Фактично `catalogApi.ts` містить 4 такі перевірки. `AI_WORKLOG.md:156` описує 20 тестів — це правда; але твердження про повну уніфікацію хибне.

### Minor

**m-1. Порожня успішна відповідь (200/2xx) повертає `undefined as T`.**
`src/utils/apiError.ts:388–391`. Для `GET /users/me/` з порожнім тілом матимемо `data === undefined` без помилки; `ProfileUser` покаже порожні поля, `ProductsList` — «Товари не знайдено» (`data?.results ?? []`). Краще — `parse`-помилка для тих ендпоінтів, де тіло очікується.

**m-2. Будь-який невідомий ключ верхнього рівня стає field error.**
`apiError.ts:249` (`readEntries(payload, true)`) + `:237–241`. Для не-DRF форматів (`{ "status": "error", "path": "/api/x", "timestamp": ... }`) у `fieldErrors` з'являться `path`/`timestamp`, а повідомлення стане англомовним `"error"`-рядком. У `InfoState` це виглядає як «Поля з помилками: path: /api/…».

**m-3. Вкладені field errors сплощуються.**
`{ "pet": { "name": ["required"] } }` → `fieldErrors.pet = ["required"]` (втрата шляху `pet.name`). Для DRF з nested serializers це реальний сценарій.

**m-4. Довжина обмежується лише для plain text.**
`limitText` (`apiError.ts:331`) не застосовується до `detail` з JSON — бекенд може віддати кількакілобайтний текст, який потрапить у toast.

**m-5. `AbortError` показується як помилка.**
`normalizeApiError` → `kind: "unexpected"`, «Запит скасовано.»; при скасуванні запиту (навігація, зміна фільтрів) це може виринати в UI.

**m-6. Технічна причина (`cause.message`) виводиться в UI.**
`InfoState.tsx:98` — «Технічна причина». Stack trace не показується (добре), але текст на кшталт «Cannot read properties of undefined» — це внутрішня деталь; для продакшн-збірки її варто вимикати (`import.meta.env.DEV`).

**m-7. `translateAuthMessage` — точковий словник.**
`authError.ts:15–47`. Будь-яке інше повідомлення DRF лишається англійським у україномовному UI (наприклад «Ensure this field has no more than 150 characters.»).

**m-8. Мертвий API-контракт `InfoState`.**
Пропси `details`, `detailRows`, `actions`, `hideNavigation` (`InfoState.tsx`) не використовуються ніде в проєкті (перевірено grep). Це зайва абстракція, додана «на майбутнє» в межах задачі.

**m-9. Дублювання форматування field errors.**
`formatFieldErrors` існує у `InfoState.tsx` і `authError.ts` з різними форматами («field: msg; …» vs «Ім'я поля: msg»). Одна функція з різними label-мапами була б DRY.

**m-10. `console.log` у `ProductFilters.tsx:55`.**
Наявний і на `HEAD` (`HEAD:60`), тобто не внесений цією задачею, але ESLint дає єдине попередження, а `AGENTS.md` прямо забороняє `console.log`. Файл змінювався в межах задачі — момент був зручний прибрати.

**m-11. Форми логіну/реєстрації досі англійською.**
`LoginForm.tsx` («Login», «Username», «Password»), `RegistrationForm.tsx` — поза межами задачі, але при заявленій українізації повідомлень виглядає неузгоджено.

**m-12. `ProductDetails` дублює той самий запит.**
`ProductDetailsPage.tsx:18` і `ProductDetails.tsx` обидва викликають `useProductById` (дедуплікація React Query рятує, але відповідальність за стан помилки розмита між двома компонентами).

---

## 5. Аналіз архітектури

**Єдиний механізм?** Формально — так: `src/utils/apiError.ts` є єдиним місцем створення помилок, і всі 5 API-модулів його імпортують. Фактично — ні: 4 функції `catalogApi` повертають `Error` зі своїм текстом, а `authFetch` має власну модель (`FailedQueueType.reject: (error: Error) => void`).

**Типізований `ApiError`?** Так, і зроблено коректно: `readonly` поля, `cause` через нативний `Error` options, дискримінатор `kind`, відсутність `any`. `isApiError` — справжній type guard (`instanceof`), а не структурна перевірка. Це правильний вибір: структурна перевірка ламалася б при серіалізації/дублюванні бандла.

**Дублювання між API-модулями?** Мінімальне: патерн `const response = await fetch(...); return parseApiResponse<T>(response, "…")` повторюється, але це прийнятний рівень (KISS); жодного модуля з власним парсингом body немає. Виняток — `catalogApi` з подвійною перевіркою статусу (і `parseApiResponse`, і власний `if`).

**Відповідність архітектурі проєкту?** Так: утиліта в `src/utils/`, без нових залежностей, без зміни контрактів `src/types/api`, без SCSS, імпорти через `@/`. `src/features/auth/utils/authError.ts` лишається feature-specific — це правильна межа.

**Зайві абстракції?** `createApiErrorFromResponse` експортовано окремо від `parseApiResponse`, хоча використовується лише тестами (усі модулі кличуть `parseApiResponse`). Це виправдано для тестованості. Натомість `ParseApiResponseOptions.translateMessage` — вузькоспеціалізований хук, що існує заради однієї auth-локалізації; `getApiFieldErrors` експортовано, але ніде не використовується. Пропси `InfoState` — див. m-8.

**Висновок:** архітектурно це правильний шар, але з двома «дірками» (каталог, auth-шар) і кількома недовикористаними точками розширення. 6/10.

---

## 6. Аналіз типізації

| Аспект | Стан |
|--------|------|
| `unknown` у публічних API | Добре: `error: unknown` у `normalizeApiError`, `isApiError`, `getApiErrorMessage`, `CartContext.error`. |
| `any` | Практично відсутній. Єдине реальне місце — `authFetch.ts:64–65`: `const data = await refreshResponse.json();` (`any`), далі `localStorage.setItem("access", data.access)`. Ризик низький (той самий бекенд, той самий контракт), але тип `TokenObtainPair` уже згенеровано й міг бути використаний. |
| Type assertions | Дві: `undefined as T` (`apiError.ts:373`, `:390`) і `JSON.parse(rawBody) as T` (`:398`). Перші — небезпечніші: вони приховують розбіжність між «порожньо» і «дані» (m-1). Друге — неминуче без runtime-валідації; ризик прийнятний, оскільки типи генеруються з OpenAPI. |
| Безпечність приведень | `isRecord` (не-масив, не-null) використано правильно; `toStringList` рекурсивний і безпечний; `Array.isArray` перевіряється до ітерації. |
| Неточні типи | `onError: (error: Error) => void` у мутаціях (`useCartMutations.ts:21` та ін.) — React Query v5 за замовчуванням типізує `Error`, тому `ApiError` проходить, але тип звужений до базового: властивості `status`/`fieldErrors` доступні лише через `getApiErrorMessage`. Краще `(error: unknown)` + явна нормалізація. |
| `FieldErrors` | `Record<string, string[]>` — правильно; `ApiFieldErrors` експортовано як публічний тип. |
| `erasableSyntaxOnly` | Дотримано: немає enum, parameter properties. |

**Оцінка: 7/10.** Основні втрати — `as T` на порожньому тілі та `any` у refresh-потоці.

---

## 7. Аналіз обробки HTTP та JSON

| Сценарій | Поведінка | Оцінка |
|----------|-----------|--------|
| 2xx + JSON | `JSON.parse` → `T` | ✅ |
| 204/205 | `undefined` | ✅ (є тест) |
| 2xx + порожнє тіло | `undefined as T` | ⚠️ m-1 |
| 2xx + не-JSON | `ApiError(kind: "parse", status: 200)` | ✅ (є тест) |
| 2xx + HTML (SPA fallback) | `parse` error, без витоку розмітки | ✅ |
| 4xx/5xx + JSON `{detail}` | `detail` → `message`, статус збережено | ✅ |
| 4xx + DRF field errors | у `fieldErrors`, `message` = статусний текст | ✅ (але UI не показує, M-2) |
| 4xx + `non_field_errors` | у `detail` | ✅ |
| 4xx + вкладені `errors`/`field_errors`/`violations` | розгортаються | ✅ |
| 4xx + масив `{field, message}` | мапиться у field errors | ✅ |
| 4xx + порожнє тіло | статусний текст | ✅ |
| 4xx + malformed JSON | статусний текст, статус збережено | ✅ |
| 4xx + plain text | `limitText` (до 200 символів) | ✅ |
| 4xx + HTML | не показується | ✅ |
| Network (`TypeError`) | `kind: "network"`, окреме повідомлення | ✅ |
| Abort / Timeout | окремі гілки | ⚠️ abort показується як помилка (m-5); таймауту як такого немає — гілка `TimeoutError` ніколи не спрацює, бо `AbortSignal.timeout` ніде не використовується |
| Unexpected exception | `kind: "unexpected"`, `cause` збережено | ✅ |
| Втрата початкової причини | немає: `cause` передається наскрізь (крім `createApiErrorFromResponse` при збої `response.text()` — там `cause` теж є) | ✅ |
| Повторне читання body | немає (лише `authFetch` читає refresh-body, яке не перетинається) | ✅ |
| 401 | статус збережено, але немає глобальної реакції (M-4) | ⚠️ |
| 403 | статусний текст «У вас немає доступу…» | ✅ |
| 4xx без відомого статусу (напр. 413) | `fallbackMessage` → generic | ✅ |

**Окремо про «перетворення різних типів на один `Error`»:** у самому `apiError.ts` цього немає — типи розрізняються. Але `catalogApi` (M-1) і `authFetch` (M-4) саме це й роблять, повертаючи голі `Error` назовні. Тобто проблема не в моделі, а в двох місцях, які її не використовують.

**Порядок вибору повідомлення** (`apiError.ts:342–349`): `translatedDetail ?? STATUS_MESSAGES[status] ?? fallbackMessage ?? GENERIC`. Наслідок: `fallbackMessage`, який передають усі модулі («Не вдалося завантажити кошик»), фактично використовується лише для невідомих статусів — для 400/401/403/404/500 він ігнорується. Це не баг, але 24 виклики `parseApiResponse` з індивідуальним текстом створюють хибне враження кастомізації.

**Оцінка: 6/10.**

---

## 8. Аналіз field errors і UI

**Чи можуть форми отримувати помилки конкретних полів?** Так, але лише дві:

- `authError.getAuthFieldErrors` (`authError.ts:78–106`) мапить `password → pass` (login) / `pass1` (registration), фільтрує поля, яких немає у формі, і нормалізує тексти.
- `LoginForm.tsx:62–70` / `RegistrationForm.tsx:71–79`: якщо є field errors — вони під полями, а `detail` (загальна частина) — у `role="alert"`; якщо ні — toast. **Дублювання немає**, це зроблено коректно.

**Де break:**

- Pet-форми та профіль не показують field errors взагалі (M-2), бо отримують лише `message`.
- `getApiFieldErrors` експортовано, але жодного споживача.
- `InfoState` показує field errors сирими (`field: msg`), без людських лейблів — суперечить підходу `authError.FIELD_LABELS`.

**Загальні помилки:** у `ProductsList`, `ProductDetails`, `CartOverview` — через `InfoState` з деталями; в мутаціях — toast з `getApiErrorMessage`. Дублювання toast+форма не виявлено. Однак `ProductsList.tsx:76` передає `message={error?.message}`, а `InfoState` ховає `detail`, якщо він збігається з `message` — логіка коректна, але тендітна (порівняння рядків замість явного прапорця).

**401/403:**
- 403 — статусний текст, прийнятно.
- 401 — див. M-4: після невдалого refresh сесія не скидається коректно, редіректу на `/login` немає, користувач бачить помилку «Потрібна авторизація» всередині сторінки, яка вважається захищеною.
- 401 від `/accounts/login/` обробляється окремо (`authError.ts:118–124`) і дає людське «Неправильний логін або пароль» — це добре. Але повідомлення для реєстрації («Реєстрація виконана, але автоматичний вхід не вдався…») стверджує факт успіху на підставі 401 від логіну — логічно крихко.

**Залишки старої системи:** `catalogApi` (4 місця) і `authFetch` — єдині. Більше `try/catch` з ручним форматуванням немає; усі `catch` у компонентах — «error toast handled by mutation onError» (свідомо).

**Оцінка: 5/10.**

---

## 9. Результати тестування

### Запущені перевірки (фактичні результати)

| Команда | Результат |
|---------|-----------|
| `npm test` (`node --test`) | **20 tests, 20 pass, 0 fail**, ~205 ms |
| `npx tsc -b` | **exit 0**, без виводу |
| `npx eslint .` | **exit 0**, 0 errors, 1 warning (`no-console`, `ProductFilters.tsx:55`) |
| `npm run build` | не запускався (аудит read-only; `tsc -b` + `vite build` не потрібні для оцінки, і build пише артефакти в `dist/`) |

### Покриття чекліста завдання

| Сценарій | Покрито | Тест |
|----------|---------|------|
| 400 з field errors | ✅ | «HTTP 400 with DRF field errors» |
| 400 з `detail` | ✅ | «HTTP 400 with explicit detail is used as message» |
| 401 | ✅ | «HTTP 401 keeps detail, code and non_field_errors» |
| 403 | ✅ | «HTTP 403 without backend message falls back to the status text» |
| 404 | ✅ | «HTTP 404 with plain text body», «parseApiResponse throws…» |
| 422 | ✅ | два тести (nested errors, RFC-стиль violations) |
| 500 | ✅ | «HTTP 500 with HTML body does not leak markup» |
| malformed JSON (помилка) | ✅ | «malformed JSON body preserves the HTTP status» |
| malformed JSON (успіх) | ✅ | «parseApiResponse reports malformed success bodies as parse errors» |
| порожня відповідь | ✅ | «empty error body preserves the HTTP status», 204 |
| network error | ✅ | «network failure is normalized with its own kind» |
| unexpected exception | ✅ | «unexpected exceptions do not leak technical details» |
| одноразове читання body | ✅ | «response body is read only once» (`bodyUsed === true`) |
| трансляція повідомлень | ✅ | «optional message translation…» |

Формально чекліст закритий практично повністю — це сильна сторона роботи.

### Конкретні прогалини

1. **Немає тестів на `authError.ts`**: мапінг `password → pass/pass1`, фільтрація непідтримуваних полів, відсутність дублювання `detail`+field errors, гілки 401 для login/registration.
2. **Немає жодного тесту на API-модулі.** Тест-контракт «`fetchProductById` кидає `ApiError` зі статусом 404» миттєво виявив би M-1. Зараз ніщо не заважає знову додати `throw new Error` в будь-який модуль.
3. **Порожня успішна відповідь 200** не тестується (лише 204), через що m-1 невидимий.
4. **Abort/Timeout** не тестуються (`AbortError`, `TimeoutError`).
5. **Хибні field errors** (`{path, timestamp, status}`) не тестуються — m-2.
6. **Вкладені field errors** (`{pet: {name: [...]}}`) не тестуються — m-3.
7. **`limitText`** (обрізання довгого plain text) не тестується.
8. **Немає інтеграційних/компонентних тестів** (форма отримує field errors, `InfoState` рендерить деталі, 404 → `NotFoundPage`) — але в проєкті немає тестового раннера для React, тож це радше зафіксована межа, ніж докір.

**Оцінка: 7/10.** Для утиліти — добре; для задачі «unified handling» — недостатньо, бо покриття зупиняється на межі утиліти.

---

## 10. Рекомендований порядок виправлень

1. **M-1 (найдешевше, найбільший ефект).** Прибрати 4 блоки `if (!response.ok) throw new Error(...)` у `catalogApi.ts`; лишити `return parseApiResponse<T>(response, "…")`. Це автоматично оживить 404 → `NotFoundPage` і дасть деталі у фільтрах/деталях товару. Додати регресійний тест на `fetchProductById` (mock `fetch`).
2. **M-4.** У `authFetch`: видалити токени **до** `dispatchEvent("auth:sync")`; у чергу кидати `new ApiError({kind:"http", status:401, message:…, cause})` замість `new Error("faill refresh")`; очищати токени і в `catch` мережевого збою; за потреби — редірект на `/login` через `auth:sync` + `ProtectedRoute`.
3. **M-2.** Дати мутаціям можливість показувати field errors: або розширити `getApiErrorMessage` (додавати тексти полів, коли `fieldErrors` непорожні), або додати `getApiErrorFieldMessages` і передавати їх у `PetModal`/`ProfileUser` під відповідні поля.
4. **M-3.** Додати `isError`/`refetch` для `usePets`, `useFavouriteItems`, `useGetMe`; розрізняти «порожньо» і «помилка»; прибрати прямий `fetchSpecies` з `ProfilePet` на користь `useSpecies()` (уже існує в `useCatalogQueries`).
5. **m-1, m-2, m-3.** Порожній 200 — `parse`-помилка (або явний `allowEmpty`), обмежити список ключів, що трактуються як поля (або визнавати field errors лише для 400/422 з масивом значень), підтримати `parent.child` у назвах полів.
6. **m-6, m-8, m-9.** Ховати `cause.message` поза `DEV`; видалити невикористані пропси `InfoState`; винести `formatFieldErrors` в одне місце.
7. **m-10 + тести.** Прибрати `console.log` з `ProductFilters.tsx:55` (файл і так змінювався) і додати тести на `authError`, порожній 200, abort, хибні field errors.
8. **M-5.** Оновити `AI_WORKLOG.md:160` — або привести код у відповідність, або виправити формулювання. Артефакт, що описує неіснуючий стан, гірший за його відсутність.

---

## 11. Висновок: чи відповідає реалізація початковим критеріям приймання

| Критерій приймання | Статус |
|--------------------|--------|
| Єдиний механізм обробки API-помилок | **Частково** — модуль є, але `catalogApi` (4 функції) і `authFetch` його обходять |
| Типізований `ApiError` | **Так** |
| Усі API-модулі використовують спільний handler | **Ні** — `catalogApi` частково, `authFetch` ні |
| HTTP статус і message зберігаються | **Переважно так**, окрім `catalogApi` |
| Field errors витягуються | **Так** (парсер), **ні** для UI поза auth-формами |
| Некоректний JSON / порожній body / не-JSON | **Так** (порожній 200 — спірно, m-1) |
| Network / unexpected не втрачають причину | **Так** (`cause` збережено) |
| Повідомлення не дублюються toast+форма | **Так** |
| 401/403 обробляються коректно | **403 — так, 401 — ні** (M-4) |
| Логіка авторизації не порушена | **Переважно не порушена**, але стан сесії після невдалого refresh неузгоджений (дефект наявний, не внесений цією задачею) |
| Немає залишків старої системи | **Ні** — `catalogApi.ts:62–64, 72–74, 82–84, 95–97` |
| Тести | **Є**, 20/20 проходять; покриття обмежене утилітою |
| ESLint / TypeScript | **Чисто** (`tsc -b` 0; ESLint 0 errors, 1 наявний warning) |

**Вердикт:** задача виконана **частково**. Централізований шар спроєктований і протестований на рівні, вищому за типовий, але інтеграція не завершена: один API-модуль обходить механізм (з реальним функціональним регресом — недосяжна 404-сторінка товару), field errors працюють лише в auth, а 401-потік лишається окремою, несумісною системою. Заявлену в документації повну уніфікацію (`AI_WORKLOG.md:160`) код не підтверджує.

**Що не вдалося перевірити під час аудиту:**
- Реальну поведінку бекенду на `localhost:8000` (сервер не запущений; відповідність фактичних error-payload формам парсера не верифікована).
- Візуальну поведінку `InfoState` у браузері (деталі, `Collapse`, кнопки, `aria`) — перевірено лише код.
- `npm run build` / `vite build` — не запускався навмисно (аудит без змін і без артефактів). `tsc -b` покриває типи, але не бандлинг.
- React-компонентні тести відсутні в проєкті, тому інтеграційні сценарії (404 → `NotFoundPage`, field errors у формі) верифіковані лише читанням коду.
