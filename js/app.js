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

// Цели Яндекс Метрики (учебный идентификатор счётчика)
const YM_COUNTER_ID = 115200628;
function reachGoal(name) {
    if (typeof window.ym === 'function') {
        window.ym(YM_COUNTER_ID, 'reachGoal', name);
    }
}

// Инлайн-иконки (вместо внешнего Font Awesome)
const ICONS = {
"arrow-right": "<path d=\"M438.6 278.6c12.5-12.5 12.5-32.8 0-45.3l-160-160c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L338.8 224 32 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l306.7 0L233.4 393.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l160-160z\"/>",
"bars": "<path d=\"M0 96C0 78.3 14.3 64 32 64l384 0c17.7 0 32 14.3 32 32s-14.3 32-32 32L32 128C14.3 128 0 113.7 0 96zM0 256c0-17.7 14.3-32 32-32l384 0c17.7 0 32 14.3 32 32s-14.3 32-32 32L32 288c-17.7 0-32-14.3-32-32zM448 416c0 17.7-14.3 32-32 32L32 448c-17.7 0-32-14.3-32-32s14.3-32 32-32l384 0c17.7 0 32 14.3 32 32z\"/>",
"box-open": "<path d=\"M58.9 42.1c3-6.1 9.6-9.6 16.3-8.7L320 64 564.8 33.4c6.7-.8 13.3 2.7 16.3 8.7l41.7 83.4c9 17.9-.6 39.6-19.8 45.1L439.6 217.3c-13.9 4-28.8-1.9-36.2-14.3L320 64 236.6 203c-7.4 12.4-22.3 18.3-36.2 14.3L37.1 170.6c-19.3-5.5-28.8-27.2-19.8-45.1L58.9 42.1zM321.1 128l54.9 91.4c14.9 24.8 44.6 36.6 72.5 28.6L576 211.6l0 167c0 22-15 41.2-36.4 46.6l-204.1 51c-10.2 2.6-20.9 2.6-31 0l-204.1-51C79 419.7 64 400.5 64 378.5l0-167L191.6 248c27.8 8 57.6-3.8 72.5-28.6L318.9 128l2.2 0z\"/>",
"building": "<path d=\"M48 0C21.5 0 0 21.5 0 48L0 464c0 26.5 21.5 48 48 48l96 0 0-80c0-26.5 21.5-48 48-48s48 21.5 48 48l0 80 96 0c26.5 0 48-21.5 48-48l0-416c0-26.5-21.5-48-48-48L48 0zM64 240c0-8.8 7.2-16 16-16l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32zm112-16l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32c0-8.8 7.2-16 16-16zm80 16c0-8.8 7.2-16 16-16l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32zM80 96l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32c0-8.8 7.2-16 16-16zm80 16c0-8.8 7.2-16 16-16l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32zM272 96l32 0c8.8 0 16 7.2 16 16l0 32c0 8.8-7.2 16-16 16l-32 0c-8.8 0-16-7.2-16-16l0-32c0-8.8 7.2-16 16-16z\"/>",
"cart-plus": "<path d=\"M0 24C0 10.7 10.7 0 24 0L69.5 0c22 0 41.5 12.8 50.6 32l411 0c26.3 0 45.5 25 38.6 50.4l-41 152.3c-8.5 31.4-37 53.3-69.5 53.3l-288.5 0 5.4 28.5c2.2 11.3 12.1 19.5 23.6 19.5L488 336c13.3 0 24 10.7 24 24s-10.7 24-24 24l-288.3 0c-34.6 0-64.3-24.6-70.7-58.5L77.4 54.5c-.7-3.8-4-6.5-7.9-6.5L24 48C10.7 48 0 37.3 0 24zM128 464a48 48 0 1 1 96 0 48 48 0 1 1 -96 0zm336-48a48 48 0 1 1 0 96 48 48 0 1 1 0-96zM252 160c0 11 9 20 20 20l44 0 0 44c0 11 9 20 20 20s20-9 20-20l0-44 44 0c11 0 20-9 20-20s-9-20-20-20l-44 0 0-44c0-11-9-20-20-20s-20 9-20 20l0 44-44 0c-11 0-20 9-20 20z\"/>",
"chart-line": "<path d=\"M64 64c0-17.7-14.3-32-32-32S0 46.3 0 64L0 400c0 44.2 35.8 80 80 80l400 0c17.7 0 32-14.3 32-32s-14.3-32-32-32L80 416c-8.8 0-16-7.2-16-16L64 64zm406.6 86.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L320 210.7l-57.4-57.4c-12.5-12.5-32.8-12.5-45.3 0l-112 112c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L240 221.3l57.4 57.4c12.5 12.5 32.8 12.5 45.3 0l128-128z\"/>",
"chevron-down": "<path d=\"M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z\"/>",
"clock": "<path d=\"M256 0a256 256 0 1 1 0 512A256 256 0 1 1 256 0zM232 120l0 136c0 8 4 15.5 10.7 20l96 64c11 7.4 25.9 4.4 33.3-6.7s4.4-25.9-6.7-33.3L280 243.2 280 120c0-13.3-10.7-24-24-24s-24 10.7-24 24z\"/>",
"credit-card": "<path d=\"M64 32C28.7 32 0 60.7 0 96l0 32 576 0 0-32c0-35.3-28.7-64-64-64L64 32zM576 224L0 224 0 416c0 35.3 28.7 64 64 64l448 0c35.3 0 64-28.7 64-64l0-192zM112 352l64 0c8.8 0 16 7.2 16 16s-7.2 16-16 16l-64 0c-8.8 0-16-7.2-16-16s7.2-16 16-16zm112 16c0-8.8 7.2-16 16-16l128 0c8.8 0 16 7.2 16 16s-7.2 16-16 16l-128 0c-8.8 0-16-7.2-16-16z\"/>",
"envelope": "<path d=\"M48 64C21.5 64 0 85.5 0 112c0 15.1 7.1 29.3 19.2 38.4L236.8 313.6c11.4 8.5 27 8.5 38.4 0L492.8 150.4c12.1-9.1 19.2-23.3 19.2-38.4c0-26.5-21.5-48-48-48L48 64zM0 176L0 384c0 35.3 28.7 64 64 64l384 0c35.3 0 64-28.7 64-64l0-208L294.4 339.2c-22.8 17.1-54 17.1-76.8 0L0 176z\"/>",
"file-signature": "<path d=\"M64 0C28.7 0 0 28.7 0 64L0 448c0 35.3 28.7 64 64 64l256 0c35.3 0 64-28.7 64-64l0-19.3c-2.7 1.1-5.4 2-8.2 2.7l-60.1 15c-3 .7-6 1.2-9 1.4c-.9 .1-1.8 .2-2.7 .2l-64 0c-6.1 0-11.6-3.4-14.3-8.8l-8.8-17.7c-1.7-3.4-5.1-5.5-8.8-5.5s-7.2 2.1-8.8 5.5l-8.8 17.7c-2.9 5.9-9.2 9.4-15.7 8.8s-12.1-5.1-13.9-11.3L144 381l-9.8 32.8c-6.1 20.3-24.8 34.2-46 34.2L80 448c-8.8 0-16-7.2-16-16s7.2-16 16-16l8.2 0c7.1 0 13.3-4.6 15.3-11.4l14.9-49.5c3.4-11.3 13.8-19.1 25.6-19.1s22.2 7.8 25.6 19.1l11.6 38.6c7.4-6.2 16.8-9.7 26.8-9.7c15.9 0 30.4 9 37.5 23.2l4.4 8.8 8.9 0c-3.1-8.8-3.7-18.4-1.4-27.8l15-60.1c2.8-11.3 8.6-21.5 16.8-29.7L384 203.6l0-43.6-128 0c-17.7 0-32-14.3-32-32L224 0 64 0zM256 0l0 128 128 0L256 0zM549.8 139.7c-15.6-15.6-40.9-15.6-56.6 0l-29.4 29.4 71 71 29.4-29.4c15.6-15.6 15.6-40.9 0-56.6l-14.4-14.4zM311.9 321c-4.1 4.1-7 9.2-8.4 14.9l-15 60.1c-1.4 5.5 .2 11.2 4.2 15.2s9.7 5.6 15.2 4.2l60.1-15c5.6-1.4 10.8-4.3 14.9-8.4L512.1 262.7l-71-71L311.9 321z\"/>",
"filter": "<path d=\"M3.9 54.9C10.5 40.9 24.5 32 40 32l432 0c15.5 0 29.5 8.9 36.1 22.9s4.6 30.5-5.2 42.5L320 320.9 320 448c0 12.1-6.8 23.2-17.7 28.6s-23.8 4.3-33.5-3l-64-48c-8.1-6-12.8-15.5-12.8-25.6l0-79.1L9 97.3C-.7 85.4-2.8 68.8 3.9 54.9z\"/>",
"handshake": "<path d=\"M323.4 85.2l-96.8 78.4c-16.1 13-19.2 36.4-7 53.1c12.9 17.8 38 21.3 55.3 7.8l99.3-77.2c7-5.4 17-4.2 22.5 2.8s4.2 17-2.8 22.5l-20.9 16.2L512 316.8 512 128l-.7 0-3.9-2.5L434.8 79c-15.3-9.8-33.2-15-51.4-15c-21.8 0-43 7.5-60 21.2zm22.8 124.4l-51.7 40.2C263 274.4 217.3 268 193.7 235.6c-22.2-30.5-16.6-73.1 12.7-96.8l83.2-67.3c-11.6-4.9-24.1-7.4-36.8-7.4C234 64 215.7 69.6 200 80l-72 48 0 224 28.2 0 91.4 83.4c19.6 17.9 49.9 16.5 67.8-3.1c5.5-6.1 9.2-13.2 11.1-20.6l17 15.6c19.5 17.9 49.9 16.6 67.8-2.9c4.5-4.9 7.8-10.6 9.9-16.5c19.4 13 45.8 10.3 62.1-7.5c17.9-19.5 16.6-49.9-2.9-67.8l-134.2-123zM16 128c-8.8 0-16 7.2-16 16L0 352c0 17.7 14.3 32 32 32l32 0c17.7 0 32-14.3 32-32l0-224-80 0zM48 320a16 16 0 1 1 0 32 16 16 0 1 1 0-32zM544 128l0 224c0 17.7 14.3 32 32 32l32 0c17.7 0 32-14.3 32-32l0-208c0-8.8-7.2-16-16-16l-80 0zm32 208a16 16 0 1 1 32 0 16 16 0 1 1 -32 0z\"/>",
"headset": "<path d=\"M256 48C141.1 48 48 141.1 48 256l0 40c0 13.3-10.7 24-24 24s-24-10.7-24-24l0-40C0 114.6 114.6 0 256 0S512 114.6 512 256l0 144.1c0 48.6-39.4 88-88.1 88L313.6 488c-8.3 14.3-23.8 24-41.6 24l-32 0c-26.5 0-48-21.5-48-48s21.5-48 48-48l32 0c17.8 0 33.3 9.7 41.6 24l110.4 .1c22.1 0 40-17.9 40-40L464 256c0-114.9-93.1-208-208-208zM144 208l16 0c17.7 0 32 14.3 32 32l0 112c0 17.7-14.3 32-32 32l-16 0c-35.3 0-64-28.7-64-64l0-48c0-35.3 28.7-64 64-64zm224 0c35.3 0 64 28.7 64 64l0 48c0 35.3-28.7 64-64 64l-16 0c-17.7 0-32-14.3-32-32l0-112c0-17.7 14.3-32 32-32l16 0z\"/>",
"heart": "<path d=\"M47.6 300.4L228.3 469.1c7.5 7 17.4 10.9 27.7 10.9s20.2-3.9 27.7-10.9L464.4 300.4c30.4-28.3 47.6-68 47.6-109.5v-5.8c0-69.9-50.5-129.5-119.4-141C347 36.5 300.6 51.4 268 84L256 96 244 84c-32.6-32.6-79-47.5-124.6-39.9C50.5 55.6 0 115.2 0 185.1v5.8c0 41.5 17.2 81.2 47.6 109.5z\"/>",
"lock": "<path d=\"M144 144l0 48 160 0 0-48c0-44.2-35.8-80-80-80s-80 35.8-80 80zM80 192l0-48C80 64.5 144.5 0 224 0s144 64.5 144 144l0 48 16 0c35.3 0 64 28.7 64 64l0 192c0 35.3-28.7 64-64 64L64 512c-35.3 0-64-28.7-64-64L0 256c0-35.3 28.7-64 64-64l16 0z\"/>",
"newspaper": "<path d=\"M96 96c0-35.3 28.7-64 64-64l288 0c35.3 0 64 28.7 64 64l0 320c0 35.3-28.7 64-64 64L80 480c-44.2 0-80-35.8-80-80L0 128c0-17.7 14.3-32 32-32s32 14.3 32 32l0 272c0 8.8 7.2 16 16 16s16-7.2 16-16L96 96zm64 24l0 80c0 13.3 10.7 24 24 24l112 0c13.3 0 24-10.7 24-24l0-80c0-13.3-10.7-24-24-24L184 96c-13.3 0-24 10.7-24 24zm208-8c0 8.8 7.2 16 16 16l48 0c8.8 0 16-7.2 16-16s-7.2-16-16-16l-48 0c-8.8 0-16 7.2-16 16zm0 96c0 8.8 7.2 16 16 16l48 0c8.8 0 16-7.2 16-16s-7.2-16-16-16l-48 0c-8.8 0-16 7.2-16 16zM160 304c0 8.8 7.2 16 16 16l256 0c8.8 0 16-7.2 16-16s-7.2-16-16-16l-256 0c-8.8 0-16 7.2-16 16zm0 96c0 8.8 7.2 16 16 16l256 0c8.8 0 16-7.2 16-16s-7.2-16-16-16l-256 0c-8.8 0-16 7.2-16 16z\"/>",
"ruble-sign": "<path d=\"M96 32C78.3 32 64 46.3 64 64l0 192-32 0c-17.7 0-32 14.3-32 32s14.3 32 32 32l32 0 0 32-32 0c-17.7 0-32 14.3-32 32s14.3 32 32 32l32 0 0 32c0 17.7 14.3 32 32 32s32-14.3 32-32l0-32 160 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-160 0 0-32 112 0c79.5 0 144-64.5 144-144s-64.5-144-144-144L96 32zM240 256l-112 0 0-160 112 0c44.2 0 80 35.8 80 80s-35.8 80-80 80z\"/>",
"star": "<path d=\"M316.9 18C311.6 7 300.4 0 288.1 0s-23.4 7-28.8 18L195 150.3 51.4 171.5c-12 1.8-22 10.2-25.7 21.7s-.7 24.2 7.9 32.7L137.8 329 113.2 474.7c-2 12 3 24.2 12.9 31.3s23 8 33.8 2.3l128.3-68.5 128.3 68.5c10.8 5.7 23.9 4.9 33.8-2.3s14.9-19.3 12.9-31.3L438.5 329 542.7 225.9c8.6-8.5 11.7-21.2 7.9-32.7s-13.7-19.9-25.7-21.7L381.2 150.3 316.9 18z\"/>",
"trash": "<path d=\"M135.2 17.7L128 32 32 32C14.3 32 0 46.3 0 64S14.3 96 32 96l384 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-96 0-7.2-14.3C307.4 6.8 296.3 0 284.2 0L163.8 0c-12.1 0-23.2 6.8-28.6 17.7zM416 128L32 128 53.2 467c1.6 25.3 22.6 45 47.9 45l245.8 0c25.3 0 46.3-19.7 47.9-45L416 128z\"/>",
"truck": "<path d=\"M48 0C21.5 0 0 21.5 0 48L0 368c0 26.5 21.5 48 48 48l16 0c0 53 43 96 96 96s96-43 96-96l128 0c0 53 43 96 96 96s96-43 96-96l32 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l0-64 0-32 0-18.7c0-17-6.7-33.3-18.7-45.3L512 114.7c-12-12-28.3-18.7-45.3-18.7L416 96l0-48c0-26.5-21.5-48-48-48L48 0zM416 160l50.7 0L544 237.3l0 18.7-128 0 0-96zM112 416a48 48 0 1 1 96 0 48 48 0 1 1 -96 0zm368-48a48 48 0 1 1 0 96 48 48 0 1 1 0-96z\"/>",
"user": "<path d=\"M224 256A128 128 0 1 0 224 0a128 128 0 1 0 0 256zm-45.7 48C79.8 304 0 383.8 0 482.3C0 498.7 13.3 512 29.7 512l388.6 0c16.4 0 29.7-13.3 29.7-29.7C448 383.8 368.2 304 269.7 304l-91.4 0z\"/>",
"user-plus": "<path d=\"M96 128a128 128 0 1 1 256 0A128 128 0 1 1 96 128zM0 482.3C0 383.8 79.8 304 178.3 304l91.4 0C368.2 304 448 383.8 448 482.3c0 16.4-13.3 29.7-29.7 29.7L29.7 512C13.3 512 0 498.7 0 482.3zM504 312l0-64-64 0c-13.3 0-24-10.7-24-24s10.7-24 24-24l64 0 0-64c0-13.3 10.7-24 24-24s24 10.7 24 24l0 64 64 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-64 0 0 64c0 13.3-10.7 24-24 24s-24-10.7-24-24z\"/>",
"user-shield": "<path d=\"M224 256A128 128 0 1 0 224 0a128 128 0 1 0 0 256zm-45.7 48C79.8 304 0 383.8 0 482.3C0 498.7 13.3 512 29.7 512l388.6 0c1.8 0 3.5-.2 5.3-.5c-76.3-55.1-99.8-141-103.1-200.2c-16.1-4.8-33.1-7.3-50.7-7.3l-91.4 0zm308.8-78.3l-120 48C358 277.4 352 286.2 352 296c0 63.3 25.9 168.8 134.8 214.2c5.9 2.5 12.6 2.5 18.5 0C614.1 464.8 640 359.3 640 296c0-9.8-6-18.6-15.1-22.3l-120-48c-5.7-2.3-12.1-2.3-17.8 0zM591.4 312c-3.9 50.7-27.2 116.7-95.4 149.7l0-187.8L591.4 312z\"/>",
"check-circle": "<path d=\"M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM369 209L241 337c-9.4 9.4-24.6 9.4-33.9 0l-64-64c-9.4-9.4-9.4-24.6 0-33.9s24.6-9.4 33.9 0l47 47L335 175c9.4-9.4 24.6-9.4 33.9 0s9.4 24.6 0 33.9z\"/>",
"edit": "<path d=\"M471.6 21.7c-21.9-21.9-57.3-21.9-79.2 0L362.3 51.7l97.9 97.9 30.1-30.1c21.9-21.9 21.9-57.3 0-79.2L471.6 21.7zm-299.2 220c-6.1 6.1-10.8 13.6-13.5 21.9l-29.6 88.8c-2.9 8.6-.6 18.1 5.8 24.6s15.9 8.7 24.6 5.8l88.8-29.6c8.2-2.7 15.7-7.4 21.9-13.5L437.7 172.3 339.7 74.3 172.4 241.7zM96 64C43 64 0 107 0 160L0 416c0 53 43 96 96 96l256 0c53 0 96-43 96-96l0-96c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 96c0 17.7-14.3 32-32 32L96 448c-17.7 0-32-14.3-32-32l0-256c0-17.7 14.3-32 32-32l96 0c17.7 0 32-14.3 32-32s-14.3-32-32-32L96 64z\"/>",
"home": "<path d=\"M575.8 255.5c0 18-15 32.1-32 32.1l-32 0 .7 160.2c0 2.7-.2 5.4-.5 8.1l0 16.2c0 22.1-17.9 40-40 40l-16 0c-1.1 0-2.2 0-3.3-.1c-1.4 .1-2.8 .1-4.2 .1L416 512l-24 0c-22.1 0-40-17.9-40-40l0-24 0-64c0-17.7-14.3-32-32-32l-64 0c-17.7 0-32 14.3-32 32l0 64 0 24c0 22.1-17.9 40-40 40l-24 0-31.9 0c-1.5 0-3-.1-4.5-.2c-1.2 .1-2.4 .2-3.6 .2l-16 0c-22.1 0-40-17.9-40-40l0-112c0-.9 0-1.9 .1-2.8l0-69.7-32 0c-18 0-32-14-32-32.1c0-9 3-17 10-24L266.4 8c7-7 15-8 22-8s15 2 21 7L564.8 231.5c8 7 12 15 11 24z\"/>",
"info-circle": "<path d=\"M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM216 336l24 0 0-64-24 0c-13.3 0-24-10.7-24-24s10.7-24 24-24l48 0c13.3 0 24 10.7 24 24l0 88 8 0c13.3 0 24 10.7 24 24s-10.7 24-24 24l-80 0c-13.3 0-24-10.7-24-24s10.7-24 24-24zm40-208a32 32 0 1 1 0 64 32 32 0 1 1 0-64z\"/>",
"map-marker-alt": "<path d=\"M215.7 499.2C267 435 384 279.4 384 192C384 86 298 0 192 0S0 86 0 192c0 87.4 117 243 168.3 307.2c12.3 15.3 35.1 15.3 47.4 0zM192 128a64 64 0 1 1 0 128 64 64 0 1 1 0-128z\"/>",
"phone-alt": "<path d=\"M164.9 24.6c-7.7-18.6-28-28.5-47.4-23.2l-88 24C12.1 30.2 0 46 0 64C0 311.4 200.6 512 448 512c18 0 33.8-12.1 38.6-29.5l24-88c5.3-19.4-4.6-39.7-23.2-47.4l-96-40c-16.3-6.8-35.2-2.1-46.3 11.6L304.7 368C234.3 334.7 177.3 277.7 144 207.3L193.3 167c13.7-11.2 18.4-30 11.6-46.3l-40-96z\"/>",
"shield-alt": "<path d=\"M256 0c4.6 0 9.2 1 13.4 2.9L457.7 82.8c22 9.3 38.4 31 38.3 57.2c-.5 99.2-41.3 280.7-213.6 363.2c-16.7 8-36.1 8-52.8 0C57.3 420.7 16.5 239.2 16 140c-.1-26.2 16.3-47.9 38.3-57.2L242.7 2.9C246.8 1 251.4 0 256 0zm0 66.8l0 378.1C394 378 431.1 230.1 432 141.4L256 66.8s0 0 0 0z\"/>",
"shopping-cart": "<path d=\"M0 24C0 10.7 10.7 0 24 0L69.5 0c22 0 41.5 12.8 50.6 32l411 0c26.3 0 45.5 25 38.6 50.4l-41 152.3c-8.5 31.4-37 53.3-69.5 53.3l-288.5 0 5.4 28.5c2.2 11.3 12.1 19.5 23.6 19.5L488 336c13.3 0 24 10.7 24 24s-10.7 24-24 24l-288.3 0c-34.6 0-64.3-24.6-70.7-58.5L77.4 54.5c-.7-3.8-4-6.5-7.9-6.5L24 48C10.7 48 0 37.3 0 24zM128 464a48 48 0 1 1 96 0 48 48 0 1 1 -96 0zm336-48a48 48 0 1 1 0 96 48 48 0 1 1 0-96z\"/>",
"sign-in-alt": "<path d=\"M352 96l64 0c17.7 0 32 14.3 32 32l0 256c0 17.7-14.3 32-32 32l-64 0c-17.7 0-32 14.3-32 32s14.3 32 32 32l64 0c53 0 96-43 96-96l0-256c0-53-43-96-96-96l-64 0c-17.7 0-32 14.3-32 32s14.3 32 32 32zm-9.4 182.6c12.5-12.5 12.5-32.8 0-45.3l-128-128c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L242.7 224 32 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l210.7 0-73.4 73.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l128-128z\"/>",
"sign-out-alt": "<path d=\"M502.6 278.6c12.5-12.5 12.5-32.8 0-45.3l-128-128c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L402.7 224 192 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l210.7 0-73.4 73.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l128-128zM160 96c17.7 0 32-14.3 32-32s-14.3-32-32-32L96 32C43 32 0 75 0 128L0 384c0 53 43 96 96 96l64 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-64 0c-17.7 0-32-14.3-32-32l0-256c0-17.7 14.3-32 32-32l64 0z\"/>",
"tools": "<path d=\"M78.6 5C69.1-2.4 55.6-1.5 47 7L7 47c-8.5 8.5-9.4 22-2.1 31.6l80 104c4.5 5.9 11.6 9.4 19 9.4l54.1 0 109 109c-14.7 29-10 65.4 14.3 89.6l112 112c12.5 12.5 32.8 12.5 45.3 0l64-64c12.5-12.5 12.5-32.8 0-45.3l-112-112c-24.2-24.2-60.6-29-89.6-14.3l-109-109 0-54.1c0-7.5-3.5-14.5-9.4-19L78.6 5zM19.9 396.1C7.2 408.8 0 426.1 0 444.1C0 481.6 30.4 512 67.9 512c18 0 35.3-7.2 48-19.9L233.7 374.3c-7.8-20.9-9-43.6-3.6-65.1l-61.7-61.7L19.9 396.1zM512 144c0-10.5-1.1-20.7-3.2-30.5c-2.4-11.2-16.1-14.1-24.2-6l-63.9 63.9c-3 3-7.1 4.7-11.3 4.7L352 176c-8.8 0-16-7.2-16-16l0-57.4c0-4.2 1.7-8.3 4.7-11.3l63.9-63.9c8.1-8.1 5.2-21.8-6-24.2C388.7 1.1 378.5 0 368 0C288.5 0 224 64.5 224 144l0 .8 85.3 85.3c36-9.1 75.8 .5 104 28.7L429 274.5c49-23 83-72.8 83-130.5zM56 432a24 24 0 1 1 48 0 24 24 0 1 1 -48 0z\"/>",
"user-circle": "<path d=\"M399 384.2C376.9 345.8 335.4 320 288 320l-64 0c-47.4 0-88.9 25.8-111 64.2c35.2 39.2 86.2 63.8 143 63.8s107.8-24.7 143-63.8zM0 256a256 256 0 1 1 512 0A256 256 0 1 1 0 256zm256 16a72 72 0 1 0 0-144 72 72 0 1 0 0 144z\"/>",
"vk": "<path d=\"M31.4907 63.4907C0 94.9813 0 145.671 0 247.04V264.96C0 366.329 0 417.019 31.4907 448.509C62.9813 480 113.671 480 215.04 480H232.96C334.329 480 385.019 480 416.509 448.509C448 417.019 448 366.329 448 264.96V247.04C448 145.671 448 94.9813 416.509 63.4907C385.019 32 334.329 32 232.96 32H215.04C113.671 32 62.9813 32 31.4907 63.4907ZM75.6 168.267H126.747C128.427 253.76 166.133 289.973 196 297.44V168.267H244.16V242C273.653 238.827 304.64 205.227 315.093 168.267H363.253C359.313 187.435 351.46 205.583 340.186 221.579C328.913 237.574 314.461 251.071 297.733 261.227C316.41 270.499 332.907 283.63 346.132 299.751C359.357 315.873 369.01 334.618 374.453 354.747H321.44C316.555 337.262 306.614 321.61 292.865 309.754C279.117 297.899 262.173 290.368 244.16 288.107V354.747H238.373C136.267 354.747 78.0267 284.747 75.6 168.267Z\"/>",
"telegram": "<path d=\"M248,8C111.033,8,0,119.033,0,256S111.033,504,248,504,496,392.967,496,256,384.967,8,248,8ZM362.952,176.66c-3.732,39.215-19.881,134.378-28.1,178.3-3.476,18.584-10.322,24.816-16.948,25.425-14.4,1.326-25.338-9.517-39.287-18.661-21.827-14.308-34.158-23.215-55.346-37.177-24.485-16.135-8.612-25,5.342-39.5,3.652-3.793,67.107-61.51,68.335-66.746.153-.655.3-3.1-1.154-4.384s-3.59-.849-5.135-.5q-3.283.746-104.608,69.142-14.845,10.194-26.894,9.934c-8.855-.191-25.888-5.006-38.551-9.123-15.531-5.048-27.875-7.717-26.8-16.291q.84-6.7,18.45-13.7,108.446-47.248,144.628-62.3c68.872-28.647,83.183-33.623,92.511-33.789,2.052-.034,6.639.474,9.61,2.885a10.452,10.452,0,0,1,3.53,6.716A43.765,43.765,0,0,1,362.952,176.66Z\"/>",
"whatsapp": "<path d=\"M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z\"/>"
};
const ICON_VIEWBOX = {"arrow-right": "0 0 448 512", "bars": "0 0 448 512", "box-open": "0 0 640 512", "building": "0 0 384 512", "cart-plus": "0 0 576 512", "chart-line": "0 0 512 512", "chevron-down": "0 0 512 512", "clock": "0 0 512 512", "credit-card": "0 0 576 512", "envelope": "0 0 512 512", "file-signature": "0 0 576 512", "filter": "0 0 512 512", "handshake": "0 0 640 512", "headset": "0 0 512 512", "heart": "0 0 512 512", "lock": "0 0 448 512", "newspaper": "0 0 512 512", "ruble-sign": "0 0 384 512", "star": "0 0 576 512", "trash": "0 0 448 512", "truck": "0 0 640 512", "user": "0 0 448 512", "user-plus": "0 0 640 512", "user-shield": "0 0 640 512", "check-circle": "0 0 512 512", "edit": "0 0 512 512", "home": "0 0 576 512", "info-circle": "0 0 512 512", "map-marker-alt": "0 0 384 512", "phone-alt": "0 0 512 512", "shield-alt": "0 0 512 512", "shopping-cart": "0 0 576 512", "sign-in-alt": "0 0 512 512", "sign-out-alt": "0 0 512 512", "tools": "0 0 512 512", "user-circle": "0 0 512 512", "vk": "0 0 448 512", "telegram": "0 0 496 512", "whatsapp": "0 0 448 512"};
function icon(name, extraClass = '') {
    const inner = ICONS[name] || '';
    const vb = ICON_VIEWBOX[name] || '0 0 512 512';
    return `<svg class="fa-icon ${extraClass}" viewBox="${vb}" aria-hidden="true" focusable="false" fill="currentColor">${inner}</svg>`;
}

const DEFAULT_META = {
    title: 'ПрофиЛизинг — лизинг строительной техники с выкупом',
    description: 'Каталог из 25 единиц техники: экскаваторы, краны, погрузчики.',
    image: 'https://profleasing-up.great-site.net/uploads/og-cover.jpg',
    url: 'https://profleasing-up.great-site.net/'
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
        setMetaContent('meta[property="og:url"]', `https://profleasing-up.great-site.net/#/product/${product.id}`);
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
        if (res.success) {
            reachGoal('add_to_cart');
            showToast('✅ Добавлено в корзину', 'success');
        }
        else showToast(res.message || 'Ошибка', 'error');
    } catch(e) { showToast(e.message, 'error'); }
};

function updateFavButtonState(btn, active) {
    if (!btn) return;
    btn.classList.toggle('is-fav', active);
    if (btn.hasAttribute('data-fav-label')) {
        btn.innerHTML = `${icon('heart')} ${active ? 'В избранном' : 'В избранное'}`;
    } else {
        btn.innerHTML = icon('heart');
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
    slider.addEventListener('input', () => reachGoal('calculator_use'));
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
            <div class="busy-badge-slot">${isBusy ? `<div class="busy-badge">${icon('lock')} В лизинге / недоступен</div>` : '<div class="busy-badge busy-badge--placeholder" aria-hidden="true">&nbsp;</div>'}</div>
            ${withButtons ? `
            <div class="card-buttons">
                <button class="btn" onclick="goToProduct(${id})">Подробнее</button>
                <button class="btn-small" ${isBusy ? 'disabled title="Товар уже в лизинге"' : ''} aria-label="Добавить в корзину" onclick="${isBusy ? 'return false;' : `addToCartAction(${id})`}">${icon('cart-plus')}</button>
                <button class="btn-small fav-btn" data-fav-product="${id}" aria-label="В избранное" onclick="toggleFavAction(${id}, this)">${icon('heart')}</button>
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
                        ? `<button onclick="processPayment(${order.id}, ${payAmount})" class="btn-small btn-pay" title="Внести очередной платёж${order.next_payment_date ? ' (до ' + escapeHtml(order.next_payment_date) + ')' : ''}">${icon('credit-card')} Оплатить</button>`
                        : `<span class="paid-label">${icon('check-circle')} Полностью оплачен</span>`}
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
                    <a href="#/catalog" class="btn">${icon('arrow-right')} Весь каталог</a>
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
                    <h2>${icon('handshake')} Чем мы занимаемся</h2>
                    <p>Подбираем строительную, дорожную и подъёмную технику под задачи клиента и оформляем договор лизинга. Клиент вносит аванс, получает оборудование и платит ежемесячные взносы по графику, а в конце срока может выкупить технику, вернуть её или продлить договор.</p>
                </section>
                <section class="info-card">
                    <h2>${icon('star')} Почему выбирают нас</h2>
                    <ul class="info-list">
                        <li>прозрачный расчёт платежа прямо в карточке товара;</li>
                        <li>онлайн-заявка и личный кабинет с графиком платежей;</li>
                        <li>продление, возврат и выкуп без лишних звонков;</li>
                        <li>доставка техники по Москве и всей России.</li>
                    </ul>
                </section>
                <section class="info-card">
                    <h2>${icon('tools')} Наш каталог</h2>
                    <p>В каталоге представлены экскаваторы и погрузчики, буровая и компрессорная техника, краны, самосвалы, бетоносмесители, катки, асфальтоукладчики и дорожные фрезы. У каждой единицы указана полная стоимость, срок лизинга и возможность выкупа.</p>
                </section>
                <section class="info-card">
                    <h2>${icon('shield-alt')} Как мы работаем</h2>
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
                    <a href="#/catalog" class="btn">${icon('tools')} В каталог</a>
                    <a href="#/contacts" class="btn btn-outline">${icon('envelope')} Контакты</a>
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
                    <h2>${icon('building')} Офис продаж</h2>
                    <p><strong>Адрес:</strong> Москва, ул. Лизинговая, 10, бизнес-центр «Технопарк», офис 305</p>
                    <p><strong>Телефон:</strong> <a href="tel:+74951234567">+7 (495) 123-45-67</a></p>
                    <p><strong>Email:</strong> <a href="mailto:info@profleasing.ru">info@profleasing.ru</a></p>
                </section>
                <section class="info-card">
                    <h2>${icon('clock')} Режим работы</h2>
                    <ul class="info-list info-list-plain">
                        <li>Понедельник - пятница: 9:00-19:00</li>
                        <li>Суббота: 10:00-16:00</li>
                        <li>Воскресенье: выходной</li>
                    </ul>
                </section>
                <section class="info-card">
                    <h2>${icon('headset')} Отделы</h2>
                    <p><strong>Отдел продаж:</strong> подбор техники, расчёт платежа и оформление договора, доб. 101.</p>
                    <p><strong>Сопровождение договоров:</strong> платежи, продление, возврат и выкуп, доб. 102.</p>
                    <p><strong>Логистика:</strong> доставка и передача техники, доб. 103.</p>
                </section>
                <section class="info-card">
                    <h2>${icon('map-marker-alt')} Как добраться</h2>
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
                    <h2>${icon('truck')} Сроки доставки</h2>
                    <ul class="info-list">
                        <li>Москва и Московская область - 1-2 рабочих дня;</li>
                        <li>регионы России - от 2 до 7 рабочих дней;</li>
                        <li>крупногабаритная техника - индивидуально.</li>
                    </ul>
                </section>
                <section class="info-card">
                    <h2>${icon('ruble-sign')} Стоимость доставки</h2>
                    <p>Стоимость рассчитывается индивидуально после выбора техники и адреса доставки. Она зависит от массы и габаритов оборудования, расстояния и необходимости привлечь трал или кран для разгрузки.</p>
                </section>
                <section class="info-card">
                    <h2>${icon('box-open')} Способы получения</h2>
                    <ul class="info-list">
                        <li>доставка транспортом компании;</li>
                        <li>доставка сторонней транспортной компанией;</li>
                        <li>самовывоз со склада в Москве по предварительной записи.</li>
                    </ul>
                </section>
                <section class="info-card">
                    <h2>${icon('file-signature')} Что понадобится</h2>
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
                    <a href="tel:+74951234567" class="btn">${icon('phone-alt')} +7 (495) 123-45-67</a>
                    <a href="#/contacts" class="btn btn-outline">${icon('envelope')} Контакты</a>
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
                        <button type="submit">${icon('filter')} Применить</button>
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
                            <button ${isBusy ? 'disabled' : ''} onclick="${isBusy ? 'return false;' : `addToCartAction(${id})`}">${icon('cart-plus')} ${isBusy ? 'Недоступен' : 'В корзину'}</button>
                            <button class="fav-btn" data-fav-product="${id}" data-fav-label="1" onclick="toggleFavAction(${id}, this)" style="background:var(--secondary-emerald);">${icon('heart')} В избранное</button>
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
                <button type="button" class="btn-small remove-cart-item" data-cart-id="${item.cart_id}">${icon('trash')} Удалить</button>
            </div>`;
        }
        form += `</div><button type="submit" class="btn">${icon('file-signature')} Оформить договор</button></form>`;
        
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
                            reachGoal('lease_request');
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
                <div class="busy-badge-slot">${isBusy ? `<div class="busy-badge">${icon('lock')} В лизинге / недоступен</div>` : '<div class="busy-badge busy-badge--placeholder" aria-hidden="true">&nbsp;</div>'}</div>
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
                    <div><h2>Вход</h2><form id="login-form"><input type="email" name="email" placeholder="Email" required><input type="password" name="password" placeholder="Пароль" required><button type="submit">${icon('sign-in-alt')} Войти</button></form></div>
                    <div><h2>Регистрация</h2><form id="register-form"><input type="text" name="name" placeholder="Имя" required><input type="email" name="email" placeholder="Email" required><input type="text" name="phone" placeholder="Телефон"><input type="password" name="password" placeholder="Пароль" required><button type="submit">${icon('user-plus')} Зарегистрироваться</button></form></div>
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
                            <button class="edit-product-btn btn-small" data-id="${p.id}" title="Редактировать">${icon('edit')} Изменить</button>
                            <button class="delete-product-btn btn-small btn-danger" data-id="${p.id}" title="Удалить">${icon('trash')} Удалить</button>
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
                        <a href="#" id="user-menu-toggle" class="user-menu-toggle" aria-expanded="false">${icon('user-circle')} ${escapeHtml(auth.name)} <span style="font-size:0.7rem;margin-left:4px;display:inline-flex;">${icon('chevron-down')}</span></a>
                        <span class="user-dropdown" id="user-dropdown" style="display:none;">
                            <a href="#/profile" rel="nofollow">${icon('user')} Личный кабинет</a>
                            ${auth.role === 'admin' ? `<a href="#/admin" rel="nofollow">${icon('user-shield')} Админка</a>` : ''}
                            <a href="javascript:void(0)" id="logout-btn" rel="nofollow">${icon('sign-out-alt')} Выход</a>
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
                authNav.innerHTML = `<li><a href="#/login" rel="nofollow">${icon('sign-in-alt')} Вход</a></li>`;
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
