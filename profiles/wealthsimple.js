/*
 * 入力順の定義：Wealthsimple Tax
 *
 * 今は「T2125 書式（2025 年版）の順」に並べているだけです。
 * Wealthsimple Tax の実際の画面の並びは未確認（verified: false）で、あとで差し替える前提です。
 * このツールは Wealthsimple に一切アクセスしません。利用者が自分の画面を見ながら金額を写します。
 *
 * 差し替えるときは、sections の順番と、各 section の items（data/t2125.js の id）の順番を
 * 実際の画面に合わせて並べ替えてください。項目の中身（説明・計算式）は data/t2125.js にあります。
 *
 * Wealthsimple は Wealthsimple Technologies Inc. の商標です。このプロジェクトは同社と無関係です。
 */
(function (root) {
  'use strict';
  var TG = root.TG = root.TG || {};
  TG.profiles = TG.profiles || {};

  TG.profiles.wealthsimple = {
    id: 'wealthsimple',
    name: { ja: 'Wealthsimple Tax', en: 'Wealthsimple Tax' },
    verified: false,
    basedOn: 'T2125 E (25)',
    note: {
      ja: '項目は T2125 書式（2025 年版）の順に並んでいます。Wealthsimple Tax の画面の並びとは違うことがあるので、行番号と英語の項目名を手がかりに探してください。',
      en: 'Items follow the order of Form T2125 (2025 edition). The order on the Wealthsimple Tax screens may differ, so match by line number and by the English item name.'
    },
    sections: [
      { id: 'income',   items: ['3A', '3B', '3C', '3D', '3E', '3F', '3G', '8000', '8290', '8230', '3O', '8299'] },
      { id: 'cogs',     items: ['3P', '8300', '8320', '8340', '8360', '8450', '3V', '8500', '8518', '8519'] },
      { id: 'expenses', items: ['4A', '8521', '8523', '8590', '8690', '8710', '8760', '8810', '8811', '8860', '8871', '8910', '8960', '9060', '9180', '9200', '9220', '9224', '9275', '9281', '9936', '9270', '9368', '9369'] },
      { id: 'net',      items: ['5D', '9945', '9946'] },
      { id: 'home',     items: ['7A', '7B', '7C', '7D', '7E', '7F', '7G', '7H', '7I', '7J', '7K', '7L', '7M', '7N', '7O', '7P'] },
      { id: 'cpp',      items: ['s8-other', 's8-1', 's8-3', 's8-4', 's8-5', 's8-6', 's8-7', 's8-8', 's8-9', 's8-10', 's8-11', 's8-12', 's8-13', 's8-14', 's8-15', 's8-16', 's8-17'] },
      { id: 't1',       items: ['t1-gross', 't1-net', 't1-22200', 't1-31000', 't1-42100'] }
    ]
  };

  TG.activeProfile = 'wealthsimple';
})(typeof window !== 'undefined' ? window : this);
