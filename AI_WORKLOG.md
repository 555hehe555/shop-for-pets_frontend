# AI Worklog — комплексний аудит і покращення shop-for-pets_frontend

## Поточний етап: Початковий аудит (завершено) → планування виправлень

### Структура проєкту (стан на час аудиту)
React 19 + TypeScript 6 + Vite 8, React Router 7, TanStack React Query 5, MUI 9, Zod 4, React Compiler.
Шляхи: `@/*` → `./src/*`. Багатьох файлів вже виправлено попередніми ітераціями (див. AUDIT_REPORT.txt, розділ [ВИКОНАНО]).

### Перевірені файли (читання коду)
- Всі `.ts/.tsx` у `src/` (компоненти, хуки, API, контексти, схеми, типи, конфігурація).
- `package.json`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `.env.*`, `.gitignore`, `index.html`.
- `PROJECT_CONTEXT.md`, `AUDIT_REPORT.txt`, `README.md`, `AI_WORKLOG.md`.

### Запущені перевірки (результати спостеріжено)
- `npx tsc --noEmit -p tsconfig.app.json` → **пройдено (exit 0)**. C-01/C-02 виправлені; `strict: true` увімкнено.
- `npx eslint .` → **пройдено (exit 0)**. M-17 виправлено.
- `db.json`, `authType.ts`, `ProductPrice.styles.ts`, `FavouriteButton.styles.ts` — видалені (M-04, L-12 частково).
- `vite.config.ts` — `sourcemap: false` (L-13 виправлено).
- `config/api.ts` — BASE_URL з `VITE_API_URL` (H-05 виправлено).
- `auth.schema.ts` — `.refine(pass1 === pass2)` (H-02 виправлено).
- `AuthContext.tsx` — logout очищає стан/storage перед `navigate("/")` (M-02 виправлено).
- `CartContext.tsx` — `itemsCount` через суму quantity (L-07 виправлено).
- `LoginForm/RegistrationForm` — контрольовані форми, `onSubmit` (M-01/H-01 виправлено).
- `catalogTypes.ts` — реекспорт `Product` з `@/types/api` (M-15 виправлено).
- `catalogApi.ts fetchProducts` — завжди trailing slash (P-01 виправлено).
- `InfoState.tsx` — `useState(() => getRandomImage(...))` (L-02 виправлено).
- `mainImgResolver.ts` — fallback на `images[0]` / плейсхолдер (L-08 частково).
- `Header.tsx` — пошук синхронізується з URL (L-05 виправлено).

### Знайдені проблеми (поточний стан коду, не звіту)
1. **LoginPage.tsx:9 / RegistrationPage.tsx:9** — `history.back()` без імпорту `history` → ReferenceError при успішному логіні/реєстрації. (Критично, функціонал.)
2. **CartOverview.tsx:176-184** — кнопка "Оформити замовлення" показує фіктивний `toast.success`, без API- виклику (M-12 не виправлено у коді).
3. **ProfilePet.tsx:108** — `petsData ?` — порожній масив truthy, повідомлення про відсутність тварин не показується (M-14 не виправлено).
4. **ProfilePet.tsx:57-59** — `createPet` без await, відразу `resetNewPet()`; немає валідації name/species.
5. **ProfilePet.tsx:34-40** — `fetchSpecies` без try/catch, поза React Query (дублює ProductFilters, M-10).
6. **ProductFilters.tsx:122-134** — послідовні fetch без try/catch/React Query (M-10).
7. **ProductsList.tsx:28-33** — `isLoading`/`isError` ігноруються; порожній список при помилці (M-07).
8. **ProductDetailsPage.tsx:13** — `Number(id)` не валідується (NaN для /product/abc) (M-09).
9. **ProductDetails.tsx:39-48** — `isError` ігнорується; вічне "Завантаження..." (M-09).
10. **catalogApi.ts:62-66** — `response.json()` до перевірки `response.ok`.
11. **CartOverview.tsx:76-82** — `mainImgResolver` викликається двічі (L-08).
12. **CartOverview.tsx:27-38** — подвійний toast.success при видаленні (Component + mutation onSuccess).
13. **ProfileUser.tsx:98, 223** — дубль `id="personal-data-header"` (L-04).
14. **Header.tsx:52-62** — `<Link><Button/></Link>` (вкладене інтерактивне, L-04).
15. **FavouriteButton.tsx:20-32** — IconButton без `aria-label` (L-04).
16. **AccordionPetItem.tsx:68** — `draft?.species ?` пропускає `species=0` (0 falsy); `editingId!` assertion (L-11).
17. **ProductPrice.tsx:19** — `Number(discount)` може бути NaN → "NaN₴" (L-06).
18. **declarations.d.ts** — мертве оголошення `modern-normalize`, який не імпортується (L-12).
19. **useChangeCartItemQuantity** — невірний текст toast ("забрано" при зміні кількості); "itrm" typo в useRemoveCartItem.
20. **LoginForm/RegistrationForm** — опечатки `erorrs`, `issu` (косметика).

### Відкладені / потребують backend-рішення (документувати, не чіпати)
- M-06: єдиний ApiError — великий рефактор, не робити без/backend-контракту.
- M-08: page/filters у searchParams — велика зміна каталогу.
- M-12: checkout — немає бекенд-ендпоінту, замінити фіктивний toast на чесне повідомлення.
- L-14: ErrorBoundary/timeout — документувати.
- M-18: тести — немає фреймворку, документувати.
- P-01/P-02/P-03/P-04/P-05 — залежать від бекенду/інфраструктури.

### План виправлень (пріоритет)
1. LoginPage/RegistrationPage: `history.back()` → `useNavigate()`.
2. CartOverview: чесне повідомлення замість фіктивного checkout; один toast на видалення; mainImgResolver один раз.
3. ProfilePet: порожній стан через `.length`, createPod через mutateAsync+await, валідація, try/catch fetchSpecies.
4. ProductFilters: try/catch навколо fetchSpecies/brands/categories.
5. ProductsList: isLoading/isError через InfoState.
6. ProductDetailsPage/ProductDetails: валідація id, isError, NotFound.
7. catalogApi fetchProductById: ok перед json().
8. ProfileUser: унікальні id акордеонів.
9. Header: Link>Button замінити на Button з component={Link}/навігацією.
10. FavouriteButton: aria-label.
11. AccordionPetItem: species !== undefined перевірка.
12. ProductPrice: `(Number(discount) || 0)`.
13. Видалити declarations.d.ts; прибрати порожній eslint-disable-next-line в CartContext.
14. Косметика: опечатки erorrs/issu/itrm, текст toast quantity.

### Документація (після виправлень)
- `git mv PROJECT_CONTEXT.md AGENTS.md` + перевірка/оновлення AGENTS.md.
- Оновити `AUDIT_REPORT.txt`: позначити виправлене, залишити актуальне.
- Оновити `README.md`: розділ API-конфігурації (VITE_API_URL замість user-config.json).
- Останній запис у Worklog.

### Невідомо / не виправлю (залежить від бекенду)
- APPEND_SLASH для /api/products, ротація refresh, обов'язковість is_available/discount, реальність db.json, HTTPS у продакшені.

### Виправлення (застосовано, tsc + eslint + npm run build проходять):
1. LoginPage/RegistrationPage — `history.back()` (неоголошена змінна, ReferenceError) → `useNavigate()` + `navigate(-1)`. [Критично]
2. CartOverview — фіктивний `toast.success("успішно оформлено замовлення")` замінено на чесне повідомлення (M-12, немає checkout-ендпоінту); подвійний toast при видаленні прибрано (залишено лише у mutation onSuccess); `mainImgResolver` викликається один раз на товар (L-08).
3. ProductsList — додано стани isLoading/isError/empty через InfoState (M-07).
4. ProductDetailsPage — валідація product id (NaN/<=0 → NotFoundPage); isError → NotFoundPage (M-09).
5. ProductDetails — isError-стан, вічне "Завантаження..." прибрано, `product!` прибрано (M-09, L-11).
6. catalogApi fetchProductById — `response.ok` перевіряється перед `response.json()` (M-06/M-09).
7. ProfilePet — порожній стан через `petsData.length` (масив truthy, M-14); createPet через mutateAsync+await з закриттям модалки у успіху; валідація name/species (species=0 не пропускається); try/catch навколо fetchSpecies (M-10 частково); deletePet з await.
8. useProfileMutations — додано onSuccess/onError тости для create/update/delete pet.
9. ProductFilters — Promise.all + try/catch для brands/species/categories (M-10 частково).
10. ProductPrice — `Number.isFinite(discount)` захист від "NaN₴" (L-06).
11. ProfileUser — дубль `id="personal-data-header"` прибрано (другий акордеон → `id="favourites-header"`) (L-04).
12. Header — `<Link><Button/></Link>` замінити на Button з onClick-навігацією (валідний HTML, L-04).
13. FavouriteButton — додано `aria-label`/`aria-pressed` (L-04).
14. AccordionPetItem — `draft?.species !== undefined` (є possibilidade species=0), прибрано `editingId!` (L-11).
15. Видалено `src/declarations.d.ts` (мертве оголошення modern-normalize, L-12).
16. CartContext — прибрано порожнє `eslint-disable-next-line`, додано правильне правило (з AuthContext).
17. Косметика: опечатки `erorrs`→`errors`, `issu`→`issue`, `itrm`→`item`; текст toast зміни bloody кількості ("Кількість оновлено").

### Залишені проблеми (документувати, не чіпати без backend-контракту)
- M-06 єдиний ApiError, M-08 page/filters у URL, M-12 checkout (без бекенд-ендпоінту), L-14 ErrorBoundary/timeout, M-18 тести, P-01..P-05.

### Документація (завершено)
- git mv PROJECT_CONTEXT.md → AGENTS.md + оновлено вміст (застаріле видалено: SCSS-міграція в процесі, user-config.json, відомі виправлені помилки; додано: strict: true, пройдені перевірки, dev:client, VITE_API_URL).
- AUDIT_REPORT.txt: додано блок "СТАТУС ПІСЛЯ ПОВТОРНОГО АУДИТУ" зі списком [ВИПРАВЛЕНО]/[ЗАЛИШАЄТЬся].
- README.md: розділ "Конфігурація API" оновлено на VITE_API_URL.

### Етап: кодове очищення та документування (поточний)
Виконано косметичні правки без зміни архітектури та бізнес-логіки:
1. Footer.tsx — виправлено "&copy; 3301. All rights don't reserved." → "&copy; Shop for Pets. All rights reserved."
2. AccordionPetItem.tsx + ProfilePet.styles.ts — опечатка класу "divader" → "divider" (2× в JSX, 1× в стилях).
3. schemas/auth.schema.ts — "Password don't match" → "Passwords don't match".
4. ProductCard.tsx — import з "@/types/api/" → "@/types/api"; "Save - {discount}₴" → "Знижка: – {discount}₴".
5. ProductDetails.tsx — "Підходьте колинення…" → "Підходьте, коли з'явиться".
6. CartOverview.tsx — grammar у тексті завантаження ("крутитись нормальній" → "крутитися нормальний"); порожній кошик: title "Ваш кошик порожній", корисне повідомлення.
7. ProfilePet.tsx — "нема домашніх" → "немає домашніх".
8. Header.tsx — placeholder пошуку "Search" → "Пошук".
9. useCartQueries.ts / useFavouriteQueries.ts — параметр `enable` → `isAuthenticated` для зрозумілості.
10. Додано до попередніх функціональних виправлень (ще не закомічені): LoginPage/RegistrationPage navigate, CartOverview checkout-повідомлення/один toast/mainImgResolver один раз, ProductsList loading/error/empty, ProductDetailsPage валідація id, ProductDetails isError, catalogApi ok-pred-json, ProfilePet валідація/await/try-catch, useProfileMutations toasts, ProfileUser унікальні id, Header Link>Button, FavouriteButton aria-label, AccordionPetItem species!==undefined, ProductPrice Number.isFinite, видалено declarations.d.ts,CartContext eslint-правило, опечатки erorrs/issu/itrm.

Перевірки на цей момент: tsc exit 0, eslint exit 0.

План комітів (логічні групи):
1. docs: rename PROJECT_CONTEXT.md → AGENTS.md + оновлення вмісту.
2. docs: оновлення README.md (VITE_API_URL) та AUDIT_REPORT.txt (статус після аудиту).
3. fix(auth): navigate замість history.back у сторінках входу/реєстрації.
4. fix(cart): чесне повідомлення замість фіктивного checkout, один toast на видалення, mainImgResolver один раз, текст порожнього кошика.
5. fix(catalog): isLoading/isError/empty у ProductsList, валідація id у ProductDetailsPage, isError у ProductDetails, порядок ok→json у catalogApi, захист від NaN у ProductPrice.
6. fix(profile): порожній стан тварин, createPet з await+валідація, deletePet з await, тости у useProfileMutations, try/catch у ProductFilters, унікальні id у ProfileUser, species!==undefined у AccordionPetItem.
7. fix(ui/a11y): Header Button замість Link>Button, aria-label у FavouriteButton, placeholder Пошук, видалення declarations.d.ts, правило eslint у CartContext.
8. fix(typos): опечатки в текстах інтерфейсу та коді (auth.schema, ProductCard, ProductDetails, Footer, ProfilePet, параметри enable).

Після комітів: фінальний npm run build, git status/diff, оновлення AI_WORKLOG.md.

### Фінальне підсумкове підтвердження (стан: завершено)
- `npx tsc --noEmit -p tsconfig.app.json` → exit 0
- `npx eslint .` → exit 0
- `npm run build` → exit 0 (vite build успішно, попередження про розмір чанку — не помилка)
- `git status` — чисте робоче дерево (лише AI_WORKLOG.md unprepared перед цим комітом)
- 9 логічних комітів створено, push не виконано.

Зміни відповідають обмеженням: немає нових залежностей, lock-файли не змінені, API-контракти не змінені, commit/push лише локально, ніякі зміни користувача не перезаписані.

Очищення завершено. Дальші дії не потрібні.

### Етап: централізована обробка API-помилок (завершено)

Реалізовано спільний типізований механізм обробки помилок API та уніфіковано його в усіх API-модулях (пункт M-06 з аудиту).

Створено:
1. `src/utils/apiError.ts` — `ApiError` (kind: `http` | `network` | `parse` | `unexpected`, `status`, `detail`, `code`, `fieldErrors`, `cause`, методи `getFieldError`/`getFieldErrors`/`isStatus`/`hasFieldErrors`), `createApiErrorFromResponse`, `parseApiResponse`, `normalizeApiError`, `getApiErrorMessage`, `getApiFieldErrors`, `isApiError`. Тіло відповіді читається рівно один раз (`response.text()` + `JSON.parse`), HTTP status зберігається навіть для порожнього/не-JSON/malformed body. Підтримуються формати: `detail`/`message`/`error`/`error_description`/`non_field_errors`, DRF field errors, вкладені `errors`/`field_errors`/`fields`/`violations`, масиви `{field, message}`, plain text (HTML не показується).
2. `src/utils/apiError.test.ts` — 20 unit-тестів на вбудованому `node:test` (без нових залежностей): 400/401/403/404/422/500, не-JSON, порожній body, malformed JSON, network error, unexpected exception, одноразове читання body, транзакції `parseApiResponse` (200/204/помилка).

Змінено:
- `src/features/auth/utils/authError.ts` — `AuthApiError`/`createAuthApiError` замінено на спільний `ApiError`; додано `translateAuthMessage`, `getAuthFieldErrors`, `getAuthFormErrors` (мапінг backend-полів на поля форм: `password` → `pass`/`pass1`).
- Усі API-модулі (`authApi`, `cartApi`, `catalogApi`, `favouriteApi`, `petApi`) переведено на `parseApiResponse`; прибрано дублювання `if (!response.ok) throw new Error(...)` та повторні `response.json()`. Сигнатури функцій і контракти не змінені.
- `LoginForm`/`RegistrationForm` — field errors з бекенду показуються під відповідними полями, загальна помилка (detail) — у формі (`role="alert"`); загальні помилки без полів, як і раніше, йдуть у toast (без дублювання).
- `useCartMutations`, `useFavouriteMutations`, `useProfileMutations`, `useAuthMutations` — тексти помилок через `getApiErrorMessage` (без технічних деталей).
- `ProductFilters.tsx` — прибрано невикористані імпорти (`useEffect`, catalogApi), які ламали `tsc -b`.
- `package.json` — скрипт `test`: `node --test`.

Перевірки: `npm test` (20/20 pass), `npx tsc -b` (exit 0), `npx eslint .` (exit 0, одне наявне попередження `no-console` у ProductFilters), `npm run build` (exit 0).
Не змінено: логіку 401/refresh у `authFetch`, контракти `src/types/api/index.ts`, залежності (окрім скрипта `test`).
