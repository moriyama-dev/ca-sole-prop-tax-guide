/*
 * 書き出しファイルの暗号化 / Export file encryption
 *
 * ブラウザに組み込まれている Web Crypto だけを使います（外部ライブラリなし）。
 *   鍵の作り方: PBKDF2（SHA-256、60 万回）でパスワードから 256 ビットの鍵を作る
 *   暗号:       AES-GCM（256 ビット、IV 12 バイト）
 *   salt（16 バイト）と IV は書き出しのたびに新しく乱数で作る
 *   課税年度などの見出し情報は「追加認証データ」に入れ、書き換えられたら復号が失敗するようにする
 *
 * パスワードはどこにも保存しません。忘れると復号できません。
 */
(function (root) {
  'use strict';
  var TG = root.TG = root.TG || {};

  var ITERATIONS = 600000;
  var MIN_ITERATIONS = 100000;
  var MAX_ITERATIONS = 5000000;
  var SALT_BYTES = 16;
  var IV_BYTES = 12;

  function subtle() {
    var c = root.crypto;
    return (c && c.subtle && typeof c.getRandomValues === 'function') ? c.subtle : null;
  }

  function available() { return !!subtle(); }

  function toBase64(buf) {
    var bytes = new Uint8Array(buf);
    var s = '';
    for (var i = 0; i < bytes.length; i += 1) s += String.fromCharCode(bytes[i]);
    return root.btoa(s);
  }

  function fromBase64(str) {
    if (typeof str !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(str)) throw new Error('bad-base64');
    var s = root.atob(str);
    var bytes = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i += 1) bytes[i] = s.charCodeAt(i);
    return bytes;
  }

  function utf8(str) { return new root.TextEncoder().encode(str); }

  function deriveKey(password, salt, iterations) {
    var s = subtle();
    return s.importKey('raw', utf8(password), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return s.deriveKey(
        { name: 'PBKDF2', hash: 'SHA-256', salt: salt, iterations: iterations },
        base,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );
    });
  }

  /*
   * plaintext: 文字列, password: 文字列, aad: 文字列（見出し情報）
   * 戻り値: { kdf, cipher, ciphertext }（すべて JSON にそのまま入れられる形）
   */
  function encrypt(plaintext, password, aad) {
    if (!available()) return Promise.reject(new Error('crypto-unavailable'));
    var salt = root.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
    var iv = root.crypto.getRandomValues(new Uint8Array(IV_BYTES));
    return deriveKey(password, salt, ITERATIONS).then(function (key) {
      return subtle().encrypt({ name: 'AES-GCM', iv: iv, additionalData: utf8(aad || '') }, key, utf8(plaintext));
    }).then(function (ct) {
      return {
        kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations: ITERATIONS, salt: toBase64(salt) },
        cipher: { name: 'AES-GCM', length: 256, iv: toBase64(iv) },
        ciphertext: toBase64(ct)
      };
    });
  }

  /* パスワード違い・改ざんは Error('decrypt-failed') になる */
  function decrypt(box, password, aad) {
    if (!available()) return Promise.reject(new Error('crypto-unavailable'));
    var salt, iv, ct, iterations;
    try {
      if (!box || !box.kdf || !box.cipher) throw new Error('bad-format');
      if (box.kdf.name !== 'PBKDF2' || box.kdf.hash !== 'SHA-256' || box.cipher.name !== 'AES-GCM') throw new Error('bad-format');
      iterations = box.kdf.iterations;
      if (typeof iterations !== 'number' || iterations % 1 !== 0 || iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS) throw new Error('bad-format');
      salt = fromBase64(box.kdf.salt);
      iv = fromBase64(box.cipher.iv);
      ct = fromBase64(box.ciphertext);
      if (salt.length < 8 || iv.length !== IV_BYTES || ct.length < 16) throw new Error('bad-format');
    } catch (e) {
      return Promise.reject(new Error('bad-format'));
    }
    return deriveKey(password, salt, iterations).then(function (key) {
      return subtle().decrypt({ name: 'AES-GCM', iv: iv, additionalData: utf8(aad || '') }, key, ct);
    }).then(function (buf) {
      return new root.TextDecoder('utf-8', { fatal: true }).decode(buf);
    }, function () {
      throw new Error('decrypt-failed');
    });
  }

  TG.crypto = {
    available: available,
    encrypt: encrypt,
    decrypt: decrypt,
    params: { kdf: 'PBKDF2-SHA-256', iterations: ITERATIONS, cipher: 'AES-256-GCM' }
  };
})(typeof window !== 'undefined' ? window : this);
