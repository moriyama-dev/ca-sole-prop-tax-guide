/*
 * 毎年変わる数値 / Numbers that change every year
 *
 * 年度更新のときに直すのは、基本的にこのファイルと data/sources.js だけです。
 * 値は必ず canada.ca の現行ページを開いて確認してから書いてください（記憶で書かない）。
 *
 * 各値には「どの年の値か（valueYear）」と「根拠（source = data/sources.js の id）」を付けています。
 * 対象年度の値がまだ公開されていないときは、公開済みの最新年度の値を入れ、
 * valueYear をその年にしたままにします。画面には「◯年分の値です。公開後に要確認」と出ます。
 * 推測で埋めないこと。確認できない値は null のままにします（画面では「未確認」と表示）。
 *
 * 金額はドル、料率はパーセント（9.9 は 9.9%）で書きます。
 */
(function (root) {
  'use strict';
  var TG = root.TG = root.TG || {};

  /* GST/HST の数値は年度ではなく「確認した日」時点の現行値です。 */
  var gstCurrent = {
    hstRateOntarioPct:       { value: 13,     valueYear: null, source: 'gst-calculator' },
    smallSupplierThreshold:  { value: 30000,  valueYear: null, source: 'gst-register' },
    quickServicesPct:        { value: 8.8,    valueYear: null, source: 'rc4058' },
    quickGoodsResalePct:     { value: 4.4,    valueYear: null, source: 'rc4058' },
    quickCreditPct:          { value: 1,      valueYear: null, source: 'rc4058' },
    quickCreditBase:         { value: 30000,  valueYear: null, source: 'rc4058' },
    quickEligibilityLimit:   { value: 400000, valueYear: null, source: 'rc4058' }
  };

  TG.rates = {
    lastChecked: '2026-12-02',

    /* 公開済みの最新の書式・ガイドの版（課税年度） */
    formEdition: { t2125: 2025, schedule8: 2025, t4002: 2025 },

    /* このツールで選べる課税年度と、最初に選ばれる年度 */
    supportedYears: [2025, 2026],
    defaultYear: 2026,

    years: {
      2025: {
        cpp: {
          /* Schedule 8（2025 年分）の Part 2 と Part 4 に印字されている値 */
          ympe:                     { value: 71300, valueYear: 2025, source: 's8-pdf' },
          yampe:                    { value: 81200, valueYear: 2025, source: 's8-pdf' },
          basicExemption:           { value: 3500,  valueYear: 2025, source: 's8-pdf' },
          maxContributoryEarnings:  { value: 67800, valueYear: 2025, source: 's8-pdf' },
          selfBaseRatePct:          { value: 9.9,   valueYear: 2025, source: 's8-pdf' },
          selfFirstAdditionalRatePct:  { value: 2,  valueYear: 2025, source: 's8-pdf' },
          selfSecondAdditionalRatePct: { value: 8,  valueYear: 2025, source: 's8-pdf' },
          baseCreditSharePct:       { value: 50,    valueYear: 2025, source: 's8-pdf' },
          /* 検算用：公開されている上限額 */
          publishedMaxBaseAndFirst: { value: 8068.20, valueYear: 2025, source: 'cpp-rates' },
          publishedMaxSecond:       { value: 792.00,  valueYear: 2025, source: 'cpp2-rates' }
        },
        meals: {
          deductiblePct: { value: 50, valueYear: 2025, source: 't4002-ch3' }
        },
        gst: gstCurrent
      },

      2026: {
        cpp: {
          /* 2026 年の上限・基礎控除は CRA の料率ページで公開済み */
          ympe:                     { value: 74600, valueYear: 2026, source: 'cpp-rates' },
          yampe:                    { value: 85000, valueYear: 2026, source: 'cpp2-rates' },
          basicExemption:           { value: 3500,  valueYear: 2026, source: 'cpp-rates' },
          maxContributoryEarnings:  { value: 71100, valueYear: 2026, source: 'cpp-rates' },
          /*
           * 基本分 9.9% と第 1 上乗せ分 2% の「内訳」と、基本分の 50% を税額控除に回す扱いは、
           * 2025 年分の Schedule 8 に印字された値です。2026 年分の Schedule 8 は未公開（2026-12-02 時点）。
           * 合計の 11.9%（従業員 5.95% の 2 倍）と CPP2 の 8%（4% の 2 倍）は 2026 年の料率ページと一致します。
           */
          selfBaseRatePct:          { value: 9.9,   valueYear: 2025, source: 's8-pdf' },
          selfFirstAdditionalRatePct:  { value: 2,  valueYear: 2025, source: 's8-pdf' },
          selfSecondAdditionalRatePct: { value: 8,  valueYear: 2026, source: 'cpp2-rates' },
          baseCreditSharePct:       { value: 50,    valueYear: 2025, source: 's8-pdf' },
          publishedMaxBaseAndFirst: { value: 8460.90, valueYear: 2026, source: 'cpp-rates' },
          publishedMaxSecond:       { value: 832.00,  valueYear: 2026, source: 'cpp2-rates' }
        },
        meals: {
          /* T4002 の 2026 年分は未公開。2025 年分の値。 */
          deductiblePct: { value: 50, valueYear: 2025, source: 't4002-ch3' }
        },
        gst: gstCurrent
      }
    }
  };
})(typeof window !== 'undefined' ? window : this);
