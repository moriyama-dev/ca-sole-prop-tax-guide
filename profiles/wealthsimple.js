/*
 * 対応表：Wealthsimple Tax
 *
 * このファイルは「このツールの項目が、Wealthsimple Tax のどこに当たるか」を決めます。
 * このツールは Wealthsimple に一切アクセスしません。利用者が自分の画面を見ながら金額を写します。
 *
 * 確認できていること（Wealthsimple が公開しているヘルプ記事で確認。出典は data/sources.js の ws-*）:
 *   - 区画の名前（Business, Professional, and Commission Income と、その中の小区画の名前）
 *   - クイックメソッドの 2 つの欄の名前
 *   - 賃貸の人の家賃は、Business-use-of-home expenses の "Other Expenses" に入れること
 *
 * 確認できていないこと（verified: false）:
 *   - 小区画の中での欄の並び順と、個々の欄の名前。今は T2125 書式（2025 年版）の順です。
 *   - 実際の画面を見て確かめたら、sections の items の順番を並べ替え、fields に欄の名前を足してください。
 *
 * 書き方:
 *   sections[].mode     'paste'   = 利用者が Wealthsimple に入れる金額（貼り付けモードに出す）
 *                       'compare' = 申告ソフトが自分で計算する金額（貼り付けない。照合に使う）
 *   screens[小区画 id]  Wealthsimple の小区画の名前（name）と出典（src）
 *   fields[項目 id]     その項目についての Wealthsimple 固有の案内。
 *                       label = Wealthsimple の画面の欄名（ヘルプ記事が引用しているものだけ）
 *                       note  = 案内文、src = 出典
 *   reconcile           照合する合計。parts は、その合計を作る入力行（sign: -1 は引く行）。
 *                       差額が parts のどれかと同じなら「入れ忘れ」「二重」の見当を付ける。
 *                       also は、同じ金額が入る T1 の行。hint は、合わないときに出す案内の種類。
 *
 * Wealthsimple は Wealthsimple Technologies Inc. の商標です。このプロジェクトは同社と無関係です。
 */
(function (root) {
  'use strict';
  var TG = root.TG = root.TG || {};
  TG.profiles = TG.profiles || {};

  function plus(ids) { return ids.map(function (id) { return { id: id, sign: 1 }; }); }

  var EXPENSES = ['8521', '8523', '8590', '8690', '8710', '8760', '8810', '8811', '8860', '8871', '8910',
    '8960', '9060', '9180', '9200', '9220', '9224', '9275', '9281', '9936', '9270'];

  TG.profiles.wealthsimple = {
    id: 'wealthsimple',
    name: { ja: 'Wealthsimple Tax', en: 'Wealthsimple Tax' },
    verified: false,
    checked: '2026-12-03',
    basedOn: 'T2125 E (25)',
    note: {
      ja: '区画の名前は Wealthsimple の公開ヘルプで確認しています。区画の中での欄の並び順は未確認で、T2125 書式（2025 年版）の順に並べています。行番号と英語の項目名を手がかりに探してください。',
      en: 'The section names were checked against Wealthsimple\'s public help articles. The order of the fields inside each section has not been checked; items follow Form T2125 (2025 edition). Match by line number and by the English item name.'
    },

    /* Wealthsimple Tax に追加する区画 */
    product: {
      section: 'Business, Professional, and Commission Income',
      src: 'ws-t2125',
      first: {
        ja: '最初に Identification の小区画（事業の名前、GST/HST 番号、所得の種類、住所、会計年度、業種コードなど）を入れます。金額ではないので、このツールでは扱いません。',
        en: 'Fill in the Identification subsection first (business name, GST/HST number, income type, address, fiscal year, industry code and so on). These are not amounts, so this tool does not cover them.'
      }
    },

    screens: {
      income: { name: 'Income & Expenses', src: 'ws-t2125' },
      cogs: { name: 'Income & Expenses', src: 'ws-t2125' },
      expenses: { name: 'Income & Expenses', src: 'ws-t2125' },
      home: { name: 'Business-use-of-home expenses', src: 'ws-home' }
    },

    fields: {
      '3A': {
        src: 'ws-quick',
        note: {
          ja: 'ヘルプは、税込みの売上を最初に入れ、売上がなければ 0 を入れる、と説明しています。',
          en: 'The help article says to enter gross sales including sales tax first, and 0 if there were none.'
        }
      },
      '3B': {
        src: 'ws-t2125',
        note: {
          ja: 'ヘルプは、売上税は売上の次の行に入れる、と説明しています。返品・値引きは別の項目として挙げられていて、欄が分かれているかは未確認です。分かれている場合は、この金額を内訳ごとに分けて入れます。',
          en: 'The help article says sales tax goes on the row after gross sales. It lists returns, allowances and discounts as a separate point; whether that is a separate field has not been checked. If it is, split this amount accordingly.'
        }
      },
      '3D': {
        src: 'ws-quick',
        label: 'GST/HST collected or collectible on sales, commissions and fees eligible for the Quick Method',
        note: {
          ja: '先に "Are you using the Quick Method?" に Yes と答えると出る、上の欄です。',
          en: 'The upper field that appears after you answer Yes to "Are you using the Quick Method?".'
        }
      },
      '3E': {
        src: 'ws-quick',
        label: 'For each applicable remittance rate, include (sales, commissions and fees eligible for the Quick Method plus GST/HST collected or collectible) multiplied by Quick Method remittance rate',
        note: {
          ja: 'クイックメソッドの下の欄です。CRA に実際に納めた金額を入れます。',
          en: 'The lower Quick Method field. Enter the amount you actually remitted to the CRA.'
        }
      },
      '9281': {
        src: 'ws-t2125',
        note: {
          ja: 'Wealthsimple には Motor Vehicle Expenses という別の小区画があります。そこに車の費用を入れる作りで、この合計額をそのまま入れる欄があるかは未確認です。',
          en: 'Wealthsimple has a separate Motor Vehicle Expenses subsection where vehicle costs are entered. Whether there is a field for this total as it stands has not been checked.'
        }
      },
      '9936': {
        src: 'ws-t2125',
        note: {
          ja: 'Wealthsimple には Capital Cost Allowance (CCA) という別の小区画があります。自分で計算済みの合計だけを入れる "report totals only" という選び方がある、とヘルプに書かれています。',
          en: 'Wealthsimple has a separate Capital Cost Allowance (CCA) subsection. The help article says there is a "report totals only" option for people who already worked out the totals.'
        }
      },
      '7G': {
        src: 'ws-t2125',
        note: {
          ja: 'ヘルプは、賃貸の人の家賃は "Other Expenses" に入れる、と説明しています。',
          en: 'The help article says renters enter their rent under "Other Expenses".'
        }
      },
      '7I': {
        src: 'ws-t2125',
        note: {
          ja: 'ヘルプは、仕事場の広さと使った時間をもとに入れる、と説明しています。Wealthsimple が割合から計算する作りの場合、この金額を入れる欄はありません。そのときは割合を入れ、照合で自宅オフィスの金額を見比べてください。',
          en: 'The help article says these expenses are reported based on office size and business-use time. If Wealthsimple works the amount out from a proportion, there is no field for this amount. Enter the proportion instead and compare the home-office amount in the check below.'
        }
      }
    },

    sections: [
      { id: 'income',   mode: 'paste',   items: ['3A', '3B', '3C', '3D', '3E', '3F', '3G', '8000', '8290', '8230', '3O', '8299'] },
      { id: 'cogs',     mode: 'paste',   items: ['3P', '8300', '8320', '8340', '8360', '8450', '3V', '8500', '8518', '8519'] },
      { id: 'expenses', mode: 'paste',   items: ['4A', '8521', '8523', '8590', '8690', '8710', '8760', '8810', '8811', '8860', '8871', '8910', '8960', '9060', '9180', '9200', '9220', '9224', '9275', '9281', '9936', '9270', '9368', '9369'] },
      { id: 'net',      mode: 'compare', items: ['5D', '9945', '9946'] },
      { id: 'home',     mode: 'paste',   items: ['7A', '7B', '7C', '7D', '7E', '7F', '7G', '7H', '7I', '7J', '7K', '7L', '7M', '7N', '7O', '7P'] },
      { id: 'cpp',      mode: 'compare', items: ['s8-other', 's8-1', 's8-3', 's8-4', 's8-5', 's8-6', 's8-7', 's8-8', 's8-9', 's8-10', 's8-11', 's8-12', 's8-13', 's8-14', 's8-15', 's8-16', 's8-17'] },
      { id: 't1',       mode: 'compare', items: ['t1-gross', 't1-net', 't1-22200', 't1-31000', 't1-42100'] }
    ],

    /* 貼り付けたあとに見比べる合計（上から順に確かめる） */
    reconcile: [
      { id: '8299', also: 't1-gross', parts: [{ id: '3A', sign: 1 }, { id: '3B', sign: -1 }, { id: '3D', sign: 1 }, { id: '3E', sign: -1 }, { id: '8290', sign: 1 }, { id: '8230', sign: 1 }] },
      { id: '8518', parts: plus(['8300', '8320', '8340', '8360', '8450']).concat([{ id: '8500', sign: -1 }]) },
      { id: '9368', parts: plus(EXPENSES) },
      { id: '9369' },
      { id: '9945', hint: 'home' },
      { id: '9946', also: 't1-net' },
      { id: 't1-42100', hint: 'cpp' },
      { id: 't1-22200', hint: 'cpp' },
      { id: 't1-31000', hint: 'cpp' }
    ]
  };

  TG.activeProfile = 'wealthsimple';
})(typeof window !== 'undefined' ? window : this);
