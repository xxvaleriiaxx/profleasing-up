function formatPrice(price) {
    if (isNaN(price)) price = 0;
    return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(price);
}
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        if (m === '"') return '&quot;';
        if (m === "'") return '&#39;';
        return m;
    });
}

function uniqueProducts(products) {
    return (products || []).filter((p, i, arr) =>
        arr.findIndex(x => Number(x.id) === Number(p.id)) === i
    );
}

const DEFAULT_META = {
    title: 'ПрофиЛизинг — лизинг строительной техники с выкупом',
    description: 'Каталог из 25 единиц техники: экскаваторы, краны, погрузчики.',
    image: 'https://profleasing.great-site.net/uploads/og-cover.jpg',
    url: 'https://profleasing.great-site.net/'
};

function setMetaContent(selector, content) {
    const el = document.querySelector(selector);
    if (el) el.setAttribute('content', content);
}

function updatePageMeta(product) {
    if (product) {
        const title = `${product.name} в лизинг — от ${formatPrice(product.monthly_payment)} ₽/мес`;
        const desc = `Полная стоимость ${formatPrice(product.price)} ₽, аванс ${product.advance_percent} %, срок от ${product.lease_term_min} месяцев. Рассчитайте платёж онлайн.`;
        document.title = `${product.name} — ПрофиЛизинг`;
        setMetaContent('meta[property="og:type"]', 'product');
        setMetaContent('meta[property="og:title"]', title);
        setMetaContent('meta[property="og:description"]', desc);
        setMetaContent('meta[property="og:url"]', `https://profleasing.great-site.net/#/product/${product.id}`);
    } else {
        document.title = DEFAULT_META.title;
        setMetaContent('meta[property="og:type"]', 'website');
        setMetaContent('meta[property="og:title"]', DEFAULT_META.title);
        setMetaContent('meta[property="og:description"]', DEFAULT_META.description);
        setMetaContent('meta[property="og:url"]', DEFAULT_META.url);
    }
    setMetaContent('meta[property="og:image"]', DEFAULT_META.image);
}

// Toast уведомления
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container') || (() => {
        const div = document.createElement('div');
        div.id = 'toast-container';
        div.className = 'toast-container';
        document.body.appendChild(div);
        return div;
    })();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span class="toast-message">${escapeHtml(message)}</span><span class="toast-close">&times;</span>`;
    container.appendChild(toast);
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.onclick = () => toast.remove();
    setTimeout(() => toast.remove(), 4000);
}

// Кастомное модальное окно для ввода числа
function showNumberInputModal({ title, defaultValue, min, max, callback }) {
    const modalHtml = `
        <div id="custom-number-modal" style="position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.5); z-index:2000; display:flex; align-items:center; justify-content:center;">
            <div style="background:white; max-width:400px; width:90%; border-radius:24px; padding:2rem;">
                <h3>${escapeHtml(title)}</h3>
                <input type="number" id="modal-number-input" value="${defaultValue}" min="${min}" max="${max}" style="width:100%; padding:0.5rem; margin:1rem 0; border-radius:8px; border:1px solid #ccc;">
                <div style="display:flex; gap:1rem;">
                    <button id="modal-number-ok" class="btn">OK</button>
                    <button id="modal-number-cancel" class="btn-outline">Отмена</button>
                </div>
            </div>
        </div>
    `;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    const modal = document.getElementById('custom-number-modal');
    const input = document.getElementById('modal-number-input');
    const okBtn = document.getElementById('modal-number-ok');
    const cancelBtn = document.getElementById('modal-number-cancel');
    const closeModal = () => modal.remove();
    okBtn.onclick = () => {
        const value = parseInt(input.value);
        if (!isNaN(value) && value >= min && value <= max) {
            callback(value);
            closeModal();
        } else {
            showToast(`Введите число от ${min} до ${max}`, 'error');
        }
    };
    cancelBtn.onclick = closeModal;
    modal.onclick = (e) => { if (e.target === modal) closeModal(); };
}

// Глобальные действия
window.goToProduct = (id, term = null) => {
    if (term) sessionStorage.setItem('selected_term_' + id, term);
    router.navigate(`/product/${id}`);
};

window.addToCartAction = async (id) => {
    try {
        let leaseTerm = sessionStorage.getItem('selected_term_' + id);
        if (!leaseTerm) {
            const product = await getProduct(id);
            leaseTerm = product.lease_term_min;
            sessionStorage.setItem('selected_term_' + id, leaseTerm);
        }
        const res = await addToCart(id, parseInt(leaseTerm));
        if (res.success) showToast('✅ Добавлено в корзину', 'success');
        else showToast(res.message || 'Ошибка', 'error');
    } catch(e) { showToast(e.message, 'error'); }
};

function updateFavButtonState(btn, active) {
    if (!btn) return;
    btn.classList.toggle('is-fav', active);
    if (btn.hasAttribute('data-fav-label')) {
        btn.innerHTML = `<i class="fas fa-heart"></i> ${active ? 'В избранном' : 'В избранное'}`;
    } else {
        btn.innerHTML = '<i class="fas fa-heart"></i>';
    }
}

window.toggleFavAction = async (id, btn) => {
    try {
        const auth = await checkAuth();
        if (!auth.loggedIn) { showToast('Войдите, чтобы добавлять в избранное', 'error'); return; }
        const favs = await getFavorites();
        const existing = favs.find(f => Number(f.product_id) === Number(id));
        if (existing) {
            await removeFromFavorites(existing.fav_id);
            updateFavButtonState(btn, false);
            showToast('Удалено из избранного', 'success');
        } else {
            const res = await addToFavorites(id);
            if (res.success) {
                updateFavButtonState(btn, true);
                showToast('❤️ Добавлено в избранное', 'success');
            } else {
                showToast(res.message || 'Ошибка', 'error');
            }
        }
    } catch(e) { showToast(e.message, 'error'); }
};

// Подсветка сердца, если товар уже в избранном (вызывается при отрисовке страниц)
async function markFavButtons() {
    try {
        const auth = await checkAuth();
        if (!auth.loggedIn) return;
        const favs = await getFavorites();
        document.querySelectorAll('[data-fav-product]').forEach(btn => {
            const id = Number(btn.getAttribute('data-fav-product'));
            updateFavButtonState(btn, favs.some(f => Number(f.product_id) === id));
        });
    } catch(e) { /* ignore */ }
}

window.removeCartItem = async (cartId) => {
    await removeFromCart(cartId);
    router.navigate('/cart');
};

window.removeFavItem = async (favId) => {
    await removeFromFavorites(favId);
    router.navigate('/favorites');
};

window.buyoutOrderAction = async (orderId, amount) => {
    const amountNum = Number(amount) || 0;
    const msg = `Оформить выкуп оборудования?\nК оплате разом: ${formatPrice(amountNum)} ₽ (оставшиеся платежи по договору).`;
    if (!confirm(msg)) return;
    try {
        const res = await buyoutOrder(orderId);
        if (res && res.success) {
            showToast(`Выкуп оформлен. Внесено ${formatPrice(res.buyout_amount || amountNum)} ₽`, 'success');
            router.navigate('/profile');
        } else {
            showToast(res.message || 'Ошибка выкупа', 'error');
        }
    } catch(e) { showToast(e.message, 'error'); }
};

window.requestOrderAction = async (orderId, type) => {
    if (type === 'extend') {
        showNumberInputModal({
            title: 'Продление договора', defaultValue: 6, min: 1, max: 60,
            callback: async (months) => {
                try {
                    await extendOrder(orderId, months);
                    showToast(`Запрос на продление на ${months} месяцев отправлен администратору`, 'success');
                    router.navigate('/profile');
                } catch(e) { showToast(e.message, 'error'); }
            }
        });
    } else if (type === 'return') {
        try {
            await returnOrder(orderId);
            showToast('Запрос на возврат отправлен администратору', 'success');
            router.navigate('/profile');
        } catch(e) { showToast(e.message, 'error'); }
    }
};

// Оплата
window.processPayment = async (orderId, amount) => {
    try {
        const res = await makePayment(orderId, amount);
        if (res && res.success === true) {
            const nextInfo = res.next_due_date ? ` Следующий платёж до ${res.next_due_date}.` : ' Все платежи внесены.';
            showToast(`Платёж ${formatPrice(res.accepted_amount || amount)} ₽ зачислен.${nextInfo}`, 'success');
            router.navigate('/profile');
        } else {
            const errMsg = res && res.message ? res.message : 'Неизвестная ошибка';
            showToast(errMsg, 'error');
        }
    } catch(e) {
        console.error(e);
        showToast(e.message, 'error');
    }
};

// Инициализация калькулятора
function initProductCalculator(product) {
    const slider = document.getElementById('term-slider');
    if (!slider) return;
    const termSpan = document.getElementById('term-value');
    const paymentSpan = document.getElementById('payment-display');
    const price = parseFloat(product.price);
    let advancePercent = parseFloat(product.advance_percent) || 10;
    let residualPercent = parseFloat(product.residual_percent) || 20;
    if (advancePercent + residualPercent >= 100) {
        advancePercent = 20;
        residualPercent = 10;
    }
    const minTerm = parseInt(product.lease_term_min);
    const maxTerm = parseInt(product.lease_term_max);
    const productId = product.id;

    function updatePayment() {
        let term = parseInt(slider.value);
        term = Math.max(minTerm, Math.min(maxTerm, term)); // ограничение диапазона
        slider.value = term;
        if (termSpan) termSpan.textContent = term;
        const advance = price * advancePercent / 100;
        const residual = price * residualPercent / 100;
        let amountToLease = price - advance - residual;
        if (amountToLease <= 0) amountToLease = price * 0.7; // защита от некорректных процентов
        const payment = amountToLease / term;
        if (paymentSpan) paymentSpan.textContent = formatPrice(payment);
        sessionStorage.setItem('selected_term_' + productId, term);
    }
    slider.addEventListener('input', updatePayment);
    updatePayment();
}

function renderProductCard(product, withButtons = true, priority = false, extraClass = '') {
    const id = parseInt(product.id);
    const price = parseFloat(product.price);
    const monthly = parseFloat(product.monthly_payment);
    const isBusy = Number(product.is_busy) === 1 || product.is_busy === true;
    const imageLoading = priority ? 'loading="eager" fetchpriority="high"' : 'loading="lazy"';
    const imageFile = escapeHtml(product.image || 'placeholder.jpg');
    const thumbSrc = `uploads/thumbs/${imageFile}`;
    const fullSrc = `uploads/${imageFile}`;
    const baseName = imageFile.replace(/\.[^.]+$/, '');
    return `
        <article class="product-card ${extraClass}" data-id="${id}" aria-label="${escapeHtml(product.name)}">
            <picture>
                <source type="image/avif" srcset="uploads/thumbs/${baseName}.avif">
                <source type="image/webp" srcset="uploads/thumbs/${baseName}.webp">
                <img src="${thumbSrc}" data-full-src="${fullSrc}" onerror="this.onerror=null;this.src=this.dataset.fullSrc" alt="${escapeHtml(product.name)}" ${imageLoading} decoding="async" width="450" height="300">
            </picture>
            <h3>${escapeHtml(product.name)}</h3>
            <p>${escapeHtml((product.description || '').substring(0, 100))}...</p>
            <div class="price">${formatPrice(price)} ₽</div>
            <div class="monthly">от ${formatPrice(monthly)} ₽/мес</div>
            <div class="busy-badge-slot">${isBusy ? '<div class="busy-badge"><i class="fas fa-lock"></i> В лизинге / недоступен</div>' : '<div class="busy-badge busy-badge--placeholder" aria-hidden="true">&nbsp;</div>'}</div>
            ${withButtons ? `
            <div class="card-buttons">
                <button class="btn" onclick="goToProduct(${id})">Подробнее</button>
                <button class="btn-small" ${isBusy ? 'disabled title="Товар уже в лизинге"' : ''} aria-label="Добавить в корзину" onclick="${isBusy ? 'return false;' : `addToCartAction(${id})`}"><i class="fas fa-cart-plus"></i></button>
                <button class="btn-small fav-btn" data-fav-product="${id}" aria-label="В избранное" onclick="toggleFavAction(${id}, this)"><i class="fas fa-heart"></i></button>
            </div>` : ''}
        </article>
    `;
}

function attachFormHandlers() {
    const filterForm = document.getElementById('filter-form');
    if (filterForm && !filterForm._listener) {
        filterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(filterForm);
            const params = new URLSearchParams(formData).toString();
            window.location.hash = '#/catalog?' + params;
        });
        filterForm._listener = true;
    }
    const loginForm = document.getElementById('login-form');
    if (loginForm && !loginForm._listener) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = loginForm.querySelector('input[name="email"]').value;
            const password = loginForm.querySelector('input[name="password"]').value;
            try {
                const res = await login(email, password);
                if (res.success) router.navigate('/profile');
                else showToast(res.message, 'error');
            } catch(err) { showToast(err.message, 'error'); }
        });
        loginForm._listener = true;
    }
    const registerForm = document.getElementById('register-form');
    if (registerForm && !registerForm._listener) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = registerForm.querySelector('input[name="name"]').value;
            const email = registerForm.querySelector('input[name="email"]').value;
            const phone = registerForm.querySelector('input[name="phone"]').value;
            const password = registerForm.querySelector('input[name="password"]').value;
            try {
                const res = await register(name, email, phone, password);
                if (res.success) router.navigate('/profile');
                else showToast(res.message, 'error');
            } catch(err) { showToast(err.message, 'error'); }
        });
        registerForm._listener = true;
    }
    const loadMoreBtn = document.getElementById('load-more');
    if (loadMoreBtn && !loadMoreBtn._listener) {
        const updateLoadMoreLabel = () => {
            const left = document.querySelectorAll('.catalog-hidden').length;
            if (!left) {
                loadMoreBtn.style.display = 'none';
                return;
            }
            loadMoreBtn.textContent = `Показать ещё (${left})`;
        };
        loadMoreBtn.addEventListener('click', () => {
            document.querySelectorAll('.catalog-hidden').forEach((el, idx) => {
                if (idx < 12) el.classList.remove('catalog-hidden');
            });
            updateLoadMoreLabel();
        });
        loadMoreBtn._listener = true;
        updateLoadMoreLabel();
    }
}

// Делегирование для корзины
document.getElementById('app')?.addEventListener('click', (e) => {
    if (e.target.classList.contains('remove-cart-item')) {
        removeCartItem(e.target.dataset.cartId);
    }
});
document.getElementById('app')?.addEventListener('input', (e) => {
    if (e.target.classList.contains('cart-item-term')) {
        const cartId = e.target.dataset.cartId;
        const productId = e.target.dataset.productId;
        let term = parseInt(e.target.value, 10);
        const min = parseInt(e.target.min, 10);
        const max = parseInt(e.target.max, 10);
        if (!Number.isFinite(term)) term = min;
        term = Math.max(min, Math.min(max, term));
        e.target.value = term;
        const price = parseFloat(e.target.dataset.price);
        const advancePercent = parseFloat(e.target.dataset.advance);
        const residualPercent = parseFloat(e.target.dataset.residual);
        const advance = price * advancePercent / 100;
        const residual = price * residualPercent / 100;
        let amount = price - advance - residual;
        if (amount <= 0) amount = price * 0.7;
        const payment = amount / term;
        const paymentSpan = document.querySelector(`.payment-display[data-cart-id="${cartId}"]`);
        const totalSpan = document.querySelector(`.total-display[data-cart-id="${cartId}"]`);
        if (paymentSpan) paymentSpan.textContent = formatPrice(payment);
        if (totalSpan) totalSpan.textContent = formatPrice(payment * term);
        sessionStorage.setItem('selected_term_' + productId, term);
        updateCartTerm(cartId, term).catch(console.warn);
    }
});


// Вспомогательные функции для личного кабинета
function renderOrderActions(order) {
    if (order.status === 'active') {
        const hasNext = order.next_payment_amount !== null && order.next_payment_amount !== undefined && Number(order.next_payment_amount) > 0;
        const payAmount = hasNext ? Number(order.next_payment_amount) : parseFloat(order.monthly_payment);
        return `<div class="order-actions">
                    <button onclick="requestOrderAction(${order.id}, 'extend')" class="btn-small">Продлить</button>
                    <button onclick="requestOrderAction(${order.id}, 'return')" class="btn-small">Вернуть</button>
                    <button onclick="buyoutOrderAction(${order.id}, ${Math.max(0, parseFloat(order.total_amount) - (parseFloat(order.paid_amount) || 0)).toFixed(2)})" class="btn-small">Выкупить</button>
                    ${hasNext
                        ? `<button onclick="processPayment(${order.id}, ${payAmount})" class="btn-small btn-pay" title="Внести очередной платёж${order.next_payment_date ? ' (до ' + escapeHtml(order.next_payment_date) + ')' : ''}"><i class="fas fa-credit-card"></i> Оплатить</button>`
                        : '<span class="paid-label"><i class="fas fa-check-circle"></i> Полностью оплачен</span>'}
        </div>`;
    }
    if (order.status === 'new') return 'Ожидает одобрения';
    return '-';
}

async function renderPaymentsTable() {
    let html = '<h3>История платежей</h3><div class="table-responsive"><table class="profile-table"><thead><tr><th>Договор</th><th>Оборудование</th><th>Дата</th><th>Сумма</th></tr></thead><tbody>';
    try {
        const payments = await getPaymentHistory();
        if (payments && payments.length) {
            for (const p of payments) {
                html += `<tr>
                    <td data-label="Договор">${escapeHtml(p.contract_number || '-')}</td>
                    <td data-label="Оборудование">${escapeHtml(p.product_name || '-')}</td>
                    <td data-label="Дата">${p.payment_date || p.created_at || ''}</td>
                    <td data-label="Сумма">${formatPrice(p.amount)} ₽</td>
                </tr>`;
            }
        } else {
            html += '<tr><td colspan="4">Нет платежей</td></tr>';
        }
    } catch(e) {
        console.warn(e);
        html += '<tr><td colspan="4">Ошибка загрузки</td></tr>';
    }
    return html + '</tbody></table></div>';
}

function requestTypeLabel(type) {
    if (type === 'extend') return 'Продление';
    if (type === 'return') return 'Возврат';
    return 'Выкуп';
}

function requestStatusLabel(status) {
    if (status === 'pending') return 'Ожидает';
    if (status === 'approved') return 'Одобрен';
    return 'Отклонён';
}

async function renderRequestsTable() {
    let html = '<h3>Мои запросы</h3><div class="table-responsive"><table class="profile-table"><thead><tr><th>Договор</th><th>Тип</th><th>Статус</th><th>Дата</th></tr></thead><tbody>';
    try {
        const requests = await getUserRequests();
        if (requests && requests.length) {
            for (const r of requests) {
                const months = r.requested_months ? ` (${r.requested_months} мес.)` : '';
                const typeText = requestTypeLabel(r.request_type) + months;
                const statusText = requestStatusLabel(r.status);
                const contract = escapeHtml(r.contract_number || '');
                html += `<tr><td data-label="Договор">${contract}</td><td data-label="Тип">${typeText}</td><td data-label="Статус">${statusText}</td><td data-label="Дата">${r.created_at || ''}</td></tr>`;
            }
        } else {
            html += '<tr><td colspan="4">Нет запросов</td></tr>';
        }
    } catch(e) {
        html += '<tr><td colspan="4">Ошибка загрузки</td></tr>';
    }
    return html + '</tbody></table></div>';
}

// Страницы
const pages = {
    home: async () => {
        const products = uniqueProducts(await getProducts());
        const latest = products.slice(0, 6);
        setTimeout(markFavButtons, 0);
        return `
            <div class="page-transition">
                <h1>Лизинг строительной техники <span style="color: var(--accent);">с выкупом</span></h1>
                <p>ПрофиЛизинг – надёжный партнёр. Аванс от 0%, индивидуальные графики, возможность продления.</p>
                <h2>Популярные предложения</h2>
                <section class="product-grid" aria-label="Популярные предложения">
                    ${latest.map((p, i) => renderProductCard(p, true, i < 4)).join('')}
                </section>
                <div style="text-align:center; margin:2rem 0;">
                    <a href="#/catalog" class="btn"><i class="fas fa-arrow-right"></i> Весь каталог</a>
                </div>
            </div>
        `;
    },
    about: () => `
        <div class="page-transition info-page">
            <div class="info-hero">
                <h1>О компании «ПрофиЛизинг»</h1>
                <p>«ПрофиЛизинг» - лизинговая компания, которая с 2010 года помогает строительным, дорожным и промышленным предприятиям подбирать технику и брать её в лизинг с выкупом, продлением или возвратом. В каталоге собрано 25 единиц техники: от мини-экскаваторов и погрузчиков до автокранов, бетононасосов и дорожных фрез.</p>
            </div>
            <div class="info-stats">
                <div class="info-stat"><strong>2010</strong><span>год основания компании</span></div>
                <div class="info-stat"><strong>25</strong><span>единиц техники в каталоге</span></div>
                <div class="info-stat"><strong>2-7 дней</strong><span>доставка по России</span></div>
                <div class="info-stat"><strong>24/7</strong><span>приём заявок онлайн</span></div>
            </div>
            <div class="info-grid">
                <section class="info-card">
                    <h2><i class="fas fa-handshake"></i> Чем мы занимаемся</h2>
                    <p>Подбираем строительную, дорожную и подъёмную технику под задачи клиента и оформляем договор лизинга. Клиент вносит аванс, получает оборудование и платит ежемесячные взносы по графику, а в конце срока может выкупить технику, вернуть её или продлить договор.</p>
                </section>
                <section class="info-card">
                    <h2><i class="fas fa-star"></i> Почему выбирают нас</h2>
                    <ul class="info-list">
                        <li>прозрачный расчёт платежа прямо в карточке товара;</li>
                        <li>онлайн-заявка и личный кабинет с графиком платежей;</li>
                        <li>продление, возврат и выкуп без лишних звонков;</li>
                        <li>доставка техники по Москве и всей России.</li>
                    </ul>
                </section>
                <section class="info-card">
                    <h2><i class="fas fa-tools"></i> Наш каталог</h2>
                    <p>В каталоге представлены экскаваторы и погрузчики, буровая и компрессорная техника, краны, самосвалы, бетоносмесители, катки, асфальтоукладчики и дорожные фрезы. У каждой единицы указана полная стоимость, срок лизинга и возможность выкупа.</p>
                </section>
                <section class="info-card">
                    <h2><i class="fas fa-shield-alt"></i> Как мы работаем</h2>
                    <p>Проверяем занятость каждой единицы техники: если оборудование уже передано по действующему договору, сайт не позволит оформить на него второй лизинг. Все договоры, платежи и обращения клиентов хранятся в единой базе.</p>
                </section>
            </div>
            <section class="info-section">
                <h2>Как проходит сделка</h2>
                <ol class="info-steps">
                    <li><strong>Выбираете технику.</strong> Изучите каталог, сравните характеристики и стоимость или воспользуйтесь фильтрами.</li>
                    <li><strong>Считаете платёж.</strong> В карточке товара выберите срок лизинга и посмотрите ежемесячный платёж.</li>
                    <li><strong>Оформляете заявку.</strong> Добавьте технику в корзину и отправьте договор на согласование.</li>
                    <li><strong>Подписываете договор.</strong> Менеджер проверяет заявку, после чего договор активируется в личном кабинете.</li>
                    <li><strong>Получаете технику.</strong> Организуем доставку или передаём оборудование на складе.</li>
                    <li><strong>Сопровождаем договор.</strong> Платежи, продление, возврат и выкуп доступны в личном кабинете.</li>
                </ol>
            </section>
            <div class="info-cta">
                <div>
                    <h3>Хотите подобрать технику?</h3>
                    <p>Откройте каталог или свяжитесь с нами удобным способом.</p>
                </div>
                <div class="info-cta-actions">
                    <a href="#/catalog" class="btn"><i class="fas fa-tools"></i> В каталог</a>
                    <a href="#/contacts" class="btn btn-outline"><i class="fas fa-envelope"></i> Контакты</a>
                </div>
            </div>
        </div>
    `,
    contacts: () => `
        <div class="page-transition info-page">
            <h1>Контакты</h1>
            <p class="info-lead">Ответим на вопросы по подбору техники, расчёту лизинга и сопровождению договора. Заявки через личный кабинет принимаются круглосуточно.</p>
            <div class="info-grid">
                <section class="info-card">
                    <h2><i class="fas fa-building"></i> Офис продаж</h2>
                    <p><strong>Адрес:</strong> Москва, ул. Лизинговая, 10, бизнес-центр «Технопарк», офис 305</p>
                    <p><strong>Телефон:</strong> <a href="tel:+74951234567">+7 (495) 123-45-67</a></p>
                    <p><strong>Email:</strong> <a href="mailto:info@profleasing.ru">info@profleasing.ru</a></p>
                </section>
                <section class="info-card">
                    <h2><i class="fas fa-clock"></i> Режим работы</h2>
                    <ul class="info-list info-list-plain">
                        <li>Понедельник - пятница: 9:00-19:00</li>
                        <li>Суббота: 10:00-16:00</li>
                        <li>Воскресенье: выходной</li>
                    </ul>
                </section>
                <section class="info-card">
                    <h2><i class="fas fa-headset"></i> Отделы</h2>
                    <p><strong>Отдел продаж:</strong> подбор техники, расчёт платежа и оформление договора, доб. 101.</p>
                    <p><strong>Сопровождение договоров:</strong> платежи, продление, возврат и выкуп, доб. 102.</p>
                    <p><strong>Логистика:</strong> доставка и передача техники, доб. 103.</p>
                </section>
                <section class="info-card">
                    <h2><i class="fas fa-map-marker-alt"></i> Как добраться</h2>
                    <p>Офис расположен в 7 минутах пешком от станции метро «Дубровка». При входе в бизнес-центр назовите компанию «ПрофиЛизинг» и поднимитесь на 3 этаж.</p>
                    <p>Для клиентов на автомобилях есть гостевая парковка на 10 мест.</p>
                </section>
            </div>
            <section class="info-section">
                <h2>Реквизиты компании</h2>
                <div class="info-requisites">
                    <p><strong>Наименование:</strong> ООО «ПрофиЛизинг»</p>
                    <p><strong>Юридический адрес:</strong> 115088, г. Москва, ул. Лизинговая, д. 10, офис 305</p>
                    <p><strong>Банковские реквизиты:</strong> предоставляет менеджер при оформлении договора.</p>
                </div>
            </section>
        </div>
    `,
    delivery: () => `
        <div class="page-transition info-page">
            <h1>Доставка и передача техники</h1>
            <p class="info-lead">Доставляем оборудование по Москве, Московской области и всей России. Срок и стоимость зависят от габаритов техники и региона.</p>
            <div class="info-grid">
                <section class="info-card">
                    <h2><i class="fas fa-truck"></i> Сроки доставки</h2>
                    <ul class="info-list">
                        <li>Москва и Московская область - 1-2 рабочих дня;</li>
                        <li>регионы России - от 2 до 7 рабочих дней;</li>
                        <li>крупногабаритная техника - индивидуально.</li>
                    </ul>
                </section>
                <section class="info-card">
                    <h2><i class="fas fa-ruble-sign"></i> Стоимость доставки</h2>
                    <p>Стоимость рассчитывается индивидуально после выбора техники и адреса доставки. Она зависит от массы и габаритов оборудования, расстояния и необходимости привлечь трал или кран для разгрузки.</p>
                </section>
                <section class="info-card">
                    <h2><i class="fas fa-box-open"></i> Способы получения</h2>
                    <ul class="info-list">
                        <li>доставка транспортом компании;</li>
                        <li>доставка сторонней транспортной компанией;</li>
                        <li>самовывоз со склада в Москве по предварительной записи.</li>
                    </ul>
                </section>
                <section class="info-card">
                    <h2><i class="fas fa-file-signature"></i> Что понадобится</h2>
                    <ul class="info-list">
                        <li>паспорт представителя, который получает технику;</li>
                        <li>доверенность или приказ, если получает не руководитель;</li>
                        <li>подписанный договор лизинга и акт приёма-передачи;</li>
                        <li>подтверждение внесения аванса.</li>
                    </ul>
                </section>
            </div>
            <section class="info-section">
                <h2>Как проходит передача техники</h2>
                <ol class="info-steps">
                    <li><strong>Согласование даты.</strong> Менеджер связывается с вами, уточняет адрес и выбирает удобное время доставки.</li>
                    <li><strong>Подготовка документов.</strong> Договор и акт приёма-передачи должны быть подписаны до отгрузки.</li>
                    <li><strong>Осмотр техники.</strong> Вместе с представителем компании проверяем комплектацию и внешнее состояние оборудования.</li>
                    <li><strong>Подписание акта.</strong> После осмотра подписывается акт приёма-передачи, и техника переходит в ваше распоряжение.</li>
                    <li><strong>Инструктаж.</strong> Показываем основные органы управления и рассказываем, как действовать при возникновении вопросов.</li>
                </ol>
            </section>
            <div class="info-cta">
                <div>
                    <h3>Остались вопросы по доставке?</h3>
                    <p>Позвоните нам или напишите на почту, и мы рассчитаем доставку под ваш объект.</p>
                </div>
                <div class="info-cta-actions">
                    <a href="tel:+74951234567" class="btn"><i class="fas fa-phone-alt"></i> +7 (495) 123-45-67</a>
                    <a href="#/contacts" class="btn btn-outline"><i class="fas fa-envelope"></i> Контакты</a>
                </div>
            </div>
        </div>
    `,
    
    catalog: async (params) => {
        const search = params.search || '';
        const min_price = params.min_price || '';
        const max_price = params.max_price || '';
        const min_term = params.min_term || '';
        const max_term = params.max_term || '';
        const availableOnly = params.available_only === '1';
        let products = uniqueProducts(await getProducts({ search, min_price, max_price, min_term, max_term }));
        if (availableOnly) products = products.filter(p => !(Number(p.is_busy) === 1 || p.is_busy === true));
        setTimeout(markFavButtons, 0);
        return `
            <div class="page-transition">
                <h1>Каталог оборудования</h1>
                <h2 class="sr-only">Список оборудования</h2>
                <form id="filter-form" class="filter-form" aria-label="Фильтр каталога">
                    <div style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:20px;">
                        <input type="text" name="search" placeholder="Поиск" aria-label="Поиск по названию" value="${escapeHtml(search)}">
                        <input type="number" name="min_price" placeholder="Цена от" aria-label="Минимальная цена" value="${escapeHtml(min_price)}" step="100000">
                        <input type="number" name="max_price" placeholder="Цена до" aria-label="Максимальная цена" value="${escapeHtml(max_price)}" step="100000">
                        <input type="number" name="min_term" placeholder="Срок от (мес)" aria-label="Минимальный срок лизинга" value="${escapeHtml(min_term)}">
                        <input type="number" name="max_term" placeholder="Срок до (мес)" aria-label="Максимальный срок лизинга" value="${escapeHtml(max_term)}">
                        <label class="filter-checkbox"><input type="checkbox" id="available_only" name="available_only" value="1" ${availableOnly ? 'checked' : ''}> Только доступные</label>
                        <button type="submit"><i class="fas fa-filter"></i> Применить</button>
                    </div>
                </form>
                <section class="product-grid" aria-label="Каталог оборудования">
                    ${products.map((p, i) => renderProductCard(p, true, i < 4, i >= 12 ? 'catalog-hidden' : '')).join('')}
                </section>
                ${products.length > 12 ? `<button type="button" id="load-more" class="btn load-more">Показать ещё (${products.length - 12})</button>` : ''}
            </div>
        `;
    },
    
    product: async (params) => {
        const id = params.id;
        const product = await getProduct(id);
        if (!product) return '<div class="error">Товар не найден</div>';
        const price = parseFloat(product.price);
        const advancePercent = parseFloat(product.advance_percent) || 10;
        const residualPercent = parseFloat(product.residual_percent) || 20;
        const lease_term_min = parseInt(product.lease_term_min);
        const lease_term_max = parseInt(product.lease_term_max);
        const isBusy = Number(product.is_busy) === 1 || product.is_busy === true;
        setTimeout(markFavButtons, 0);
        const savedTerm = sessionStorage.getItem('selected_term_' + id);
        let defaultTerm = lease_term_min;
        if (savedTerm) defaultTerm = Math.min(lease_term_max, Math.max(lease_term_min, parseInt(savedTerm)));
        const advance = price * advancePercent / 100;
        const residual = price * residualPercent / 100;
        let amountToLease = price - advance - residual;
        if (amountToLease <= 0) amountToLease = price * 0.7;
        const defaultPayment = amountToLease / defaultTerm;
        const imageFile = escapeHtml(product.image || 'placeholder.jpg');
        const imageBase = imageFile.replace(/\.[^.]+$/, '');
        return `
            <div class="page-transition">
                <h1>${escapeHtml(product.name)}</h1>
                <article class="product-detail-layout" aria-label="${escapeHtml(product.name)}">
                    <picture class="product-detail-picture">
                        <source type="image/webp" srcset="uploads/${imageBase}.webp">
                        <img class="product-detail-img" src="uploads/${imageFile}" alt="${escapeHtml(product.name)}" loading="eager" fetchpriority="high" decoding="async" width="600" height="400">
                    </picture>
                    <div style="flex:1;">
                        <p>${escapeHtml(product.description)}</p>
                        <p><strong>Полная стоимость:</strong> ${formatPrice(price)} ₽</p>
                        <p><strong>Аванс (${advancePercent}%):</strong> ${formatPrice(advance)} ₽</p>
                        <p><strong>Остаточная стоимость (${residualPercent}%):</strong> ${formatPrice(residual)} ₽</p>
                        <p class="buyout-note">Остаточная стоимость рассчитана для конкретной единицы техники и вносится при выкупе в конце срока договора.</p>
                        <div class="calculator">
                            <h2>Калькулятор лизинга</h2>
                            <label for="term-slider">Срок лизинга, месяцев:
                                <output id="term-value" for="term-slider">${defaultTerm}</output>
                            </label>
                            <input type="range" id="term-slider"
                                   min="${lease_term_min}" max="${lease_term_max}" value="${defaultTerm}" step="1"
                                   aria-describedby="payment-display">
                            <p><strong>Ежемесячный платёж:</strong> <output id="payment-display" aria-live="polite">${formatPrice(defaultPayment)}</output> ₽</p>
                        </div>
                        ${isBusy ? '<p style="color:#b45309;font-weight:700;margin-top:1rem;">Этот товар уже оформлен другим клиентом или находится в обработке.</p>' : ''}
                        <div style="margin-top:1.5rem;">
                            <button ${isBusy ? 'disabled' : ''} onclick="${isBusy ? 'return false;' : `addToCartAction(${id})`}"><i class="fas fa-cart-plus"></i> ${isBusy ? 'Недоступен' : 'В корзину'}</button>
                            <button class="fav-btn" data-fav-product="${id}" data-fav-label="1" onclick="toggleFavAction(${id}, this)" style="background:var(--secondary-emerald);"><i class="fas fa-heart"></i> В избранное</button>
                        </div>
                    </div>
                </article>
            </div>
        `;
    },
    
    cart: async () => {
        const auth = await checkAuth();
        if (!auth.loggedIn) return '<div class="error">Для просмотра корзины <a href="#/login">войдите</a></div>';
        const cart = await getCart();
        if (!cart.items || cart.items.length === 0) return '<h1>Корзина пуста</h1><p><a href="#/catalog">Перейти в каталог</a></p>';
        
        let form = `<h1>Корзина</h1><form id="order-form"><div class="cart-list">`;
        for (const item of cart.items) {
            let selectedTerm = item.selected_lease_term || sessionStorage.getItem('selected_term_' + item.product_id);
            if (!selectedTerm) selectedTerm = item.lease_term_min;
            selectedTerm = parseInt(selectedTerm);
            const price = parseFloat(item.price);
            const advancePercent = parseFloat(item.advance_percent) || 10;
            const residualPercent = parseFloat(item.residual_percent) || 20;
            const advance = price * advancePercent / 100;
            const residual = price * residualPercent / 100;
            let amountToLease = price - advance - residual;
            if (amountToLease <= 0) amountToLease = price * 0.7;
            const payment = amountToLease / selectedTerm;
            const total = payment * selectedTerm;
            form += `<div class="cart-item-card">
                <div class="cart-item-head">
                    <img src="uploads/${escapeHtml(item.image || 'placeholder.jpg')}" alt="${escapeHtml(item.name)}">
                    <a href="#/product/${item.product_id}" class="cart-item-name">${escapeHtml(item.name)}</a>
                </div>
                <div class="cart-item-row"><span>Ежемесячный платёж:</span> <strong><span class="payment-display" data-cart-id="${item.cart_id}">${formatPrice(payment)}</span> ₽</strong></div>
                <div class="cart-item-row"><span>Срок (мес):</span> <input type="number" class="cart-item-term" data-cart-id="${item.cart_id}" data-product-id="${item.product_id}" 
                           min="${item.lease_term_min}" max="${item.lease_term_max}" value="${selectedTerm}" 
                           data-price="${price}" data-advance="${advancePercent}" data-residual="${residualPercent}"></div>
                <div class="cart-item-row"><span>Сумма договора:</span> <strong><span class="total-display" data-cart-id="${item.cart_id}">${formatPrice(total)}</span> ₽</strong></div>
                <button type="button" class="btn-small remove-cart-item" data-cart-id="${item.cart_id}"><i class="fas fa-trash"></i> Удалить</button>
            </div>`;
        }
        form += `</div><button type="submit" class="btn"><i class="fas fa-file-signature"></i> Оформить договор</button></form>`;
        
        setTimeout(() => {
            const orderForm = document.getElementById('order-form');
            if (orderForm && !orderForm._listener) {
                orderForm.addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const items = [];
                    document.querySelectorAll('.cart-item-term').forEach(input => {
                        const cartId = input.dataset.cartId;
                        let term = parseInt(input.value, 10);
                        const min = parseInt(input.min, 10);
                        const max = parseInt(input.max, 10);
                        if (!Number.isFinite(term)) term = min;
                        term = Math.max(min, Math.min(max, term));
                        items.push({ cart_id: parseInt(cartId, 10), lease_term: term });
                    });
                    try {
                        const res = await createOrder(items);
                        if (res.success) {
                            showToast('Заявка отправлена!', 'success');
                            router.navigate('/profile');
                        } else showToast(res.message, 'error');
                    } catch(e) { showToast('Ошибка: ' + e.message, 'error'); }
                });
                orderForm._listener = true;
            }
        }, 50);
        return form;
    },
    
    favorites: async () => {
        const auth = await checkAuth();
        if (!auth.loggedIn) return '<div class="error">Для просмотра избранного <a href="#/login">войдите</a></div>';
        const favs = await getFavorites();
        if (!favs.length) return '<h1>Избранное</h1><p>Здесь будут избранные товары</p>';
        return `<h1>Избранное</h1><div class="product-grid">${favs.map(fav => {
            const isBusy = Number(fav.is_busy) === 1 || fav.is_busy === true;
            return `
            <div class="product-card">
                <img src="uploads/${escapeHtml(fav.image || 'placeholder.jpg')}" alt="${escapeHtml(fav.name)}">
                <h3>${escapeHtml(fav.name)}</h3>
                <p>${escapeHtml((fav.description || '').substring(0, 100))}${fav.description ? '...' : ''}</p>
                <div class="price">${formatPrice(fav.price || 0)} ₽</div>
                <div class="monthly">от ${formatPrice(fav.monthly_payment || 0)} ₽/мес</div>
                <div class="busy-badge-slot">${isBusy ? '<div class="busy-badge"><i class="fas fa-lock"></i> В лизинге / недоступен</div>' : '<div class="busy-badge busy-badge--placeholder" aria-hidden="true">&nbsp;</div>'}</div>
                <div class="card-buttons fav-card-buttons">
                    <button class="btn-small" onclick="goToProduct(${fav.product_id})">Перейти</button>
                    <button class="btn-small" onclick="removeFavItem(${fav.fav_id})">Удалить</button>
                </div>
            </div>`;
        }).join('')}</div>`;
    },
    
    profile: async () => {
        const auth = await checkAuth();
        if (!auth.loggedIn) return '<div class="error">Необходимо <a href="#/login">войти</a></div>';
        const orders = await getUserOrders();
        const statusMap = { 'new':'Новая','approved':'Одобрена','active':'Активен','returned':'Возвращён','bought_out':'Выкуплен','expired':'Просрочен' };
        let html = '<h2>Мои договоры лизинга</h2><div class="table-responsive"><table class="profile-table"><thead><tr><th>№ договора</th><th>Оборудование</th><th>Статус</th><th>Срок</th><th>Платёж/мес</th><th>Общая сумма</th><th>Выплачено</th><th>След. платёж</th><th>Дата окончания</th><th>Действия</th></tr></thead><tbody>';
        if (!orders.length) html += '<tr><td colspan="10">Нет договоров</td></tr>';
        for (const order of orders) {
            const monthly = parseFloat(order.monthly_payment);
            const total = parseFloat(order.total_amount);
            const paid = parseFloat(order.paid_amount) || 0;
            html += `<tr>
                <td data-label="Договор">${escapeHtml(order.contract_number)}</td>
                <td data-label="Оборудование">${escapeHtml(order.product_name)}</td>
                <td data-label="Статус"><span class="status-${order.status}">${statusMap[order.status] || order.status}</span></td>
                <td data-label="Срок">${order.lease_term} мес.</td>
                <td data-label="Платёж">${formatPrice(monthly)} ₽</td>
                <td data-label="Всего">${formatPrice(total)} ₽</td>
                <td data-label="Выплачено">${formatPrice(paid)} ₽</td>
                <td data-label="След. платёж">${order.next_payment_date ? escapeHtml(order.next_payment_date) : '-'}</td>
                <td data-label="Окончание">${order.end_date || '-'}</td>
                <td data-label="Действия">${renderOrderActions(order)}</td>
            </tr>`;
        }
        html += '</tbody></table></div>';
        html += await renderPaymentsTable();
        html += await renderRequestsTable();
        return `<div class="page-transition"><h1>Личный кабинет</h1><p>Здравствуйте, ${escapeHtml(auth.name)}!</p>${html}</div>`;
    },
    
    login: async () => {
        if ((await checkAuth()).loggedIn) { router.navigate('/profile'); return ''; }
        return `
            <div class="page-transition">
                <h1>Вход / Регистрация</h1>
                <div id="auth-error" class="error" style="display:none"></div>
                <div class="auth-grid">
                    <div><h2>Вход</h2><form id="login-form"><input type="email" name="email" placeholder="Email" required><input type="password" name="password" placeholder="Пароль" required><button type="submit"><i class="fas fa-sign-in-alt"></i> Войти</button></form></div>
                    <div><h2>Регистрация</h2><form id="register-form"><input type="text" name="name" placeholder="Имя" required><input type="email" name="email" placeholder="Email" required><input type="text" name="phone" placeholder="Телефон"><input type="password" name="password" placeholder="Пароль" required><button type="submit"><i class="fas fa-user-plus"></i> Зарегистрироваться</button></form></div>
                </div>
            </div>
        `;
    },
    
    admin: async () => {
        const auth = await checkAuth();
        if (!auth.loggedIn || auth.role !== 'admin') return '<div class="error">Доступ запрещён</div>';
        let orders = [], products = [], requests = [];
        try { orders = await adminGetOrders(); } catch(e){}
        try { products = await adminGetProducts(); } catch(e){}
        try { requests = await adminGetRequests(); } catch(e){}
        
        const renderOrders = () => {
            let html = '<h2>Договоры</h2><div class="table-responsive"><table class="admin-table"><thead>'
                + '<tr><th>№ договора</th><th>Клиент</th><th>Оборудование</th><th>Срок</th><th>Сумма</th><th>Выплачено</th><th>Статус</th><th>Дата окончания</th><th>Действия</th></tr>'
                + '</thead><tbody>';
            for (let o of orders) {
                html += `<tr>
                    <td data-label="Договор">${escapeHtml(o.contract_number)}</td>
                    <td data-label="Клиент"><span class="client-info"><strong>${escapeHtml(o.user_name)}</strong><small>${escapeHtml(o.user_email)}</small></span></td>
                    <td data-label="Оборудование">${escapeHtml(o.product_name)}</td>
                    <td data-label="Срок">${o.lease_term} мес.</td>
                    <td data-label="Сумма">${formatPrice(o.total_amount)} ₽</td>
                    <td data-label="Выплачено">${formatPrice(o.paid_amount || 0)} ₽</td>
                    <td data-label="Статус">
                        <select class="order-status" data-id="${o.id}">
                            <option value="new" ${o.status === 'new' ? 'selected' : ''}>Новая</option>
                            <option value="approved" ${o.status === 'approved' ? 'selected' : ''}>Одобрена</option>
                            <option value="active" ${o.status === 'active' ? 'selected' : ''}>Активен</option>
                            <option value="returned" ${o.status === 'returned' ? 'selected' : ''}>Возвращён</option>
                            <option value="bought_out" ${o.status === 'bought_out' ? 'selected' : ''}>Выкуплен</option>
                            <option value="expired" ${o.status === 'expired' ? 'selected' : ''}>Просрочен</option>
                        </select>
                    </td>
                    <td data-label="Окончание"><input type="date" class="order-end-date" data-id="${o.id}" value="${o.end_date || ''}" style="width:140px;" title="Оставьте пустым при активации — дата окончания рассчитается автоматически"></td>
                    <td data-label="Действия" class="actions-cell">
                        <span class="actions-group">
                            <button class="view-payments-btn btn-small" data-id="${o.id}">Платежи</button>
                            <button class="save-order-btn btn-small" data-id="${o.id}">Сохранить</button>
                        </span>
                    </td>
                </tr>`;
            }
            html += '</tbody></table></div>';
            return html;
        };
        
        const renderProducts = () => {
            let html = `<div style="display:flex; justify-content:space-between; align-items:center; gap:1rem; flex-wrap:wrap; margin-bottom:0.75rem;"><h2 style="margin:0;">Товары</h2><button id="add-product-btn" class="btn">+ Добавить</button></div>
                        <div class="table-responsive"><table class="admin-table"><thead><tr><th>ID</th><th>Фото</th><th>Название</th><th>Цена</th><th>Аванс %</th><th>Остаток %</th><th>Статус</th><th>Действия</th></tr></thead><tbody>`;
            for (let p of products) {
                html += `<tr>
                    <td data-label="ID">${p.id}</td>
                    <td data-label="Фото"><img src="uploads/${escapeHtml(p.image || 'placeholder.jpg')}" style="width:64px;height:64px;object-fit:cover;border-radius:10px;"></td>
                    <td data-label="Название">${escapeHtml(p.name)}</td>
                    <td data-label="Цена"><span class="rub-cell">${formatPrice(p.price)}&nbsp;₽</span></td>
                    <td data-label="Аванс">${p.advance_percent} %</td>
                    <td data-label="Остаток">${p.residual_percent} %</td>
                    <td data-label="Статус">${p.status==1?'Активен':'Неактивен'}</td>
                    <td data-label="Действия" class="actions-cell">
                        <span class="actions-group">
                            <button class="edit-product-btn btn-small" data-id="${p.id}" title="Редактировать"><i class="fas fa-edit"></i> Изменить</button>
                            <button class="delete-product-btn btn-small btn-danger" data-id="${p.id}" title="Удалить"><i class="fas fa-trash"></i> Удалить</button>
                        </span>
                    </td>
                </tr>`;
            }
            html += '</tbody></table></div>';
            return html;
        };
        
        const renderRequests = () => {
            let html = '<h2>Запросы клиентов</h2><div class="table-responsive"><table class="admin-table"><thead><tr><th>Клиент</th><th>Оборудование</th><th>Договор</th><th>Тип</th><th>Срок</th><th>Статус</th><th>Дата</th><th>Действие</th></tr></thead><tbody>';
            for (let r of requests) {
                const typeLabel = r.request_type==='extend'?'Продление':(r.request_type==='return'?'Возврат':'Выкуп');
                const monthsLabel = r.request_type==='extend' && r.requested_months ? (r.requested_months + ' мес.') : '—';
                html += `<tr>
                    <td data-label="Клиент">${escapeHtml(r.user_name)}</td>
                    <td data-label="Оборудование">${escapeHtml(r.product_name)}</td>
                    <td data-label="Договор"><span class="contract-number" title="${escapeHtml(r.contract_number || '')}">${escapeHtml(r.contract_number || '')}</span></td>
                    <td data-label="Тип">${typeLabel}</td>
                    <td data-label="Срок">${monthsLabel}</td>
                    <td data-label="Статус"><select class="request-status" data-id="${r.id}">
                        <option value="pending" ${r.status==='pending'?'selected':''}>Ожидает</option>
                        <option value="approved" ${r.status==='approved'?'selected':''}>Одобрен</option>
                        <option value="rejected" ${r.status==='rejected'?'selected':''}>Отклонён</option>
                    </select></td>
                    <td data-label="Дата">${r.created_at || ''}</td>
                    <td data-label="Действие" class="actions-cell"><span class="actions-group"><button class="save-request-btn btn-small" data-id="${r.id}">Сохранить</button></span></td>
                </tr>`;
            }
            html += '</tbody></table></div>';
            return html;
        };
        
        const getProductModal = () => `
            <div id="product-modal" style="display:none; position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.5); z-index:1000; align-items:center; justify-content:center;">
                <div class="product-modal-content" style="background:white; max-width:600px; width:90%; max-height:90vh; overflow:auto; border-radius:24px; padding:2rem;">
                    <h3 id="modal-title">Новый товар</h3>
                    <form id="product-form" enctype="multipart/form-data">
                        <input type="hidden" name="id" value="0">
                        <label>Название</label><input type="text" name="name" required>
                        <label>Описание</label><textarea name="description" rows="3"></textarea>
                        <label>Полная стоимость (₽)</label><input type="number" name="price" step="0.01" required>
                        <label>Ежемесячный платёж (каталог)</label><input type="number" name="monthly_payment" step="0.01" required>
                        <label>Мин. срок (мес)</label><input type="number" name="lease_term_min" required>
                        <label>Макс. срок (мес)</label><input type="number" name="lease_term_max" required>
                        <label>Аванс (%)</label><input type="number" name="advance_percent" step="0.1" value="10" required>
                        <label>Остаточная стоимость (%)</label><input type="number" name="residual_percent" step="0.1" value="20" required>
                        <label>Статус</label><select name="status"><option value="1">Активен</option><option value="0">Неактивен</option></select>
                        <label>Изображение (файл)</label><input type="file" name="image_file" accept="image/jpeg,image/png,image/webp">
                        <label>Или URL изображения</label><input type="text" name="image_url" placeholder="https://example.com/photo.jpg">
                        <input type="hidden" name="existing_image" value="">
                        <div class="current-image-preview"></div>
                        <div class="product-form-actions"><button type="submit" class="btn">Сохранить</button><button type="button" id="close-modal" class="btn-outline">Отмена</button></div>
                    </form>
                </div>
            </div>`;
        
        let html = `<div class="page-transition"><h1>Админ-панель</h1><div class="admin-tabs"><button class="admin-tab active" data-tab="orders">Договоры</button><button class="admin-tab" data-tab="products">Товары</button><button class="admin-tab" data-tab="requests">Запросы</button></div>
            <div id="orders-panel" class="admin-panel">${renderOrders()}</div>
            <div id="products-panel" class="admin-panel" style="display:none;">${renderProducts()}</div>
            <div id="requests-panel" class="admin-panel" style="display:none;">${renderRequests()}</div>
            ${getProductModal()}
        </div>`;
        
        setTimeout(() => {
            // Вкладки
            document.querySelectorAll('.admin-tab').forEach(tab => {
                tab.onclick = () => {
                    document.querySelectorAll('.admin-tab').forEach(t=>t.classList.remove('active'));
                    tab.classList.add('active');
                    const target = tab.dataset.tab;
                    document.getElementById('orders-panel').style.display = target==='orders'?'block':'none';
                    document.getElementById('products-panel').style.display = target==='products'?'block':'none';
                    document.getElementById('requests-panel').style.display = target==='requests'?'block':'none';
                    if (target === 'products') {
                        adminGetProducts().then(newProducts => {
                            products = newProducts;
                            document.getElementById('products-panel').innerHTML = renderProducts();
                            attachProductHandlers();
                        });
                    }
                };
            });
            // Сохранение заказов
            document.querySelectorAll('.save-order-btn').forEach(btn => {
                btn.onclick = async () => {
                    const id = btn.dataset.id;
                    const status = document.querySelector(`.order-status[data-id="${id}"]`).value;
                    const end_date = document.querySelector(`.order-end-date[data-id="${id}"]`).value;
                    const res = await adminUpdateOrderStatus(id, status, end_date);
                    showToast(res.success ? 'Сохранено' : 'Ошибка', res.success ? 'success' : 'error');
                };
            });
            // Обработчик кнопок Платежи
            document.querySelectorAll('.view-payments-btn').forEach(btn => {
                btn.onclick = async () => {
                    const orderId = btn.dataset.id;
                    try {
                        const payments = await adminGetOrderPayments(orderId);
                        let modalHtml = `
                            <div id="payments-modal" style="position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.5); z-index:2000; display:flex; align-items:center; justify-content:center;">
                                <div class="payments-modal-content" style="background:white; max-width:600px; width:90%; border-radius:24px; padding:2rem; max-height:80vh; overflow:auto;">
                                    <h3>Платежи по договору</h3>
                                    <table class="admin-table payments-modal-table"><thead><tr><th>Дата</th><th>Сумма</th></tr></thead><tbody>
                        `;
                        if (payments && payments.length) {
                            for (let p of payments) {
                                modalHtml += `<tr><td data-label="Дата">${p.payment_date}</td><td data-label="Сумма">${formatPrice(p.amount)} ₽</td></tr>`;
                            }
                        } else {
                            modalHtml += `<tr><td colspan="2">Нет платежей</td></tr>`;
                        }
                        modalHtml += `</tbody></table><button id="close-payments-modal" class="btn-outline" style="margin-top:1rem;">Закрыть</button></div></div>`;
                        document.body.insertAdjacentHTML('beforeend', modalHtml);
                        const modal = document.getElementById('payments-modal');
                        const closeBtn = document.getElementById('close-payments-modal');
                        closeBtn.onclick = () => modal.remove();
                        modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
                    } catch(e) {
                        showToast('Ошибка загрузки платежей', 'error');
                    }
                };
            });
            // Сохранение запросов
            document.querySelectorAll('.save-request-btn').forEach(btn => {
                btn.onclick = async () => {
                    const id = btn.dataset.id;
                    const status = document.querySelector(`.request-status[data-id="${id}"]`).value;
                    const res = await adminUpdateRequestStatus(id, status);
                    showToast(res.success ? 'Сохранено' : 'Ошибка', res.success ? 'success' : 'error');
                };
            });
            // Управление товарами
            const attachProductHandlers = () => {
                const addBtn = document.getElementById('add-product-btn');
                if (addBtn) {
                    addBtn.onclick = () => {
                        const modal = document.getElementById('product-modal');
                        const form = document.getElementById('product-form');
                        form.reset();
                        document.querySelector('#product-modal input[name="id"]').value = 0;
                        document.querySelector('#product-modal .current-image-preview').innerHTML = '';
                        document.getElementById('modal-title').innerText = 'Новый товар';
                        modal.style.display = 'flex';
                    };
                }
                document.querySelectorAll('.edit-product-btn').forEach(btn => {
                    btn.onclick = async () => {
                        const id = parseInt(btn.dataset.id);
                        const freshProducts = await adminGetProducts();
                        const product = freshProducts.find(p => p.id == id);
                        if (product) {
                            const modal = document.getElementById('product-modal');
                            modal.querySelector('input[name="id"]').value = product.id;
                            modal.querySelector('input[name="name"]').value = product.name;
                            modal.querySelector('textarea[name="description"]').value = product.description || '';
                            modal.querySelector('input[name="price"]').value = product.price;
                            modal.querySelector('input[name="monthly_payment"]').value = product.monthly_payment;
                            modal.querySelector('input[name="lease_term_min"]').value = product.lease_term_min;
                            modal.querySelector('input[name="lease_term_max"]').value = product.lease_term_max;
                            modal.querySelector('input[name="advance_percent"]').value = product.advance_percent;
                            modal.querySelector('input[name="residual_percent"]').value = product.residual_percent;
                            modal.querySelector('select[name="status"]').value = product.status;
                            modal.querySelector('input[name="existing_image"]').value = product.image;
                            const previewDiv = modal.querySelector('.current-image-preview');
                            previewDiv.innerHTML = product.image ? `<img src="uploads/${product.image}" style="max-width:100px; margin-bottom:10px;">` : '';
                            document.getElementById('modal-title').innerText = 'Редактирование товара';
                            modal.style.display = 'flex';
                        } else {
                            showToast('Товар не найден', 'error');
                        }
                    };
                });
                document.querySelectorAll('.delete-product-btn').forEach(btn => {
                    btn.onclick = async () => {
                        if (confirm('Удалить товар?')) {
                            await adminDeleteProduct(parseInt(btn.dataset.id));
                            showToast('Товар удалён', 'success');
                            const newProducts = await adminGetProducts();
                            products = newProducts;
                            document.getElementById('products-panel').innerHTML = renderProducts();
                            attachProductHandlers();
                        }
                    };
                });
            };
            attachProductHandlers();
            
            const productForm = document.getElementById('product-form');
            const modal = document.getElementById('product-modal');
            const closeModal = document.getElementById('close-modal');
            if (productForm) {
                productForm.onsubmit = async (e) => {
                    e.preventDefault();
                    const fd = new FormData(productForm);
                    const res = await adminSaveProduct(fd);
                    if (res.success) {
                        showToast('Сохранено', 'success');
                        modal.style.display = 'none';
                        const newProducts = await adminGetProducts();
                        products = newProducts;
                        document.getElementById('products-panel').innerHTML = renderProducts();
                        attachProductHandlers();
                    } else {
                        showToast(res.message || 'Ошибка сохранения', 'error');
                    }
                };
            }
            if (closeModal) closeModal.onclick = () => modal.style.display = 'none';
            modal.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
        }, 100);
        return html;
    }
};

// Разбор адреса и поиск маршрута вынесены из метода навигации
function parsePath(path) {
    const parts = path.split('?');
    const query = {};
    new URLSearchParams(parts[1] || '').forEach((v, k) => { query[k] = v; });
    return { cleanPath: parts[0], query };
}

function resolveRoute(routes, cleanPath) {
    for (const route in routes) {
        const regex = new RegExp('^' + route.replace(/:[^\s/]+/g, '([\\w-]+)') + '$');
        const match = cleanPath.match(regex);
        if (match) {
            const keys = (route.match(/:[^\s/]+/g) || []).map(k => k.slice(1));
            const routeParams = {};
            keys.forEach((k, idx) => { routeParams[k] = match[idx + 1]; });
            return { matched: routes[route], routeParams };
        }
    }
    return { matched: 'home', routeParams: {} };
}

// Роутер
class Router {
    constructor() {
        this.routes = {
            '/':'home','/about':'about','/catalog':'catalog','/product/:id':'product',
            '/cart':'cart','/favorites':'favorites','/profile':'profile','/login':'login',
            '/contacts':'contacts','/delivery':'delivery','/admin':'admin'
        };
        window.addEventListener('hashchange', () => this.handleHash());
        this.handleHash();
    }
    handleHash() {
        let hash = window.location.hash.slice(1);
        if (!hash || hash === '') hash = '/';
        this.navigate(hash);
    }
    async navigate(path, params = {}) {
        const { cleanPath, query } = parsePath(path);
        const { matched, routeParams } = resolveRoute(this.routes, cleanPath);
        const pageFunc = pages[matched];
        if (!pageFunc) { document.getElementById('app').innerHTML = '<h1>404</h1>'; return; }
        const robotsMeta = document.querySelector('meta[name="robots"]');
        if (robotsMeta) {
            const privateRoutes = ['/cart', '/favorites', '/profile', '/admin', '/login'];
            robotsMeta.setAttribute('content', privateRoutes.includes(cleanPath) ? 'noindex, nofollow' : 'index, follow');
        }
        if (matched !== 'product') updatePageMeta(null);
        document.getElementById('app').innerHTML = '<div class="loader-container"><div class="loader"></div></div>';
        try {
            const html = await pageFunc({ ...params, ...query, ...routeParams });
            document.getElementById('app').innerHTML = html;
            attachFormHandlers();
            if (matched === 'product') {
                const productId = routeParams.id;
                if (productId) {
                    const prod = await getProduct(productId);
                    if (prod) {
                        setTimeout(() => initProductCalculator(prod), 50);
                        updatePageMeta(prod);
                    }
                }
            }
            this.updateActiveLinks();
            this.updateAuthNav();
            window.scrollTo(0,0);
        } catch(e) { console.error(e); document.getElementById('app').innerHTML = `<div class="error">Ошибка: ${e.message}</div>`; }
    }
    updateActiveLinks() {
        let currentHash = window.location.hash.slice(1) || '/';
        document.querySelectorAll('nav a').forEach(a => {
            let href = a.getAttribute('href');
            if (href === `#${currentHash}`) a.classList.add('active');
            else a.classList.remove('active');
        });
    }
    async updateAuthNav() {
        const authNav = document.getElementById('auth-nav');
        const adminNav = document.getElementById('admin-nav');
        try {
            const auth = await checkAuth();
            if (auth.loggedIn) {
                authNav.innerHTML = `
                    <span class="user-menu">
                        <a href="#" id="user-menu-toggle" class="user-menu-toggle" aria-expanded="false"><i class="fas fa-user-circle"></i> ${escapeHtml(auth.name)} <i class="fas fa-chevron-down" style="font-size:0.7rem;margin-left:4px;"></i></a>
                        <span class="user-dropdown" id="user-dropdown" style="display:none;">
                            <a href="#/profile" rel="nofollow"><i class="fas fa-user"></i> Личный кабинет</a>
                            ${auth.role === 'admin' ? '<a href="#/admin" rel="nofollow"><i class="fas fa-user-shield"></i> Админка</a>' : ''}
                            <a href="javascript:void(0)" id="logout-btn" rel="nofollow"><i class="fas fa-sign-out-alt"></i> Выход</a>
                        </span>
                    </span>
                `;
                const toggle = document.getElementById('user-menu-toggle');
                const dropdown = document.getElementById('user-dropdown');
                if (toggle && dropdown) {
                    toggle.addEventListener('click', (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const show = dropdown.style.display === 'none';
                        dropdown.style.display = show ? 'block' : 'none';
                        toggle.setAttribute('aria-expanded', show ? 'true' : 'false');
                    });
                    document.addEventListener('click', (e) => {
                        if (!authNav.contains(e.target)) {
                            dropdown.style.display = 'none';
                            toggle.setAttribute('aria-expanded', 'false');
                        }
                    });
                    dropdown.querySelectorAll('a').forEach(a => {
                        a.addEventListener('click', () => {
                            dropdown.style.display = 'none';
                            toggle.setAttribute('aria-expanded', 'false');
                            document.getElementById('mainNav')?.classList.remove('show');
                        });
                    });
                }
                const logoutBtn = document.getElementById('logout-btn');
                if (logoutBtn) logoutBtn.addEventListener('click', async(e) => { e.preventDefault(); await logout(); router.navigate('/'); });
                // Пункт «Админка» в основном меню больше не дублируем
                adminNav.style.display = 'none';
            } else {
                authNav.innerHTML = `<li><a href="#/login" rel="nofollow"><i class="fas fa-sign-in-alt"></i> Вход</a></li>`;
                adminNav.style.display = 'none';
            }
        } catch(e) { console.error(e); }
    }
}

const router = new Router();

// Обработка кликов по ссылкам с хэшем
document.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (link && link.getAttribute('href') && link.getAttribute('href').startsWith('#')) {
        e.preventDefault();
        const hash = link.getAttribute('href').slice(1);
        window.location.hash = hash || '/';
    }
});
// Мобильное меню
document.getElementById('mobileMenuToggle')?.addEventListener('click', () => {
    const nav = document.getElementById('mainNav');
    const opened = nav?.classList.toggle('show');
    document.getElementById('mobileMenuToggle')?.setAttribute('aria-expanded', opened ? 'true' : 'false');
});
document.querySelectorAll('#mainNav a').forEach(a => {
    a.addEventListener('click', () => {
        document.getElementById('mainNav')?.classList.remove('show');
        document.getElementById('mobileMenuToggle')?.setAttribute('aria-expanded', 'false');
    });
});
// Любой переход по хэшу закрывает мобильное меню
window.addEventListener('hashchange', () => {
    document.getElementById('mainNav')?.classList.remove('show');
    document.getElementById('mobileMenuToggle')?.setAttribute('aria-expanded', 'false');
});
// Инициализация
document.addEventListener('DOMContentLoaded', () => router.updateAuthNav());
