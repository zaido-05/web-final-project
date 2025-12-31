# Security Vulnerabilities Found in script.js

## 🔴 CRITICAL VULNERABILITIES

### 1. **XSS (Cross-Site Scripting) via innerHTML with User Data**
**Location:** Lines 226-238, 1635-1638
**Risk:** HIGH
**Issue:** Cart item names and prices are inserted directly into innerHTML without escaping, allowing script injection if malicious data is stored in localStorage.

```javascript
// VULNERABLE CODE:
div.innerHTML = `
  <strong>${item.name}</strong>  // ❌ No escaping
  <div class="cart-meta">$${item.price} × ${item.qty}</div>
`;
```

**Attack Vector:** If localStorage is compromised or manipulated, an attacker could inject:
```javascript
localStorage.setItem("zkm_cart", JSON.stringify([{
  name: "<img src=x onerror=alert('XSS')>",
  price: 10,
  qty: 1
}]));
```

### 2. **XSS via Data Attributes in innerHTML**
**Location:** Lines 233, 236
**Risk:** HIGH
**Issue:** User-controlled data (item.name) is inserted into data attributes without proper escaping.

```javascript
// VULNERABLE:
data-dec-name="${item.name}"  // ❌ Can break attribute and inject
data-remove-name="${item.name}"
```

**Attack Vector:** If item.name contains `"`, it can break out of the attribute:
```javascript
item.name = 'test" onclick="alert(\'XSS\')" data-x="'
```

### 3. **XSS in Slider Product Rendering**
**Location:** Lines 530-552
**Risk:** MEDIUM-HIGH
**Issue:** Product data (name, price, desc, img, status) from fetched HTML pages is inserted into innerHTML template. While data comes from your own pages, if any page is compromised, XSS can occur.

### 4. **localStorage Injection / Prototype Pollution**
**Location:** Line 15
**Risk:** MEDIUM
**Issue:** JSON.parse on untrusted localStorage data without validation.

```javascript
// VULNERABLE:
let cart = JSON.parse(localStorage.getItem("zkm_cart")) || [];
```

**Attack Vector:** Malicious JSON could cause prototype pollution or unexpected behavior.

### 5. **Query Parameter Injection / Open Redirect**
**Location:** Lines 833, 1144
**Risk:** MEDIUM
**Issue:** User-controlled query parameters are used to construct URLs without validation.

```javascript
// VULNERABLE:
const url = `${picked.page}?q=${encodeURIComponent(picked.name)}`;
window.location.href = url;
```

**Attack Vector:** If `picked.page` is manipulated, could lead to open redirect:
```javascript
picked.page = "javascript:alert('XSS')" // or external malicious site
```

### 6. **CSS Selector Injection**
**Location:** Lines 1254, 1367, 1375
**Risk:** LOW-MEDIUM
**Issue:** User input used in querySelector without proper escaping.

```javascript
// PARTIALLY VULNERABLE:
const safe = String(name || "").replace(/"/g, '\\"');
return Array.from(document.querySelectorAll(`.product-card[data-name="${safe}"]`));
```

**Issue:** Only escapes quotes, but doesn't handle other special characters that could break the selector.

## 🟡 MEDIUM RISK ISSUES

### 7. **Unvalidated Fetch Responses**
**Location:** Lines 460, 738, 1042
**Risk:** MEDIUM
**Issue:** Fetched HTML is parsed without validation. If a page is compromised, malicious scripts could be executed.

### 8. **Email Validation Bypass**
**Location:** Line 943
**Risk:** LOW-MEDIUM
**Issue:** Basic regex validation can be bypassed with edge cases.

```javascript
const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
```

### 9. **No Rate Limiting on Cart Operations**
**Location:** Multiple locations
**Risk:** LOW
**Issue:** No protection against rapid cart manipulation attacks.

## 🟢 LOW RISK / BEST PRACTICES

### 10. **Missing Content Security Policy (CSP)**
**Issue:** No CSP headers mentioned, which could help prevent XSS.

### 11. **No Input Sanitization Library**
**Issue:** Manual escaping functions exist but aren't used consistently.

---

## ✅ RECOMMENDED FIXES

1. **Use textContent instead of innerHTML** for user data
2. **Escape all user input** before inserting into HTML/attributes
3. **Validate localStorage data** before parsing
4. **Sanitize URLs** before navigation
5. **Use DOMPurify** library for HTML sanitization
6. **Implement CSP headers**
7. **Add input validation** for all user inputs
8. **Use safer DOM methods** (createElement, textContent, setAttribute)



