import requests, time, json, sys, os
sys.stdout.reconfigure(encoding='utf-8')

BASE = (sys.argv[1] if len(sys.argv) > 1 else os.environ.get('API_BASE', 'http://localhost:8080')).rstrip('/') + '/api/'

def j(resp):
    try:
        return resp.status_code, resp.json()
    except Exception:
        return resp.status_code, resp.text[:300]

results = []
def check(name, cond, detail=''):
    results.append((name, bool(cond), detail))
    print(('PASS' if cond else 'FAIL'), name, detail)

stamp = str(int(time.time()))
user_email = f'test_{stamp}@leasing.ru'
user2_email = f'test2_{stamp}@leasing.ru'
pwd = 'password123'

user = requests.Session()
admin = requests.Session()
user2 = requests.Session()

# auth check
code, r = j(user.get(BASE + 'auth.php?action=check'))
check('auth check guest', code == 200 and r.get('loggedIn') is False, str(r))

# register
code, r = j(user.post(BASE + 'auth.php?action=register', json={'name':'Тест Пользователь','email':user_email,'phone':'+79990000000','password':pwd}))
check('register', code == 200 and r.get('success') is True, str(r))

# register duplicate -> should error not crash
code, r = j(requests.post(BASE + 'auth.php?action=register', json={'name':'X','email':user_email,'password':pwd}))
check('register duplicate handled', code == 409, f'{code} {r}')

# register second user for availability checks
code, r = j(user2.post(BASE + 'auth.php?action=register', json={'name':'Тест Второй','email':user2_email,'password':pwd}))
check('register second user', code == 200 and r.get('success') is True, str(r))

# login wrong
code, r = j(requests.post(BASE + 'auth.php?action=login', json={'email':user_email,'password':'wrongpass'}))
check('login wrong rejected', code == 401 and r.get('success') is False, str(r))

# check logged in
code, r = j(user.get(BASE + 'auth.php?action=check'))
check('auth check logged', r.get('loggedIn') is True and r.get('name') == 'Тест Пользователь', str(r))

# catalog
code, products = j(user.get(BASE + 'products.php?action=list'))
check('products list', code == 200 and isinstance(products, list) and len(products) >= 5, str(len(products)))
check('products have is_busy', all('is_busy' in p for p in products), str(products[0]) if products else '')

# find free products
free = [p for p in products if str(p.get('is_busy')) == '0' and int(p['lease_term_min']) <= 24 <= int(p['lease_term_max'])]
check('free products available', len(free) >= 1, str([p['id'] for p in free]))
product = free[0] if free else products[0]

# filters
code, fl = j(user.get(BASE + 'products.php?action=list&search=Буровая'))
check('search filter', code == 200 and all('Буровая' in p['name'] for p in fl) and len(fl) >= 1, str([p['name'] for p in fl]))
code, bad = j(user.get(BASE + 'products.php?action=list&min_price=100&max_price=50'))
check('invalid filter rejected', code == 400, f'{code} {bad}')

# product get
code, pd = j(user.get(BASE + f'products.php?action=get&id={product["id"]}'))
check('product get', code == 200 and str(pd['id']) == str(product['id']), str(pd.get('name')))

# cart add invalid term
code, r = j(user.post(BASE + 'cart.php?action=add', json={'product_id': product['id'], 'lease_term': 999}))
check('cart invalid term rejected', code == 400, f'{code} {r}')

# cart add valid
code, r = j(user.post(BASE + 'cart.php?action=add', json={'product_id': product['id'], 'lease_term': 24}))
check('cart add', code == 200 and r.get('success') is True, str(r))
code, cart = j(user.get(BASE + 'cart.php?action=get'))
items = cart.get('items', []) if isinstance(cart, dict) else []
check('cart get has product_id/image', len(items) == 1 and str(items[0].get('product_id')) == str(product['id']) and 'image' in items[0], str(items[:1]))

# favorites
code, r = j(user.post(BASE + 'favorites.php?action=add', json={'product_id': product['id']}))
check('fav add', code == 200 and r.get('success') is True, str(r))
code, favs = j(user.get(BASE + 'favorites.php?action=get'))
check('fav get', isinstance(favs, list) and any(str(f['product_id']) == str(product['id']) for f in favs), str(len(favs) if isinstance(favs,list) else favs))

# order create
cart_item = items[0]
code, r = j(user.post(BASE + 'orders.php?action=create', json={'items':[{'cart_id': cart_item['cart_id'], 'lease_term': 24}]}))
check('order create', code == 200 and r.get('success') is True, str(r))

# cart should be empty
code, cart = j(user.get(BASE + 'cart.php?action=get'))
check('cart cleared after order', len(cart.get('items', [])) == 0, str(cart))

# user orders
code, orders = j(user.get(BASE + 'orders.php?action=user_orders'))
my_order = None
if isinstance(orders, list):
    for o in orders:
        if str(o.get('product_id')) == str(product['id']):
            my_order = o
            break
check('user orders has new order', my_order is not None and my_order['status'] == 'new', str(my_order.get('contract_number') if my_order else orders))
oid = my_order['id']

# product should be busy now
code, pd2 = j(user.get(BASE + f'products.php?action=get&id={product["id"]}'))
check('product busy after order', str(pd2.get('is_busy')) == '1', str(pd2.get('is_busy')))
# second user cannot add to cart
code, r = j(user2.post(BASE + 'cart.php?action=add', json={'product_id': product['id'], 'lease_term': 24}))
check('second user cannot add busy product', code == 400, f'{code} {r}')

# admin login
code, r = j(admin.post(BASE + 'auth.php?action=login', json={'email':'admin@leasing.ru','password':'admin123'}))
check('admin login', code == 200 and r.get('success') is True and r.get('role') == 'admin', str(r))

# normal user forbidden admin API
code, r = j(user.get(BASE + 'admin.php?action=get_orders'))
check('non-admin forbidden', code == 403, f'{code} {r}')

# admin sees order
code, aorders = j(admin.get(BASE + 'admin.php?action=get_orders'))
check('admin orders list', code == 200 and any(str(o['id']) == str(oid) for o in aorders), str(len(aorders) if isinstance(aorders, list) else aorders))

# admin activate order
code, r = j(admin.post(BASE + 'admin.php?action=update_order', json={'order_id': oid, 'status': 'active'}))
check('admin activate order', code == 200 and r.get('success') is True, str(r))

# user orders should have schedule info
code, orders = j(user.get(BASE + 'orders.php?action=user_orders'))
my_order = [o for o in orders if str(o['id']) == str(oid)][0]
check('next payment appears after activation', my_order.get('next_payment_amount') is not None and my_order.get('total_installments') is not None, str({k: my_order.get(k) for k in ['next_payment_date','next_payment_amount','paid_installments','total_installments']}))
check('start/end dates set', bool(my_order.get('start_date')) and bool(my_order.get('end_date')), f"{my_order.get('start_date')}..{my_order.get('end_date')}")

# make 2 payments
for i in range(2):
    code, r = j(user.post(BASE + 'payment.php?action=make', json={'order_id': oid, 'amount': my_order['monthly_payment']}))
    check(f'payment {i+1}', code == 200 and r.get('success') is True, str(r))

code, orders = j(user.get(BASE + 'orders.php?action=user_orders'))
my_order = [o for o in orders if str(o['id']) == str(oid)][0]
check('paid installments = 2', str(my_order.get('paid_installments')) == '2', str(my_order.get('paid_installments')))

# payment history
code, hist = j(user.post(BASE + 'payment.php?action=history', json={'order_id': oid}))
check('payment history 2 rows', code == 200 and isinstance(hist, list) and len(hist) == 2, str(len(hist) if isinstance(hist,list) else hist))

# request return
code, r = j(user.post(BASE + 'orders.php?action=request', json={'order_id': oid, 'type': 'return'}))
check('request return', code == 200 and r.get('success') is True, str(r))

# duplicate request blocked
code, r = j(user.post(BASE + 'orders.php?action=request', json={'order_id': oid, 'type': 'extend', 'months': 6}))
check('second pending request blocked', code == 400 and 'запрос' in (r.get('message') or '').lower(), f'{code} {r}')

# admin get requests
code, reqs = j(admin.get(BASE + 'admin.php?action=get_requests'))
my_req = [x for x in reqs if str(x['order_id']) == str(oid) and x['request_type'] == 'return'][0]
check('admin sees return request', my_req['status'] == 'pending', str(my_req))

# approve return
code, r = j(admin.post(BASE + 'admin.php?action=update_request', json={'request_id': my_req['id'], 'status': 'approved'}))
check('approve return', code == 200 and r.get('success') is True, str(r))

# product available again
code, pd3 = j(user.get(BASE + f'products.php?action=get&id={product["id"]}'))
check('product available after return', str(pd3.get('is_busy')) == '0', str(pd3.get('is_busy')))
code, r = j(user2.post(BASE + 'cart.php?action=add', json={'product_id': product['id'], 'lease_term': 24}))
check('second user can add returned product', code == 200 and r.get('success') is True, f'{code} {r}')

# === BUYOUT + EXTEND flow on another free product ===
code, products = j(user2.get(BASE + 'products.php?action=list'))
free2 = [p for p in products if str(p.get('is_busy')) == '0']
check('another free product exists', len(free2) >= 1, str([p['id'] for p in free2]))
if free2:
    p2 = free2[0]
    code, r = j(user2.post(BASE + 'cart.php?action=add', json={'product_id': p2['id'], 'lease_term': int(p2['lease_term_min'])}))
    check('buyout test cart add', code == 200 and r.get('success') is True, str(r))
    code, cart2 = j(user2.get(BASE + 'cart.php?action=get'))
    ci2 = cart2['items'][0]
    code, r = j(user2.post(BASE + 'orders.php?action=create', json={'items':[{'cart_id': ci2['cart_id'], 'lease_term': int(p2['lease_term_min'])}]}))
    check('buyout test order create', code == 200 and r.get('success') is True, str(r))
    code, orders2 = j(user2.get(BASE + 'orders.php?action=user_orders'))
    o2 = [o for o in orders2 if str(o['product_id']) == str(p2['id'])][0]
    code, r = j(admin.post(BASE + 'admin.php?action=update_order', json={'order_id': o2['id'], 'status': 'active'}))
    check('buyout test activate', code == 200 and r.get('success') is True, str(r))

    # extend request + approve
    code, r = j(user2.post(BASE + 'orders.php?action=request', json={'order_id': o2['id'], 'type': 'extend', 'months': 6}))
    check('extend request', code == 200 and r.get('success') is True, str(r))
    code, reqs2 = j(admin.get(BASE + 'admin.php?action=get_requests'))
    ext_req = [x for x in reqs2 if str(x['order_id']) == str(o2['id']) and x['request_type'] == 'extend'][0]
    check('extend request months stored', str(ext_req.get('requested_months')) == '6', str(ext_req))
    code, r = j(admin.post(BASE + 'admin.php?action=update_request', json={'request_id': ext_req['id'], 'status': 'approved'}))
    check('extend approve', code == 200 and r.get('success') is True, str(r))
    code, orders2 = j(user2.get(BASE + 'orders.php?action=user_orders'))
    o2 = [o for o in orders2 if str(o['id']) == str(o2['id'])][0]
    check('extend updates term/installments', int(o2['lease_term']) == int(p2['lease_term_min']) + 6 and int(o2['total_installments']) == int(p2['lease_term_min']) + 6, f"term={o2['lease_term']} inst={o2['total_installments']}")

    # one payment then buyout rest
    code, pay1 = j(user2.post(BASE + 'payment.php?action=make', json={'order_id': o2['id'], 'amount': 1}))
    check('buyout test first payment', code == 200 and pay1.get('success') is True, str(pay1))
    code, orders2 = j(user2.get(BASE + 'orders.php?action=user_orders'))
    o2b = [o for o in orders2 if str(o['id']) == str(o2['id'])][0]
    expected_remaining = round(float(o2b['total_amount']) - float(o2b['paid_amount']), 2)
    code, r = j(user2.post(BASE + 'orders.php?action=buyout', json={'order_id': o2['id']}))
    check('buyout immediate', code == 200 and r.get('success') is True and abs(float(r.get('buyout_amount', -1)) - expected_remaining) < 0.01, str(r))
    code, orders2 = j(user2.get(BASE + 'orders.php?action=user_orders'))
    o2c = [o for o in orders2 if str(o['id']) == str(o2['id'])][0]
    check('order status bought_out', o2c['status'] == 'bought_out' and float(o2c['paid_amount']) == float(o2c['total_amount']), str(o2c['status']))
    code, p2_after = j(user2.get(BASE + f'products.php?action=get&id={p2["id"]}'))
    check('bought_out product still in DB/catalog and busy', code == 200 and str(p2_after.get('is_busy')) == '1', str(p2_after.get('name')))
    code, all_products = j(admin.get(BASE + 'admin.php?action=get_products'))
    check('bought_out product still in admin products', any(str(p['id']) == str(p2['id']) for p in all_products), str(len(all_products)))
    code, hist2 = j(user2.post(BASE + 'payment.php?action=history', json={'order_id': o2['id']}))
    check('buyout recorded in payment history', isinstance(hist2, list) and len(hist2) == 2, str(len(hist2) if isinstance(hist2,list) else hist2))

# cleanup: remove test users and related rows
import subprocess
cleanup = f"""
$p = new PDO('mysql:host=localhost;dbname=leasing_db;charset=utf8mb4','root','');
$p->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$emails = ['{user_email}', '{user2_email}'];
foreach ($emails as $em) {{
    $st = $p->prepare('SELECT id FROM leasing_users WHERE email = ?'); $st->execute([$em]); $u = $st->fetchColumn();
    if ($u) {{
        $st = $p->prepare('SELECT id FROM leasing_orders WHERE user_id = ?'); $st->execute([$u]); $oids = $st->fetchAll(PDO::FETCH_COLUMN);
        foreach ($oids as $o) {{
            $p->prepare('DELETE FROM leasing_lease_requests WHERE order_id = ?')->execute([$o]);
            $p->prepare('DELETE FROM leasing_payment_schedules WHERE order_id = ?')->execute([$o]);
            $p->prepare('DELETE FROM leasing_payments WHERE order_id = ?')->execute([$o]);
            $p->prepare('DELETE FROM leasing_orders WHERE id = ?')->execute([$o]);
        }}
        $p->prepare('DELETE FROM leasing_cart WHERE user_id = ?')->execute([$u]);
        $p->prepare('DELETE FROM leasing_favorites WHERE user_id = ?')->execute([$u]);
        $p->prepare('DELETE FROM leasing_users WHERE id = ?')->execute([$u]);
    }}
}}
echo 'cleanup ok';
"""
cleanup_file = r'C:\Users\gurin\AppData\Local\Temp\opencode\cleanup_test.php'
open(cleanup_file, 'w', encoding='utf-8').write('<?php ' + cleanup)
out = subprocess.run(['php', cleanup_file], capture_output=True, text=True)
print(out.stdout.strip(), out.stderr.strip())

failed = [r for r in results if not r[1]]
print('\nSUMMARY:', len(results)-len(failed), 'passed,', len(failed), 'failed')
if failed:
    for f in failed: print('FAILED:', f)
    sys.exit(1)
