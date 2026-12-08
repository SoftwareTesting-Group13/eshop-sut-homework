#!/usr/bin/env python3
"""Nhồi request vào 3 folder PoolA/B/C của postman/collection.json (HW06-Bước 1).
Chạy từ root repo: python3 homework/hw06/ncuong/scripts/populate-postman.py
"""
import json
from pathlib import Path

COL = Path("homework/hw06/ncuong/postman/collection.json")
col = json.loads(COL.read_text(encoding="utf-8"))

CT = {"key": "Content-Type", "value": "application/json"}


def auth(var):
    return {"key": "Authorization", "value": "Bearer {{%s}}" % var}


def req(name, method, url, headers=None, body=None, tests=None):
    r = {"name": name, "request": {"method": method, "url": url, "header": headers or []}}
    if body is not None:
        r["request"]["body"] = {"mode": "raw", "raw": body}
    if tests is not None:
        r["event"] = [{"listen": "test", "script": {"exec": tests}}]
    return r


T_LOGIN_USER = [
    "var j = pm.response.json();",
    "pm.test('login 200 + token', function () {",
    "  pm.response.to.have.status(200);",
    "  pm.expect(j.token).to.be.a('string');",
    "});",
    "pm.environment.set('userToken', j.token);",
]
T_LOGIN_ADMIN = [l.replace("userToken", "adminToken") for l in T_LOGIN_USER]
T_LOGIN_ADMIN[1] = "pm.test('admin login 200 + token', function () {"


def t_checkout(var):
    return [
        "var j = pm.response.json();",
        "pm.test('checkout 200 + orderId', function () {",
        "  pm.response.to.have.status(200);",
        "  pm.expect(j.orderId).to.exist;",
        "});",
        "pm.environment.set('%s', j.orderId);" % var,
    ]


T_CANCEL_200 = [
    "pm.test('cancel 200 + message', function () {",
    "  pm.response.to.have.status(200);",
    "  pm.expect(pm.response.json().message).to.eql('Order canceled successfully');",
    "});",
]

POOL_A = [
    req(
        "register-data-driven",
        "POST",
        "{{baseUrl}}/api/register",
        [CT],
        '{"name": "{{name}}", "email": "{{email}}", "password": "{{password}}"}',
        [
            'var exp = parseInt(pm.iterationData.get("expectedStatus"));',
            "if (!exp) { exp = 200; }",
            'pm.test("status = " + exp + " [" + pm.iterationData.get("caseId") + "]", function () {',
            "  pm.response.to.have.status(exp);",
            "});",
            "var j = pm.response.json();",
            "pm.test('body co message hoac error', function () {",
            "  pm.expect(j.message || j.error).to.exist;",
            "});",
        ],
    )
]

LOGIN_BODY_USER = '{"email": "hw06@eshop.test", "password": "Test1234!"}'
LOGIN_BODY_ADMIN = '{"email": "admin@eshop.com", "password": "Admin123!"}'
CHECKOUT_BODY = '{"total_amount": 200000, "shipping_address": "123 Le Loi, TP.HCM"}'


def t_status(name):
    return [
        "pm.test('%s 200', function () {" % name,
        "  pm.response.to.have.status(200);",
        "});",
    ]


POOL_B = [
    req("B1-login-user", "POST", "{{baseUrl}}/api/login", [CT], LOGIN_BODY_USER, T_LOGIN_USER),
    req("B2-login-admin", "POST", "{{baseUrl}}/api/login", [CT], LOGIN_BODY_ADMIN, T_LOGIN_ADMIN),
    req("B3-checkout-pending", "POST", "{{baseUrl}}/api/checkout", [CT, auth("userToken")], CHECKOUT_BODY, t_checkout("orderPending")),
    req("B4-cancel-pending-200", "PUT", "{{baseUrl}}/api/orders/{{orderPending}}/cancel", [auth("userToken")], None, T_CANCEL_200),
    req("B5-checkout-2nd", "POST", "{{baseUrl}}/api/checkout", [CT, auth("userToken")], CHECKOUT_BODY, t_checkout("orderId")),
    req("B6-admin-confirm", "PUT", "{{baseUrl}}/api/admin/orders/{{orderId}}/status", [CT, auth("adminToken")], '{"status": "confirmed"}', t_status("set confirmed")),
    req("B7-cancel-confirmed-200", "PUT", "{{baseUrl}}/api/orders/{{orderId}}/cancel", [auth("userToken")], None, T_CANCEL_200),
    req(
        "B8-cancel-again-400",
        "PUT",
        "{{baseUrl}}/api/orders/{{orderId}}/cancel",
        [auth("userToken")],
        None,
        [
            "pm.test('huy lan 2 -> 400 (chuan tranh cai 409, bug B13)', function () {",
            "  pm.response.to.have.status(400);",
            "  pm.expect(pm.response.json().error).to.exist;",
            "});",
        ],
    ),
    req(
        "B9-cancel-notfound-404",
        "PUT",
        "{{baseUrl}}/api/orders/999999/cancel",
        [auth("userToken")],
        None,
        [
            "pm.test('id khong ton tai -> 404', function () {",
            "  pm.response.to.have.status(404);",
            "  pm.expect(pm.response.json().error).to.eql('Order not found');",
            "});",
        ],
    ),
    req("B10-checkout-ship", "POST", "{{baseUrl}}/api/checkout", [CT, auth("userToken")], CHECKOUT_BODY, t_checkout("orderShip")),
    req("B11-ship-to-confirmed", "PUT", "{{baseUrl}}/api/admin/orders/{{orderShip}}/status", [CT, auth("adminToken")], '{"status": "confirmed"}', t_status("set confirmed")),
    req("B12-ship-to-shipping", "PUT", "{{baseUrl}}/api/admin/orders/{{orderShip}}/status", [CT, auth("adminToken")], '{"status": "shipping"}', t_status("set shipping")),
    req(
        "B13-cancel-shipping-200-BUG",
        "PUT",
        "{{baseUrl}}/api/orders/{{orderShip}}/cancel",
        [auth("userToken")],
        None,
        [
            "pm.test('BUG B10: shipping van huy duoc 200 (chuan phai 400)', function () {",
            "  pm.response.to.have.status(200);",
            "});",
        ],
    ),
]

POOL_C = [
    req("C0-login-user", "POST", "{{baseUrl}}/api/login", [CT], LOGIN_BODY_USER, T_LOGIN_USER),
    req(
        "C1-list",
        "GET",
        "{{baseUrl}}/api/categories",
        [],
        None,
        [
            "var j = pm.response.json();",
            "pm.test('GET 200 + array', function () {",
            "  pm.response.to.have.status(200);",
            "  pm.expect(j).to.be.an('array');",
            "});",
        ],
    ),
    req(
        "C2-create",
        "POST",
        "{{baseUrl}}/api/categories",
        [CT, auth("userToken")],
        '{"name": "HW06 Cat"}',
        [
            "var j = pm.response.json();",
            "pm.test('POST 200 + message + id', function () {",
            "  pm.response.to.have.status(200);",
            "  pm.expect(j.message).to.exist;",
            "  pm.expect(j.id).to.be.a('number');",
            "});",
            "pm.environment.set('categoryId', j.id);",
        ],
    ),
    req(
        "C3-update",
        "PUT",
        "{{baseUrl}}/api/categories/{{categoryId}}",
        [CT, auth("userToken")],
        '{"name": "HW06 Cat Renamed"}',
        [
            "pm.test('PUT 200 + message', function () {",
            "  pm.response.to.have.status(200);",
            "  pm.expect(pm.response.json().message).to.eql('Category updated');",
            "});",
        ],
    ),
    req(
        "C4-delete",
        "DELETE",
        "{{baseUrl}}/api/categories/{{categoryId}}",
        [auth("userToken")],
        None,
        [
            "pm.test('DELETE 200 + message', function () {",
            "  pm.response.to.have.status(200);",
            "  pm.expect(pm.response.json().message).to.eql('Category deleted');",
            "});",
        ],
    ),
    req(
        "C5-delete-again-BUG",
        "DELETE",
        "{{baseUrl}}/api/categories/{{categoryId}}",
        [auth("userToken")],
        None,
        [
            "pm.test('BUG B18: xoa lan 2 van 200 (chuan phai 404)', function () {",
            "  pm.response.to.have.status(200);",
            "});",
        ],
    ),
]

names = {f["name"]: f for f in col["item"]}
names["PoolA-FR01-register (data-driven: register-data.csv)"]["item"] = POOL_A
names["PoolB-FR10-cancel"]["item"] = POOL_B
names["PoolC-FR14-category"]["item"] = POOL_C
COL.write_text(json.dumps(col, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print("PoolA=%d PoolB=%d PoolC=%d" % (len(POOL_A), len(POOL_B), len(POOL_C)))
