/*
 * 根拠リンク一覧 / Source list
 *
 * ここに載せるのは「実際に開いて中身を確認したページ」だけです。
 * Only pages that were actually opened and read are listed here.
 *
 *   url          確認したページの URL
 *   checked      最終確認日（このレポジトリの管理者が中身を読んだ日）
 *   taxYear      そのページが対象にしている課税年度（年度に依らないページは null）
 *   pageModified ページ自身に表示されている更新日（PDF は版の表記）
 *
 * 年度更新のときは、URL を開き直し、checked と taxYear を書き換えてください。
 * CRA・法令・Wealthsimple のヘルプの文章そのものは MIT ライセンスの対象外です（引用とリンクのみ）。
 *
 * ws-* は Wealthsimple が公開しているヘルプ記事です（ログインなしで読めるページ）。
 * 申告ソフトの画面そのものには、このツールもこのレポジトリの管理者もアクセスしていません。
 */
(function (root) {
  'use strict';
  var TG = root.TG = root.TG || {};

  var CRA = 'https://www.canada.ca/en/revenue-agency/services/';
  var T4002 = CRA + 'forms-publications/publications/t4002/';
  var T2125TOPIC = CRA + 'tax/businesses/topics/sole-proprietorships-partnerships/report-business-income-expenses/completing-form-t2125';
  var T1LINES = CRA + 'tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/';
  var GST = CRA + 'tax/businesses/topics/gst-hst-businesses/';
  var PAYROLL = CRA + 'tax/businesses/topics/payroll/';
  var LAWS = 'https://laws-lois.justice.gc.ca/eng/acts/';
  var WSHELP = 'https://help.wealthsimple.com/hc/en-ca/articles/';

  TG.sources = {
    lastChecked: '2026-12-02',
    list: {
      't2125-form': {
        publisher: 'CRA',
        title: {
          ja: 'T2125 書式のページ（Statement of Business or Professional Activities）',
          en: 'Form T2125, Statement of Business or Professional Activities'
        },
        url: CRA + 'forms-publications/forms/t2125.html',
        checked: '2026-12-02',
        taxYear: 2025,
        pageModified: '2026-02-09'
      },
      't2125-pdf': {
        publisher: 'CRA',
        title: {
          ja: 'T2125 書式の PDF（T2125 E (25)・2025 年分）',
          en: 'Form T2125 PDF (T2125 E (25), for 2025)'
        },
        url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/t2125/t2125-25e.pdf',
        checked: '2026-12-02',
        taxYear: 2025,
        pageModified: 'T2125 E (25)'
      },
      't2125-completing': {
        publisher: 'CRA',
        title: { ja: 'Completing Form T2125（T2125 の書き方）', en: 'Completing Form T2125' },
        url: T2125TOPIC + '.html',
        checked: '2026-12-02',
        taxYear: null,
        pageModified: '2026-08-31'
      },
      't4002': {
        publisher: 'CRA',
        title: {
          ja: 'ガイド T4002（自営業の所得）の入口ページ',
          en: 'Guide T4002, Self-employed Business, Professional, Commission, Farming, and Fishing Income'
        },
        url: CRA + 'forms-publications/publications/t4002.html',
        checked: '2026-12-02',
        taxYear: 2025,
        pageModified: '2026-04-10'
      },
      't4002-ch2': {
        publisher: 'CRA',
        title: { ja: 'T4002 第 2 章 – Income（収入）', en: 'T4002 Chapter 2 – Income' },
        url: T4002 + 't4002-4.html',
        checked: '2026-12-02',
        taxYear: 2025,
        pageModified: '2026-04-16'
      },
      't4002-ch3': {
        publisher: 'CRA',
        title: { ja: 'T4002 第 3 章 – Expenses（経費）', en: 'T4002 Chapter 3 – Expenses' },
        url: T4002 + 't4002-5.html',
        checked: '2026-12-02',
        taxYear: 2025,
        pageModified: '2026-04-16'
      },
      'buh': {
        publisher: 'CRA',
        title: { ja: 'Business-use-of-home expenses（自宅の事業使用の経費）', en: 'Business-use-of-home expenses' },
        url: T2125TOPIC + '/business-use-home-expenses.html',
        checked: '2026-12-02',
        taxYear: null,
        pageModified: '2026-08-31'
      },
      's8-pdf': {
        publisher: 'CRA',
        title: {
          ja: 'Schedule 8 の PDF（5000-S8 E (25)・2025 年分）',
          en: 'Schedule 8 PDF, Canada Pension Plan Contributions and Overpayment (5000-S8 E (25), for 2025)'
        },
        url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5000-s8/5000-s8-25e.pdf',
        checked: '2026-12-02',
        taxYear: 2025,
        pageModified: '5000-S8 E (25)'
      },
      't1-on-pdf': {
        publisher: 'CRA',
        title: {
          ja: 'T1 申告書の PDF（オンタリオ州・5006-R・2025 年分）',
          en: 'T1 Income Tax and Benefit Return PDF (Ontario, 5006-R, for 2025)'
        },
        url: 'https://www.canada.ca/content/dam/cra-arc/formspubs/pbg/5006-r/5006-r-25e.pdf',
        checked: '2026-12-02',
        taxYear: 2025,
        pageModified: '5006-R E (25)'
      },
      'on-package': {
        publisher: 'CRA',
        title: { ja: 'オンタリオ州の申告書類一式のページ', en: 'Ontario income tax package' },
        url: CRA + 'forms-publications/tax-packages-years/general-income-tax-benefit-package/ontario.html',
        checked: '2026-12-02',
        taxYear: 2025,
        pageModified: null
      },
      'cpp-rates': {
        publisher: 'CRA',
        title: {
          ja: 'CPP contribution rates, maximums and exemptions（CPP の料率・上限・基礎控除）',
          en: 'CPP contribution rates, maximums and exemptions'
        },
        url: PAYROLL + 'payroll-deductions-contributions/canada-pension-plan-cpp/cpp-contribution-rates-maximums-exemptions.html',
        checked: '2026-12-02',
        taxYear: null,
        pageModified: '2026-11-09'
      },
      'cpp2-rates': {
        publisher: 'CRA',
        title: {
          ja: 'Second additional CPP contribution (CPP2) rates and maximums（CPP2 の料率と上限）',
          en: 'Second additional CPP contribution (CPP2) rates and maximums'
        },
        url: PAYROLL + 'calculating-deductions/making-deductions/second-additional-cpp-contribution-rates-maximums.html',
        checked: '2026-12-02',
        taxYear: null,
        pageModified: '2026-11-09'
      },
      'line-22200': {
        publisher: 'CRA',
        title: { ja: 'T1 の Line 22200（自営業の CPP の所得控除）', en: 'Line 22200 – Deduction for CPP or QPP contributions on self-employment income and other earnings' },
        url: T1LINES + 'line-22200-deduction-cpp-qpp-contributions-on-self-employment-other-earnings.html',
        checked: '2026-12-02',
        taxYear: 2025,
        pageModified: '2026-01-20'
      },
      'line-31000': {
        publisher: 'CRA',
        title: { ja: 'T1 の Line 31000（自営業の CPP 基本分の税額控除）', en: 'Line 31000 – Base CPP or QPP contributions on self-employment income and other earnings' },
        url: T1LINES + 'line-31000-cpp-qpp-contributions-on-self-employment-other-earnings.html',
        checked: '2026-12-02',
        taxYear: 2025,
        pageModified: '2026-01-20'
      },
      'line-42100': {
        publisher: 'CRA',
        title: { ja: 'T1 の Line 42100（自営業の CPP の納付額）', en: 'Line 42100 – CPP contributions payable on self-employment income and other earnings' },
        url: T1LINES + 'line-42100-cpp-contributions-payable-on-self-employment-other-earnings.html',
        checked: '2026-12-02',
        taxYear: 2025,
        pageModified: '2026-01-20'
      },
      'gst-register': {
        publisher: 'CRA',
        title: { ja: 'GST/HST の登録が必要になるとき（small supplier の基準）', en: 'When to register for and start charging the GST/HST' },
        url: GST + 'when-register-charge.html',
        checked: '2026-12-02',
        taxYear: null,
        pageModified: '2026-06-16'
      },
      'gst-rate': {
        publisher: 'CRA',
        title: { ja: 'GST/HST の請求と徴収（どの税率を使うか）', en: 'Charge and collect the GST/HST' },
        url: GST + 'charge-collect-which-rate.html',
        checked: '2026-12-02',
        taxYear: null,
        pageModified: '2026-04-08'
      },
      'gst-calculator': {
        publisher: 'CRA',
        title: { ja: 'GST/HST calculator (and rates)（州ごとの税率表）', en: 'GST/HST calculator (and rates)' },
        url: GST + 'charge-collect-which-rate/calculator.html',
        checked: '2026-12-02',
        taxYear: null,
        pageModified: '2025-04-01'
      },
      'rc4058': {
        publisher: 'CRA',
        title: { ja: 'ガイド RC4058 – Quick Method of Accounting for GST/HST（クイックメソッド）', en: 'Guide RC4058, Quick Method of Accounting for GST/HST' },
        url: CRA + 'forms-publications/publications/rc4058/quick-method-accounting-gst-hst.html',
        checked: '2026-12-02',
        taxYear: null,
        pageModified: '2025-07-21'
      },
      'ita-18': {
        publisher: 'Justice Laws',
        title: { ja: 'Income Tax Act 第 18 条（18(12)：自宅の作業スペース）', en: 'Income Tax Act, section 18 (subsection 18(12): work space in home)' },
        url: LAWS + 'I-3.3/section-18.html',
        checked: '2026-12-02',
        taxYear: null,
        pageModified: 'Act current to 2026-11-12'
      },
      'ita-67-1': {
        publisher: 'Justice Laws',
        title: { ja: 'Income Tax Act 第 67.1 条（飲食・接待の費用）', en: 'Income Tax Act, section 67.1 (expenses for food, etc.)' },
        url: LAWS + 'I-3.3/section-67.1.html',
        checked: '2026-12-02',
        taxYear: null,
        pageModified: 'Act current to 2026-11-12'
      },
      'cpp-act-10': {
        publisher: 'Justice Laws',
        title: { ja: 'Canada Pension Plan 第 10 条（自営業者の拠出）', en: 'Canada Pension Plan, section 10 (contributions on self-employed earnings)' },
        url: LAWS + 'C-8/section-10.html',
        checked: '2026-12-02',
        taxYear: null,
        pageModified: null
      },
      'eta-148': {
        publisher: 'Justice Laws',
        title: { ja: 'Excise Tax Act 第 148 条（small supplier）', en: 'Excise Tax Act, section 148 (small suppliers)' },
        url: LAWS + 'E-15/section-148.html',
        checked: '2026-12-02',
        taxYear: null,
        pageModified: null
      },
      'ws-t2125': {
        publisher: 'Wealthsimple',
        title: {
          ja: 'Wealthsimple ヘルプ: Report self-employment income on a T2125',
          en: 'Wealthsimple Help Centre: Report self-employment income on a T2125'
        },
        url: WSHELP + '4408339655323-Report-self-employment-income-on-a-T2125',
        checked: '2026-12-03',
        taxYear: null,
        pageModified: '2026-01-15'
      },
      'ws-quick': {
        publisher: 'Wealthsimple',
        title: {
          ja: 'Wealthsimple ヘルプ: Report income using the Quick Method for GST/HST',
          en: 'Wealthsimple Help Centre: Report income using the Quick Method for GST/HST'
        },
        url: WSHELP + '4409716533147-Report-income-using-the-Quick-Method-for-GST-HST',
        checked: '2026-12-03',
        taxYear: null,
        pageModified: '2025-01-12'
      },
      'ws-home': {
        publisher: 'Wealthsimple',
        title: {
          ja: 'Wealthsimple ヘルプ: Claim rent for a small business or home office',
          en: 'Wealthsimple Help Centre: Claim rent for a small business or home office'
        },
        url: WSHELP + '4409775009691-Claim-rent-for-a-small-business-or-home-office',
        checked: '2026-12-03',
        taxYear: null,
        pageModified: '2025-01-12'
      }
    }
  };
})(typeof window !== 'undefined' ? window : this);
