/*
 * 項目定義 / Item definitions
 *
 *   TG.forms.items     T2125（2025 年版 = T2125 E (25)）と Schedule 8 Part 4（5000-S8 E (25)）の項目
 *   TG.forms.sections  画面のまとまり（タイトルと前置き）
 *
 * 行番号・項目名（official）は、CRA が公開している書式 PDF の表記をそのまま確認して書いています。
 * 説明（desc / detail）は CRA の文章の翻訳ではなく、このツールの作者が自分の言葉で書いたものです。
 * CRA の原文は quote に短く引用し、出典（data/sources.js の id）を付けています。
 *
 * 項目の書き方:
 *   line      画面に出す行番号。事業所得と専門職所得で違うときは { business, professional }
 *   amount    書式上の「amount 4B」のような記号（あれば）
 *   kind      'input' = 利用者が入れる / 'calc' = 自動計算
 *   expr      自動計算の式。'id' = 他の項目、['add', ...] ['sub', a, b] ['min', a, b] ['pos', a]（0 未満は 0）
 *             ['rate', a, 'cpp.xxx']（a × 料率）['k', 'cpp.xxx']（data/rates.js の金額）
 *             ['ifType', 'business', a, b] ['ifGst', 'quick', a, b]
 *   show      { type: 'business' } / { gst: 'quick' } のときだけ表示
 *   refs      根拠。src は data/sources.js の id、anchor はページ内の位置
 *
 * 文中の {$cpp.ympe} や {%gst.quickServicesPct} は data/rates.js の値に置き換わります。
 */
(function (root) {
  'use strict';
  var TG = root.TG = root.TG || {};

  var items = {};
  var order = [];
  function def(id, o) { o.id = id; items[id] = o; order.push(id); }

  /* よく使う根拠 */
  var FORM = { src: 't2125-pdf' };
  function ch2(anchor) { return { src: 't4002-ch2', anchor: anchor }; }
  function ch3(anchor) { return { src: 't4002-ch3', anchor: anchor }; }
  var S8 = { src: 's8-pdf' };

  /* ------------------------------------------------------------------ *
   * Part 3A / 3B – 収入
   * ------------------------------------------------------------------ */
  def('3A', {
    section: 'income', kind: 'input',
    line: { business: '3A', professional: '3H' },
    name: { ja: '売上・手数料・報酬の合計（税込み）', en: 'Gross sales, commissions, or fees' },
    official: {
      business: 'Gross sales, commissions, or fees (include GST/HST collected or collectible)',
      professional: 'Gross professional fees including work-in-progress (WIP) and GST/HST collected or collectible'
    },
    desc: {
      ja: 'この年度の売上・手数料・報酬をすべて足した金額です。GST/HST を請求している人は、受け取った（請求した）GST/HST も含めた金額を入れます。お金以外で受け取ったもの（物やサービスとの交換）も、その価値を含めます。',
      en: 'Everything you billed or earned from the business in the year. If you charge GST/HST, include the GST/HST you collected or billed. Payment in kind (goods or services you received instead of money) counts too, at its value.'
    },
    detail: {
      ja: '例（HST 登録あり・通常の方法）：請求書の合計が 113,000 ドル（うち HST 13,000 ドル）なら、ここに 113,000、次の行に 13,000 を入れます。差し引きの 100,000 が税抜きの売上になります。\n例（GST/HST 未登録）：請求書の合計が 28,000 ドルで税を請求していないなら、ここに 28,000 を入れ、次の行は返品や値引きがなければ 0 です。\n専門職所得（Part 3B）の場合は、年度末時点でまだ終わっていない仕事（WIP）の扱いが関係します。該当する人は T4002 の Chapter 2 を確認してください。',
      en: 'Example (HST registrant, regular method): your invoices total $113,000, of which $13,000 is HST. Enter 113,000 here and 13,000 on the next line. The difference, $100,000, is your sales before tax.\nExample (not registered): your invoices total $28,000 and you charged no tax. Enter 28,000 here; the next line is 0 unless you had returns or discounts.\nFor professional income (Part 3B), work-in-progress (WIP) at year-end matters. If that applies to you, read Chapter 2 of Guide T4002.'
    },
    refs: [FORM, ch2('tocch2slscmmssnsrfs')]
  });

  def('3B', {
    section: 'income', kind: 'input',
    line: { business: '3B', professional: '3I' },
    name: { ja: '上の金額に含まれる GST/HST・返品・値引き', en: 'GST/HST, returns, allowances and discounts included above' },
    official: {
      business: 'GST/HST, provincial sales tax, returns, allowances, discounts, and GST/HST adjustments (included in amount 3A)',
      professional: 'GST/HST, provincial sales tax, returns, allowances, discounts, and GST/HST adjustments (included in amount 3H)'
    },
    desc: {
      ja: '上の行に含めた金額のうち、GST/HST、州の売上税、返品、値引きなど「自分の売上にならない分」を入れます。GST/HST 未登録で、返品も値引きもなければ 0 のままです。',
      en: 'The part of the line above that is not really your revenue: GST/HST, provincial sales tax, returns, allowances and discounts. If you are not registered and had no returns or discounts, leave it at 0.'
    },
    refs: [FORM, ch2('tocch2slscmmssnsrfs')]
  });

  def('3C', {
    section: 'income', kind: 'calc', expr: ['sub', '3A', '3B'],
    line: { business: '3C', professional: '3J' },
    name: { ja: '小計（税などを引いた売上）', en: 'Subtotal (sales net of tax, returns and discounts)' },
    official: { business: 'Subtotal: Amount 3A minus amount 3B', professional: 'Subtotal: Amount 3H minus amount 3I' },
    desc: { ja: '上の 2 行の差です。', en: 'The first line minus the second.' },
    refs: [FORM]
  });

  def('3D', {
    section: 'income', kind: 'input', show: { gst: 'quick' },
    line: { business: '3D', professional: '3K' },
    name: { ja: 'クイックメソッド対象の売上にかかった GST/HST', en: 'GST/HST on sales eligible for the quick method' },
    official: {
      business: 'GST/HST collected or collectible on sales, commissions, and fees eligible for the quick method',
      professional: 'GST/HST collected or collectible on professional fees eligible for the quick method'
    },
    desc: {
      ja: 'クイックメソッドを選んでいる人だけが使う行です。クイックメソッドの対象になる売上について、請求した GST/HST の合計を入れます。',
      en: 'Only for people who elected the quick method. Enter the GST/HST you charged on the sales that are eligible for the quick method.'
    },
    detail: {
      ja: 'クイックメソッドでは、受け取った GST/HST の一部だけを CRA に納め、残りは手元に残ります。この「残った分」は政府からの補助として収入に足す決まりで、3D・3E・3F の 3 行はその金額を出すためのものです。\n例（オンタリオ州でサービスを提供・HST {%gst.hstRateOntarioPct}）：税込みの売上が 113,000 ドル（うち HST 13,000）の場合、3D は 13,000。納める額（3E）は 113,000 × {%gst.quickServicesPct} = 9,944。差額の 3,056 が 3F になり、税抜き売上 100,000 に足されて 3G は 103,056 になります。\n料率は CRA のガイド RC4058 の表で確認した値です（オンタリオ州に事業所があり、HST {%gst.hstRateOntarioPct} の売上の場合：サービス業 {%gst.quickServicesPct}、仕入れて売る事業 {%gst.quickGoodsResalePct}）。自分がどの料率に当たるかは RC4058 で確かめてください。',
      en: 'Under the quick method you remit only part of the GST/HST you collect and keep the rest. The part you keep is treated as government assistance and added to income. Lines 3D, 3E and 3F work out that amount.\nExample (services in Ontario, HST at {%gst.hstRateOntarioPct}): sales including HST are $113,000 ($13,000 of it HST). 3D is 13,000. The amount remitted (3E) is 113,000 × {%gst.quickServicesPct} = 9,944. The difference, 3,056, is 3F; it is added to the $100,000 of sales before tax, so 3G is 103,056.\nThe rates come from the table in CRA Guide RC4058 (permanent establishment in Ontario, supplies at HST {%gst.hstRateOntarioPct}: {%gst.quickServicesPct} for service businesses, {%gst.quickGoodsResalePct} for businesses that buy goods for resale). Check RC4058 to see which rate applies to you.'
    },
    refs: [FORM, ch2('tocch2slscmmssnsrfs'), { src: 'rc4058', anchor: 'P225_18783' }]
  });

  def('3E', {
    section: 'income', kind: 'input', show: { gst: 'quick' },
    line: { business: '3E', professional: '3L' },
    name: { ja: 'クイックメソッドで納めた GST/HST', en: 'GST/HST remitted under the quick method' },
    official: {
      business: 'GST/HST remitted: (sales, commissions, and fees eligible for the quick method plus GST/HST collected or collectible) multiplied by the applicable quick method remittance rate',
      professional: 'GST/HST remitted: (professional fees eligible for the quick method plus GST/HST collected or collectible) multiplied by the applicable quick method remittance rate'
    },
    desc: {
      ja: '対象の売上（GST/HST 込み）に、自分に当てはまるクイックメソッドの料率を掛けた金額です。GST/HST の申告書の line 103 に入れた金額と同じになります。',
      en: 'Eligible sales including GST/HST, multiplied by the quick method remittance rate that applies to you. It is the same amount you put on line 103 of your GST/HST return.'
    },
    quote: {
      text: 'This is the amount you enter on line 103 of your GST/HST return if you are filing electronically using GST/HST NETFILE or filing a paper GST/HST return',
      src: 't4002-ch2', anchor: 'tocch2slscmmssnsrfs'
    },
    refs: [FORM, ch2('tocch2slscmmssnsrfs'), { src: 'rc4058', anchor: 'P225_18783' }]
  });

  def('3F', {
    section: 'income', kind: 'calc', expr: ['sub', '3D', '3E'], show: { gst: 'quick' },
    line: { business: '3F', professional: '3M' },
    name: { ja: 'クイックメソッドで手元に残った分', en: 'Amount kept under the quick method' },
    official: { business: 'Subtotal: Amount 3D minus amount 3E', professional: 'Subtotal: Amount 3K minus amount 3L' },
    desc: { ja: '請求した GST/HST から、納めた分を引いた金額です。収入に足されます。', en: 'GST/HST charged minus the amount remitted. It is added to income.' },
    refs: [FORM]
  });

  def('3G', {
    section: 'income', kind: 'calc', expr: ['add', '3C', ['ifGst', 'quick', '3F', 0]],
    line: { business: '3G', professional: '3N' },
    name: { ja: '調整後の売上', en: 'Adjusted gross sales or fees' },
    official: {
      business: 'Adjusted gross sales: Amount 3C plus amount 3F (enter on line 8000 of Part 3C)',
      professional: 'Adjusted professional fees: Amount 3J plus amount 3M (enter on line 8000 of Part 3C)'
    },
    desc: { ja: '小計に、クイックメソッドで手元に残った分（あれば）を足した金額です。', en: 'The subtotal plus the amount kept under the quick method, if any.' },
    refs: [FORM, ch2('tocch2djstdgrssles')]
  });

  /* ------------------------------------------------------------------ *
   * Part 3C – 総収入
   * ------------------------------------------------------------------ */
  def('8000', {
    section: 'income', kind: 'calc', expr: '3G', line: '8000',
    name: { ja: '調整後の売上（上の行と同じ金額）', en: 'Adjusted gross sales or adjusted professional fees' },
    official: 'Adjusted gross sales (amount 3G) or adjusted professional fees (amount 3N)',
    desc: { ja: '上の行の金額をそのまま入れる行です。', en: 'Carries the amount from the line above.' },
    refs: [FORM, ch2('tocch2ln8000')]
  });

  def('8290', {
    section: 'income', kind: 'input', line: '8290',
    name: { ja: '前年に差し引いた引当金（リザーブ）', en: 'Reserves deducted last year' },
    official: 'Reserves deducted last year',
    desc: {
      ja: '前年の申告で引当金（reserve）を差し引いた人だけが入れます。差し引いていなければ 0 のままです。',
      en: 'Only if you deducted a reserve on last year\'s return. Otherwise leave it at 0.'
    },
    refs: [FORM, ch2('tocch2ln8290')]
  });

  def('8230', {
    section: 'income', kind: 'input', memo: true, line: '8230',
    name: { ja: 'その他の収入（内容を書く）', en: 'Other income (specify)' },
    official: 'Other income (specify)',
    desc: {
      ja: '売上以外で事業に関係して入ってきたお金です。たとえば、過去に貸倒れとして落とした売掛金が戻ってきた分、事業に関係する賞品、経費や資産の取得費から引けない補助金などです。クイックメソッドの 1% の控除（上限あり）を受けた人は、その金額もここに入れます。',
      en: 'Business-related money that is not sales: for example a bad debt you wrote off earlier and later recovered, prizes received because of the business, or grants that cannot be netted against an expense or an asset\'s cost. If you claimed the 1% quick method credit, report it here too.'
    },
    detail: {
      ja: '補助金や還付金は、対応する経費や資産の取得費から引くのが原則で、引けないものだけをここに入れます。\nクイックメソッドの 1% の控除は、対象売上（GST/HST 込み）の最初の {$gst.quickCreditBase} にかかる {%gst.quickCreditPct} です。',
      en: 'Rebates and grants normally reduce the related expense or the cost of the related asset. Only what cannot be applied that way goes here.\nThe quick method credit is {%gst.quickCreditPct} of the first {$gst.quickCreditBase} of eligible sales (including GST/HST).'
    },
    quote: {
      text: 'If you use the quick method to calculate your GST/HST remittances, report the 1% credit (maximum $300)',
      src: 't4002-ch2', anchor: 'tocch2ln8230'
    },
    refs: [FORM, ch2('tocch2ln8230'), { src: 'rc4058', anchor: 'crdt_1' }]
  });

  def('3O', {
    section: 'income', kind: 'calc', expr: ['add', '8290', '8230'], line: '3O',
    name: { ja: '小計（引当金＋その他の収入）', en: 'Subtotal (reserves plus other income)' },
    official: 'Subtotal: Line 8290 plus line 8230',
    desc: { ja: '上の 2 行の合計です。', en: 'The two lines above added together.' },
    refs: [FORM]
  });

  def('8299', {
    section: 'income', kind: 'calc', expr: ['add', '8000', '3O'], line: '8299', key: true,
    name: { ja: '総収入', en: 'Gross business or professional income' },
    official: 'Gross business or professional income: Line 8000 plus amount 3O',
    desc: {
      ja: '事業の総収入です。T1 申告書では、事業所得なら line 13499、専門職所得なら line 13699 に入れます（コミッション収入は line 13899）。',
      en: 'Your gross income from the business. On the T1 return it goes on line 13499 for business income or line 13699 for professional income (line 13899 for commission income).'
    },
    refs: [FORM, ch2('tocch2ln8299')]
  });

  /* ------------------------------------------------------------------ *
   * Part 3D – 売上原価（事業所得のみ）
   * ------------------------------------------------------------------ */
  def('3P', {
    section: 'cogs', kind: 'calc', expr: '8299', line: '3P', show: { type: 'business' },
    name: { ja: '総収入（line 8299 と同じ）', en: 'Gross business income (same as line 8299)' },
    official: 'Gross business income (line 8299 of Part 3C)',
    desc: { ja: 'line 8299 の金額をそのまま使います。', en: 'Carries line 8299.' },
    refs: [FORM]
  });

  def('8300', {
    section: 'cogs', kind: 'input', line: '8300', amount: '3Q', show: { type: 'business' },
    name: { ja: '期首の在庫', en: 'Opening inventory' },
    official: 'Opening inventory (include raw materials, goods in process, and finished goods)',
    desc: {
      ja: '年度の始めに持っていた在庫（原材料・作りかけ・完成品）の金額です。前年の期末在庫と同じ金額になります。開業 1 年目は 0 です。',
      en: 'Inventory on hand at the start of the year (raw materials, goods in process, finished goods). It equals last year\'s closing inventory. In your first year it is 0.'
    },
    refs: [FORM, ch2('tocch2ln8300')]
  });

  def('8320', {
    section: 'cogs', kind: 'input', line: '8320', amount: '3R', show: { type: 'business' },
    name: { ja: '年度中の仕入れ', en: 'Purchases during the year' },
    official: 'Purchases during the year (net of returns, allowances, and discounts)',
    desc: {
      ja: '売るために仕入れた商品や、製品を作るための材料の金額です。返品・値引きを引いた後の金額で、運賃などの仕入れにかかった費用を含みます。自分で使った分は除きます。',
      en: 'Goods bought for resale or materials used to make your products, after returns and discounts, including delivery and freight on those purchases. Leave out anything you took for personal use.'
    },
    refs: [FORM, ch2('tocch2ln8320')]
  });

  def('8340', {
    section: 'cogs', kind: 'input', line: '8340', amount: '3S', show: { type: 'business' },
    name: { ja: '製造に直接かかった人件費', en: 'Direct wage costs' },
    official: 'Direct wage costs',
    desc: {
      ja: '製品を作る作業を直接した従業員に払った給与です。自分自身への支払いや引き出しは入れません。',
      en: 'Wages paid to employees who work directly on making your goods. Do not include anything paid to yourself or your drawings.'
    },
    refs: [FORM, ch2('tocch2ln8340')]
  });

  def('8360', {
    section: 'cogs', kind: 'input', line: '8360', amount: '3T', show: { type: 'business' },
    name: { ja: '外注費（売る物に関するもの）', en: 'Subcontracts' },
    official: 'Subcontracts',
    desc: {
      ja: '売る商品・製品に関する作業を外部に頼んだ費用です。',
      en: 'What you paid outside help for work related to the goods you sell.'
    },
    refs: [FORM, ch2('tocch2ln8360')]
  });

  def('8450', {
    section: 'cogs', kind: 'input', line: '8450', amount: '3U', show: { type: 'business' },
    name: { ja: 'その他の原価', en: 'Other costs' },
    official: 'Other costs',
    desc: {
      ja: '上の行に当てはまらない、売る物に直接かかった費用です。',
      en: 'Costs directly tied to the goods you sell that do not fit the lines above.'
    },
    refs: [FORM]
  });

  def('3V', {
    section: 'cogs', kind: 'calc', expr: ['add', '8300', '8320', '8340', '8360', '8450'], line: '3V', show: { type: 'business' },
    name: { ja: '小計', en: 'Subtotal' },
    official: 'Subtotal: Add amounts 3Q to 3U.',
    desc: { ja: '期首の在庫からその他の原価までの合計です。', en: 'Opening inventory through other costs, added together.' },
    refs: [FORM]
  });

  def('8500', {
    section: 'cogs', kind: 'input', line: '8500', show: { type: 'business' },
    name: { ja: '期末の在庫', en: 'Closing inventory' },
    official: 'Closing inventory (include raw materials, goods in process, and finished goods)',
    desc: {
      ja: '年度の終わりに残っている在庫の金額です。評価の方法は毎年同じものを使い続けます。',
      en: 'Inventory left at the end of the year. Use the same valuation method every year.'
    },
    refs: [FORM, ch2('tocch2ln8300')]
  });

  def('8518', {
    section: 'cogs', kind: 'calc', expr: ['sub', '3V', '8500'], line: '8518', show: { type: 'business' },
    name: { ja: '売上原価', en: 'Cost of goods sold' },
    official: 'Cost of goods sold: Amount 3V minus line 8500',
    desc: { ja: '小計から期末の在庫を引いた金額です。', en: 'The subtotal minus closing inventory.' },
    refs: [FORM]
  });

  def('8519', {
    section: 'cogs', kind: 'calc', expr: ['sub', '3P', '8518'], line: '8519', show: { type: 'business' },
    name: { ja: '粗利益', en: 'Gross profit (or loss)' },
    official: 'Gross profit (or loss): Amount 3P minus line 8518',
    desc: { ja: '総収入から売上原価を引いた金額です。在庫を持たない事業なら、総収入と同じになります。', en: 'Gross income minus cost of goods sold. With no inventory it equals gross income.' },
    refs: [FORM, ch2('tocch2ln8519')]
  });

  /* ------------------------------------------------------------------ *
   * Part 4 – 経費
   * ------------------------------------------------------------------ */
  def('4A', {
    section: 'expenses', kind: 'calc', expr: ['ifType', 'business', '8519', '8299'], line: '4A',
    name: { ja: '経費を引く前の金額', en: 'Amount before expenses' },
    official: 'Gross business or professional income (line 8299 of Part 3C) or Gross profit (line 8519 of Part 3D)',
    desc: {
      ja: '事業所得なら粗利益（line 8519）、専門職所得なら総収入（line 8299）です。',
      en: 'Gross profit (line 8519) for business income, or gross income (line 8299) for professional income.'
    },
    refs: [FORM]
  });

  def('8521', {
    section: 'expenses', kind: 'input', line: '8521', amount: '4B',
    name: { ja: '広告宣伝費', en: 'Advertising' },
    official: 'Advertising',
    desc: {
      ja: '事業の宣伝にかかった費用です。ウェブ広告、新聞・テレビ・ラジオの広告、紹介料（finder\'s fee）などが入ります。',
      en: 'What you spent promoting the business: online ads, newspaper, TV and radio ads, finder\'s fees.'
    },
    detail: {
      ja: 'カナダ市場向けの広告を外国の放送局に出した費用は差し引けません。定期刊行物（雑誌など）への広告は、その号の独自記事の割合によって全額または半額になります。外国のウェブサイトへの広告にはこの制限はありません。',
      en: 'Advertising aimed mainly at the Canadian market on a foreign broadcaster is not deductible. Ads in periodicals are fully or half deductible depending on how much of the issue is original editorial content. Those limits do not apply to ads on foreign websites.'
    },
    refs: [FORM, ch3('tocch3ln8521')]
  });

  def('8523', {
    section: 'expenses', kind: 'input', line: '8523', amount: '4C',
    name: { ja: '飲食・接待費（差し引ける分）', en: 'Meals and entertainment (deductible part)' },
    official: 'Meals and entertainment',
    desc: {
      ja: '事業のための飲食・接待にかかった費用のうち、差し引ける分を入れます。原則として、実際に払った金額（妥当な範囲まで）の {%meals.deductiblePct} です。払った全額を入れないように注意してください。',
      en: 'The deductible part of business meals and entertainment. As a rule that is {%meals.deductiblePct} of what you actually paid (or of a reasonable amount, if lower). Do not enter the full amount you paid.'
    },
    detail: {
      ja: '例：取引先との昼食に年間で 400 ドル払ったなら、ここに入れるのは 400 × {%meals.deductiblePct} = 200 ドルです。\n出張中の食事にも同じ制限がかかります。\n制限がかからない場合もあります（飲食の提供そのものが商売である、飲食代を請求書に明記して取引先に請求した、など）。当てはまりそうなら T4002 の Line 8523 の説明を読んでください。',
      en: 'Example: you paid $400 over the year for lunches with clients. Enter 400 × {%meals.deductiblePct} = $200.\nThe same limit applies to meals while travelling.\nSome cases are not limited (for example, serving food is your business, or you billed the client for the meal and showed it on the invoice). If that might be you, read Line 8523 in Guide T4002.'
    },
    quote: {
      text: 'The maximum amount you can claim for food, beverages, and entertainment expenses is 50% of the lesser of the following amounts',
      src: 't4002-ch3', anchor: 'tocch3ln8523'
    },
    refs: [FORM, ch3('tocch3ln8523'), { src: 'ita-67-1' }]
  });

  def('8590', {
    section: 'expenses', kind: 'input', line: '8590', amount: '4D',
    name: { ja: '貸倒れ', en: 'Bad debts' },
    official: 'Bad debts',
    desc: {
      ja: 'すでに収入として申告した売掛金のうち、この年度に回収できないと判断した金額です。',
      en: 'Receivables you already reported as income and decided in this year you will not collect.'
    },
    refs: [FORM, ch3('tocch3ln8590')]
  });

  def('8690', {
    section: 'expenses', kind: 'input', line: '8690', amount: '4E',
    name: { ja: '保険料（事業用）', en: 'Insurance' },
    official: 'Insurance',
    desc: {
      ja: '事業で使う建物・機械・設備にかけた保険の保険料です。車の保険は line 9281、自宅オフィス分の保険は Part 7（line 9945）に入れるので、ここには入れません。生命保険料は原則として差し引けません。',
      en: 'Premiums for insurance on buildings, machinery and equipment used in the business. Vehicle insurance goes on line 9281 and the home-office share of home insurance goes in Part 7 (line 9945), not here. Life insurance premiums are generally not deductible.'
    },
    refs: [FORM, ch3('tocch3ln8690')]
  });

  def('8710', {
    section: 'expenses', kind: 'input', line: '8710', amount: '4F',
    name: { ja: '利息・銀行手数料', en: 'Interest and bank charges' },
    official: 'Interest and bank charges',
    desc: {
      ja: '事業のために借りたお金の利息です。自宅オフィス分の住宅ローン利息は Part 7（line 9945）に入れます。乗用車の購入のための借入れの利息には上限があります。',
      en: 'Interest on money borrowed for the business. The home-office share of mortgage interest goes in Part 7 (line 9945). Interest on a loan to buy a passenger vehicle is limited.'
    },
    refs: [FORM, ch3('tocch3ln8710')]
  });

  def('8760', {
    section: 'expenses', kind: 'input', line: '8760', amount: '4G',
    name: { ja: '事業税・免許・会費', en: 'Business taxes, licences, and memberships' },
    official: 'Business taxes, licences, and memberships',
    desc: {
      ja: '事業を続けるために毎年かかる免許料、一部の事業税、業界団体の年会費、業務に関する出版物の購読料などです。食事・娯楽・スポーツが主な目的のクラブの会費は差し引けません。',
      en: 'Annual licence fees, some business taxes, dues to trade or commercial associations and subscriptions to publications. Dues to clubs whose main purpose is dining, recreation or sport are not deductible.'
    },
    refs: [FORM, ch3('tocch3ln8760')]
  });

  def('8810', {
    section: 'expenses', kind: 'input', line: '8810', amount: '4H',
    name: { ja: '事務用品費（小物）', en: 'Office expenses' },
    official: 'Office expenses',
    desc: {
      ja: 'ペン、紙、クリップ、切手などの細かい事務用品です。机・椅子・書類棚・計算機のように長く使う物は資産なので、ここではなく減価償却（line 9936）で扱います。',
      en: 'Small office items such as pens, paper, paper clips and stamps. Things that last, such as desks, chairs, filing cabinets and calculators, are capital items and are handled through CCA (line 9936), not here.'
    },
    detail: {
      ja: 'CRA のガイドでは、line 8810 は「作業場所とは直接関係しない事務用品」、次の line 8811 は「商品やサービスを提供するために使った物」という分け方になっています。迷ったら、どちらに入れたかを毎年同じにしてください。',
      en: 'The CRA guide separates line 8810 (office items not tied to the workspace) from line 8811 (items used to provide your goods or services). If unsure, at least be consistent from year to year.'
    },
    refs: [FORM, ch3('tocch3ln8810')]
  });

  def('8811', {
    section: 'expenses', kind: 'input', line: '8811', amount: '4I',
    name: { ja: '業務用の消耗品', en: 'Office stationery and supplies' },
    official: 'Office stationery and supplies',
    desc: {
      ja: '商品やサービスを提供するために使った消耗品です。CRA のガイドは、獣医が使う薬や、配管業者が使う洗浄用品を例に挙げています。',
      en: 'Supplies used up in providing your goods or services. The CRA guide gives a veterinarian\'s medication and a plumber\'s cleaning supplies as examples.'
    },
    refs: [FORM, ch3('tocch3ln8811')]
  });

  def('8860', {
    section: 'expenses', kind: 'input', line: '8860', amount: '4J',
    name: { ja: '専門家への報酬（法律・会計など）', en: 'Professional fees' },
    official: 'Professional fees (includes legal and accounting fees)',
    desc: {
      ja: '外部の専門家に払った相談料・報酬です。帳簿づけの手伝い、所得税や GST/HST の申告書の作成にかかった会計・法律の費用も入ります。資産を買うための法律費用などは、ここではなく資産の取得費に足します。',
      en: 'Fees for outside professional advice and services, including accounting and legal help with your records and with preparing your income tax and GST/HST returns. Legal fees to buy a capital property are added to its cost instead.'
    },
    refs: [FORM, ch3('tocch3ln8860')]
  });

  def('8871', {
    section: 'expenses', kind: 'input', line: '8871', amount: '4K',
    name: { ja: '管理・事務の手数料', en: 'Management and administration fees' },
    official: 'Management and administration fees',
    desc: {
      ja: '事業を運営するためにかかった管理・事務の手数料です。',
      en: 'Management and administration fees paid to run the business.'
    },
    refs: [FORM, ch3('tocch3ln8871')]
  });

  def('8910', {
    section: 'expenses', kind: 'input', line: '8910', amount: '4L',
    name: { ja: '賃借料（事業用の場所）', en: 'Rent' },
    official: 'Rent',
    desc: {
      ja: '事業で使う土地や建物の賃料です。自宅を借りていて、その一部を仕事に使っている場合の家賃は、ここではなく Part 7（line 9945）に入れます。',
      en: 'Rent for land and buildings used in the business. If you rent your home and work from part of it, that share of rent goes in Part 7 (line 9945), not here.'
    },
    refs: [FORM, ch3('tocch3ln8910')]
  });

  def('8960', {
    section: 'expenses', kind: 'input', line: '8960', amount: '4M',
    name: { ja: '修繕・維持費', en: 'Repairs and maintenance' },
    official: 'Repairs and maintenance',
    desc: {
      ja: '事業で使う物の小さな修理・手入れにかかった人件費と材料費です。自分自身の作業の価値は入れられません。資産の価値を高めるような大きな改修は、減価償却（line 9936）で扱います。自宅オフィス分は Part 7 です。',
      en: 'Labour and materials for minor repairs and upkeep of things used in the business. You cannot deduct the value of your own labour. Repairs that are capital in nature go through CCA (line 9936). The home-office share goes in Part 7.'
    },
    refs: [FORM, ch3('tocch3ln8960')]
  });

  def('9060', {
    section: 'expenses', kind: 'input', line: '9060', amount: '4N',
    name: { ja: '給与・賃金・福利厚生', en: 'Salaries, wages, and benefits' },
    official: 'Salaries, wages, and benefits (including employer\'s contributions)',
    desc: {
      ja: '従業員に払った給与（額面）と、雇用主として負担した CPP・EI などです。自分自身への支払いや引き出しは入れません。',
      en: 'Gross pay to employees plus your employer share of CPP, EI and similar amounts. Do not include payments to yourself or your drawings.'
    },
    refs: [FORM, ch3('tocch3ln9060')]
  });

  def('9180', {
    section: 'expenses', kind: 'input', line: '9180', amount: '4O',
    name: { ja: '固定資産税（事業用の場所）', en: 'Property taxes' },
    official: 'Property taxes',
    desc: {
      ja: '事業で使う土地・建物の固定資産税です。自宅オフィス分は Part 7（line 9945）に入れます。',
      en: 'Property taxes on land and buildings used in the business. The home-office share goes in Part 7 (line 9945).'
    },
    refs: [FORM, ch3('tocch3ln9180')]
  });

  def('9200', {
    section: 'expenses', kind: 'input', line: '9200', amount: '4P',
    name: { ja: '旅費・交通費', en: 'Travel expenses' },
    official: 'Travel expenses',
    desc: {
      ja: '事業のための移動・出張にかかった費用です。公共交通機関の運賃、宿泊費、出張中の食事が入ります。食事には、飲食・接待費と同じ {%meals.deductiblePct} の制限が原則としてかかります。',
      en: 'Travel for the business: public transportation fares, hotels and meals on the road. Meals are generally limited to {%meals.deductiblePct}, the same as meals and entertainment.'
    },
    refs: [FORM, ch3('tocch3ln9200')]
  });

  def('9220', {
    section: 'expenses', kind: 'input', line: '9220', amount: '4Q',
    name: { ja: '電話・光熱費（事業用の場所）', en: 'Utilities' },
    official: 'Utilities',
    desc: {
      ja: '収入を得るためにかかった電話代と、ガス・電気・水道などの光熱費です。自宅オフィス分の光熱費は Part 7（line 9945）に入れます。',
      en: 'Telephone and utilities such as gas, electricity and water that you paid to earn income. The home-office share of utilities goes in Part 7 (line 9945).'
    },
    detail: {
      ja: '自宅の固定電話の基本料金は差し引けません（事業のための長距離通話料は可）。事業専用の電話なら基本料金も差し引けます。携帯電話は、事業に使った割合の分だけです。',
      en: 'The basic monthly rate of your home phone is not deductible (business long-distance calls are). A phone used only for the business is deductible, including its basic rate. For a cellphone, only the business share of airtime.'
    },
    refs: [FORM, ch3('tocch3ln9220')]
  });

  def('9224', {
    section: 'expenses', kind: 'input', line: '9224', amount: '4R',
    name: { ja: '燃料費（車以外）', en: 'Fuel costs (except for motor vehicles)' },
    official: 'Fuel costs (except for motor vehicles)',
    desc: {
      ja: '事業で使う機械などの燃料・オイルです。車の燃料は line 9281、自宅オフィス分は Part 7 に入れます。',
      en: 'Fuel and oil for equipment used in the business. Vehicle fuel goes on line 9281 and the home-office share goes in Part 7.'
    },
    refs: [FORM, ch3('tocch3ln9224')]
  });

  def('9275', {
    section: 'expenses', kind: 'input', line: '9275', amount: '4S',
    name: { ja: '配送・運賃', en: 'Delivery, freight, and express' },
    official: 'Delivery, freight, and express',
    desc: {
      ja: '事業に関する配送・運送にかかった費用です。',
      en: 'Delivery, freight and express costs for the business.'
    },
    refs: [FORM, ch3('tocch3ln9275')]
  });

  def('9281', {
    section: 'expenses', kind: 'input', line: '9281', amount: '4T',
    name: { ja: '車の費用（減価償却を除く）', en: 'Motor vehicle expenses (not including CCA)' },
    official: 'Motor vehicle expenses (not including CCA) (amount 16 of Chart A)',
    desc: {
      ja: '車を事業に使った分の費用です。T2125 の「Chart A – Motor vehicle expenses」で計算した金額（amount 16）を入れます。事業で走った距離と全体の走行距離の記録が必要です。',
      en: 'The business share of your vehicle costs. Enter the result of "Chart A – Motor vehicle expenses" on Form T2125 (amount 16). You need a record of business kilometres and total kilometres.'
    },
    detail: {
      ja: 'このツールは Chart A の計算をしません。申告ソフトの車の費用の画面か、T2125 の Chart A で計算した結果をここに写してください。',
      en: 'This tool does not do the Chart A calculation. Copy in the result from your tax software\'s vehicle screen or from Chart A on Form T2125.'
    },
    refs: [FORM, ch3('tocch3ln9281b')]
  });

  def('9936', {
    section: 'expenses', kind: 'input', line: '9936', amount: '4U',
    name: { ja: '減価償却（CCA）', en: 'Capital cost allowance (CCA)' },
    official: 'Capital cost allowance (CCA). Enter amount ii of Area A minus any personal part and any CCA for business-use-of-home expenses',
    desc: {
      ja: 'パソコン・家具・設備のように長く使う物の費用を、年ごとに分けて差し引く金額です。T2125 の Area A で計算した金額から、個人使用分と自宅オフィス分を除いて入れます。',
      en: 'The yearly write-off for things that last, such as computers, furniture and equipment. Enter the amount worked out in Area A of Form T2125, less any personal part and any CCA that belongs to business-use-of-home.'
    },
    detail: {
      ja: 'このツールは Area A の計算をしません。申告ソフトの資産の画面か、T2125 の Area A で計算した結果をここに写してください。計算の考え方は T4002 の Chapter 4 にあります。',
      en: 'This tool does not do the Area A calculation. Copy in the result from your tax software\'s asset screen or from Area A on Form T2125. Chapter 4 of Guide T4002 explains the method.'
    },
    refs: [FORM, ch3('tocch3ln9936')]
  });

  def('9270', {
    section: 'expenses', kind: 'input', memo: true, line: '9270', amount: '4V',
    name: { ja: 'その他の経費（内容を書く）', en: 'Other expenses (specify)' },
    official: 'Other expenses (specify)',
    desc: {
      ja: '収入を得るためにかかった費用のうち、上のどの行にも入れていないものの合計です。内容を書き添える必要があります。',
      en: 'The total of expenses you had to earn income that are not already on a line above. You have to list what they are.'
    },
    refs: [FORM, ch3('tocch3ln9790')]
  });

  def('9368', {
    section: 'expenses', kind: 'calc', line: '9368', key: true,
    expr: ['add', '8521', '8523', '8590', '8690', '8710', '8760', '8810', '8811', '8860', '8871', '8910', '8960', '9060', '9180', '9200', '9220', '9224', '9275', '9281', '9936', '9270'],
    name: { ja: '経費合計', en: 'Total expenses' },
    official: 'Total expenses: Total of amounts 4B to 4V',
    desc: { ja: '広告宣伝費からその他の経費までの合計です。自宅オフィスの経費は含みません（別の行で引きます）。', en: 'Advertising through other expenses, added together. Home-office expenses are not included here; they are deducted on a separate line.' },
    refs: [FORM]
  });

  def('9369', {
    section: 'expenses', kind: 'calc', expr: ['sub', '4A', '9368'], line: '9369',
    name: { ja: '調整前の純利益', en: 'Net income (loss) before adjustments' },
    official: 'Net income (loss) before adjustments: Amount 4A minus line 9368',
    desc: { ja: '経費を引く前の金額から経費合計を引いた金額です。', en: 'The amount before expenses minus total expenses.' },
    refs: [FORM, ch3('tocch3ln9790')]
  });

  /* ------------------------------------------------------------------ *
   * Part 5 – 純利益
   * ------------------------------------------------------------------ */
  def('5D', {
    section: 'net', kind: 'calc', expr: '9369', line: '5D',
    name: { ja: '調整後の純利益（自宅オフィスを引く前）', en: 'Net income (loss) after adjustments' },
    official: 'Net income (loss) after adjustments: Amount 5C minus line 9943',
    desc: {
      ja: '一人で営む個人事業（パートナーシップではない）の場合、line 9369 と同じ金額になります。このツールはパートナーシップ用の行（5B、line 9974、line 9943、Part 6、Part 8）を扱いません。',
      en: 'For a sole proprietor who is not in a partnership this equals line 9369. This tool does not cover the partnership lines (5B, line 9974, line 9943, Part 6, Part 8).'
    },
    refs: [FORM, ch3('tocch3e')]
  });

  def('9945', {
    section: 'net', kind: 'calc', expr: '7P', line: '9945',
    name: { ja: '自宅オフィスの経費（差し引ける額）', en: 'Business-use-of-home expenses' },
    official: 'Business-use-of-home expenses (amount 7P)',
    desc: {
      ja: '下の「自宅オフィス（Part 7）」で計算した 7P の金額です。ここで引いた費用を、ほかの行に重ねて入れることはできません。',
      en: 'The 7P amount worked out in the home-office section (Part 7) below. An expense claimed here cannot also be claimed on another line.'
    },
    refs: [FORM, ch3('tocch3ln9945'), { src: 'buh' }, { src: 'ita-18' }]
  });

  def('9946', {
    section: 'net', kind: 'calc', expr: ['sub', '5D', '9945'], line: '9946', key: true,
    name: { ja: '純利益（損失）', en: 'Your net income (loss)' },
    official: 'Your net income (loss): Amount 5D minus line 9945',
    desc: {
      ja: '事業の純利益（マイナスなら損失）です。T1 申告書では、事業所得なら line 13500、専門職所得なら line 13700 に入れます（コミッション収入は line 13900）。',
      en: 'Your net income from the business (a loss if negative). On the T1 return it goes on line 13500 for business income or line 13700 for professional income (line 13900 for commission income).'
    },
    refs: [FORM, ch3('tocch3ln9946')]
  });

  /* ------------------------------------------------------------------ *
   * Part 7 – 自宅オフィス
   * ------------------------------------------------------------------ */
  var HOME_REFS = [FORM, { src: 'buh' }, ch3('tocch3ln9945')];
  function home(id, nameJa, nameEn, official, descJa, descEn, extra) {
    var o = {
      section: 'home', kind: 'input', line: id,
      name: { ja: nameJa, en: nameEn }, official: official,
      desc: { ja: descJa, en: descEn }, refs: HOME_REFS
    };
    if (extra) { for (var k in extra) { if (Object.prototype.hasOwnProperty.call(extra, k)) o[k] = extra[k]; } }
    def(id, o);
  }
  home('7A', '暖房費', 'Heat', 'Heat',
    '自宅全体の 1 年分の暖房費（ガスなど）です。仕事に使った分だけでなく、家全体の金額を入れます。',
    'Heating for the whole home for the year (gas and so on). Enter the whole-home amount, not just the business share.');
  home('7B', '電気代', 'Electricity', 'Electricity',
    '自宅全体の 1 年分の電気代です。',
    'Electricity for the whole home for the year.');
  home('7C', '住宅の保険料', 'Insurance', 'Insurance',
    '自宅全体の 1 年分の住宅保険料です。',
    'Home insurance for the whole home for the year.');
  home('7D', '維持・手入れの費用', 'Maintenance', 'Maintenance',
    '自宅全体の維持・手入れにかかった費用（掃除用品など）です。',
    'Upkeep for the whole home, such as cleaning materials.');
  home('7E', '住宅ローンの利息', 'Mortgage interest', 'Mortgage interest',
    '持ち家の場合の、1 年分の住宅ローンの利息です。元本の返済分は入れません。',
    'For owners: the year\'s mortgage interest. Do not include repayments of principal.');
  home('7F', '固定資産税', 'Property taxes', 'Property taxes',
    '持ち家の場合の、自宅全体の 1 年分の固定資産税です。',
    'For owners: property taxes on the whole home for the year.');
  home('7G', 'その他（内容を書く）', 'Other expenses (specify)', 'Other expenses (specify)',
    '上の行に入らない自宅の費用です。Part 7 には家賃専用の行がないので、賃貸の人の家賃（自宅全体の 1 年分）は、このツールではここに入れる想定です。',
    'Home costs that do not fit the lines above. Part 7 has no line just for rent, so in this tool renters put the year\'s rent for the whole home here.',
    { memo: true });

  def('7H', {
    section: 'home', kind: 'calc', expr: ['add', '7A', '7B', '7C', '7D', '7E', '7F', '7G'], line: '7H',
    name: { ja: '自宅の費用の合計', en: 'Subtotal of home expenses' },
    official: 'Subtotal: Add amounts 7A to 7G.',
    desc: { ja: '暖房費からその他までの合計（家全体の金額）です。', en: 'Heat through other expenses added together (whole-home amounts).' },
    refs: [FORM]
  });

  def('7I', {
    section: 'home', kind: 'input', line: '7I', helper: 'homePct',
    name: { ja: '個人で使った分', en: 'Personal-use part' },
    official: 'Personal-use part of the business-use-of-home expenses',
    desc: {
      ja: '上の合計のうち、仕事ではなく生活に使った分の金額です。仕事に使った割合は、作業スペースの面積 ÷ 家全体の面積のような、筋の通った基準で決めます。同じ部屋を生活にも使っているなら、仕事に使った時間の割合も掛けます。',
      en: 'The part of the subtotal that is personal living, not business. Work out the business share on a reasonable basis, such as workspace area divided by total area. If the room is also used for living, also multiply by the share of time it is used for the business.'
    },
    detail: {
      ja: '例：家全体が 80 平方メートル、仕事専用の部屋が 10 平方メートルなら、仕事の割合は 10 ÷ 80 = 12.5%。1 年分の費用が暖房 1,200、電気 900、保険 600、家賃 24,000 で合計 26,700 ドルの場合、個人で使った分は 26,700 × 87.5% = 23,362.50、仕事の分は 3,337.50 ドルです。\nこの例で、自宅オフィスを引く前の純利益（5D）が 2,000 ドルしかなければ、今年引けるのは 2,000 ドルまでで、残りの 1,337.50 ドルは翌年に繰り越します。\nそもそも自宅オフィスの経費を引けるのは、(1) そこが主な仕事場である、または (2) 仕事専用で、顧客と会うために継続的に使っている、のどちらかに当てはまる場合だけです。',
      en: 'Example: the home is 80 square metres and a room used only for work is 10 square metres, so the business share is 10 ÷ 80 = 12.5%. The year\'s costs are heat 1,200, electricity 900, insurance 600 and rent 24,000, $26,700 in total. The personal-use part is 26,700 × 87.5% = 23,362.50 and the business part is $3,337.50.\nIf net income before the home-office claim (5D) is only $2,000 in this example, you can claim just $2,000 this year and carry the other $1,337.50 forward.\nYou can claim home-office expenses at all only if (1) the workspace is your principal place of business, or (2) you use it only for the business and regularly meet clients there.'
    },
    quote: {
      text: 'To calculate the part you can deduct, use a reasonable basis, such as the area of the workspace divided by the total area of your home.',
      src: 'buh'
    },
    refs: [FORM, { src: 'buh' }, ch3('tocch3ln9945'), { src: 'ita-18' }]
  });

  def('7J', {
    section: 'home', kind: 'calc', expr: ['sub', '7H', '7I'], line: '7J',
    name: { ja: '仕事に使った分', en: 'Business part of home expenses' },
    official: 'Subtotal: Amount 7H minus amount 7I',
    desc: { ja: '自宅の費用の合計から、個人で使った分を引いた金額です。', en: 'Home expenses minus the personal-use part.' },
    refs: [FORM]
  });

  def('7K', {
    section: 'home', kind: 'input', line: '7K',
    name: { ja: '自宅の減価償却（仕事の分だけ）', en: 'CCA on the home (business part only)' },
    official: 'Capital cost allowance (business part only), which means amount ii of Area A minus any portion of capital cost allowance that is for personal use or entered on line 9936 of Part 4',
    desc: {
      ja: '持ち家の建物の減価償却のうち、仕事の分です。使わない人は 0 のままにします。自宅に減価償却を使うと、将来その家を売るときに、譲渡益と償却の取り戻しのルールがかかります。',
      en: 'The business part of CCA on a home you own. Leave it at 0 if you do not claim it. Claiming CCA on your home brings the capital gain and recapture rules into play when you later sell it.'
    },
    quote: {
      text: 'The capital gain and recapture rules will apply if you deduct CCA on the business-use part of your home and you later sell your home.',
      src: 'buh'
    },
    refs: [FORM, { src: 'buh' }]
  });

  def('7L', {
    section: 'home', kind: 'input', line: '7L',
    name: { ja: '前年から繰り越した額', en: 'Amount carried forward from previous year' },
    official: 'Amount carried forward from previous year',
    desc: {
      ja: '前年に引ききれずに繰り越した自宅オフィスの経費です（前年の 7O）。なければ 0 のままです。',
      en: 'Home-office expenses you could not use last year (last year\'s 7O). Leave it at 0 if none.'
    },
    refs: [FORM, { src: 'buh' }]
  });

  def('7M', {
    section: 'home', kind: 'calc', expr: ['add', '7J', '7K', '7L'], line: '7M',
    name: { ja: '今年引ける候補の合計', en: 'Total available this year' },
    official: 'Subtotal: Add amounts 7J to 7L.',
    desc: { ja: '仕事に使った分、減価償却、繰り越しの合計です。', en: 'Business part, CCA and the carry-forward added together.' },
    refs: [FORM]
  });

  def('7N', {
    section: 'home', kind: 'calc', expr: ['pos', '5D'], line: '7N',
    name: { ja: '自宅オフィスを引く前の純利益（0 未満なら 0）', en: 'Net income after adjustments (0 if negative)' },
    official: 'Net income (loss) after adjustments (amount 5D) (if negative, enter "0")',
    desc: {
      ja: '自宅オフィスの経費は、この金額までしか引けません。自宅オフィスの経費で赤字を作ったり、赤字を増やしたりはできないためです。',
      en: 'Home-office expenses cannot exceed this amount, because they cannot create or increase a loss.'
    },
    quote: {
      text: 'you cannot use these expenses to increase or create a business loss',
      src: 'buh'
    },
    refs: [FORM, { src: 'buh' }, { src: 'ita-18' }]
  });

  def('7O', {
    section: 'home', kind: 'calc', expr: ['pos', ['sub', '7M', '7N']], line: '7O',
    name: { ja: '翌年に繰り越す額', en: 'Available to carry forward' },
    official: 'Business-use-of-home expenses available to carry forward: Amount 7M minus amount 7N (if negative, enter "0")',
    desc: {
      ja: '今年引ききれなかった分です。翌年の 7L に入れる金額なので、控えておいてください（このツールの書き出しファイルにも残ります）。',
      en: 'What you could not use this year. It becomes next year\'s 7L, so keep a note of it (it is also kept in this tool\'s export file).'
    },
    refs: [FORM, { src: 'buh' }]
  });

  def('7P', {
    section: 'home', kind: 'calc', expr: ['min', '7M', '7N'], line: '7P',
    name: { ja: '今年引ける額', en: 'Allowable claim' },
    official: 'Allowable claim: Amount 7M or 7N above, whichever is less (enter your share of this amount on line 9945 of Part 5)',
    desc: { ja: '7M と 7N の小さいほうです。この金額が line 9945 に入ります。', en: 'The lesser of 7M and 7N. This amount goes on line 9945.' },
    refs: [FORM, { src: 'buh' }]
  });

  /* ------------------------------------------------------------------ *
   * Schedule 8 Part 4 – 自営業の CPP（給与所得がなく、12 か月すべて対象の人）
   * ------------------------------------------------------------------ */
  var CPP_REFS = [S8, { src: 'cpp-rates' }, { src: 'cpp2-rates' }];

  def('s8-other', {
    section: 'cpp', kind: 'input', line: '—', lineLabel: { ja: 'このツール用', en: 'Tool input' }, allowNegative: true,
    name: { ja: 'ほかの自営業の純所得（あれば）', en: 'Other net self-employment income (if any)' },
    official: null,
    desc: {
      ja: 'この T2125 のほかに、別の事業の純利益や、T1 の line 12200 に入れる金額がある人だけが入れます。なければ 0 のままです。',
      en: 'Only if you have net income from another business, or an amount on line 12200 of the T1, besides this T2125. Otherwise leave it at 0.'
    },
    refs: [S8, { src: 't1-on-pdf' }]
  });

  def('s8-1', {
    section: 'cpp', kind: 'calc', expr: ['add', '9946', 's8-other'], line: '1', linePrefix: 'S8',
    name: { ja: 'CPP の対象になる自営業の純所得', en: 'Pensionable net self-employment earnings' },
    official: 'Pensionable net self-employment earnings: amount from line 12200 of your return plus line 27 of your return',
    desc: {
      ja: 'T1 の line 12200 と line 27（自営業の純所得の合計）を足した金額です。このツールでは、純利益（line 9946）に上の行を足して出しています。',
      en: 'Line 12200 of the T1 plus line 27 (total net self-employment income). This tool takes net income (line 9946) and adds the line above.'
    },
    refs: [S8, { src: 't1-on-pdf' }]
  });

  def('s8-3', {
    section: 'cpp', kind: 'calc', expr: ['pos', 's8-1'], line: '3', linePrefix: 'S8',
    name: { ja: 'CPP の対象になる所得（0 未満なら 0）', en: 'CPP pensionable earnings (0 if negative)' },
    official: 'CPP pensionable earnings: Line 1 plus line 2 (if negative, enter "0")',
    desc: {
      ja: 'Schedule 8 の line 2（Form CPT20 で追加の拠出を選ぶ人だけの行）は、このツールでは 0 として扱います。',
      en: 'Line 2 of Schedule 8 (only for people electing extra contributions with Form CPT20) is treated as 0 in this tool.'
    },
    refs: [S8]
  });

  def('s8-4', {
    section: 'cpp', kind: 'calc', expr: ['min', ['k', 'cpp.yampe'], 's8-3'], line: '4', linePrefix: 'S8',
    name: { ja: '第 2 の上限までの所得', en: 'Earnings up to the second ceiling' },
    official: 'Enter whichever is less: amount from line D of Part 2 or line 3.',
    desc: { ja: '対象の所得と、第 2 の上限（{$cpp.yampe}）の小さいほうです。', en: 'The lesser of your earnings and the second ceiling ({$cpp.yampe}).' },
    refs: CPP_REFS
  });

  def('s8-5', {
    section: 'cpp', kind: 'calc', expr: ['k', 'cpp.ympe'], line: '5', linePrefix: 'S8',
    name: { ja: '第 1 の上限（年間の最大対象所得）', en: 'First ceiling (maximum pensionable earnings)' },
    official: 'Amount from line B of Part 2',
    desc: { ja: '12 か月すべてが対象の人は {$cpp.ympe} です。', en: 'For a full 12 months this is {$cpp.ympe}.' },
    refs: CPP_REFS
  });

  def('s8-6', {
    section: 'cpp', kind: 'calc', expr: ['pos', ['sub', 's8-4', 's8-5']], line: '6', linePrefix: 'S8',
    name: { ja: '第 2 上乗せ分（CPP2）の対象になる所得', en: 'Earnings subject to second additional contributions' },
    official: 'Earnings subject to second additional contributions: Line 4 minus line 5 (if negative, enter "0")',
    desc: { ja: '第 1 の上限を超え、第 2 の上限までの部分です。', en: 'The part above the first ceiling, up to the second ceiling.' },
    refs: CPP_REFS
  });

  def('s8-7', {
    section: 'cpp', kind: 'calc', expr: ['pos', ['sub', 's8-4', 's8-6']], line: '7', linePrefix: 'S8',
    name: { ja: '第 1 の上限までの所得', en: 'Earnings up to the first ceiling' },
    official: 'Line 4 minus line 6 (if negative, enter "0")',
    desc: { ja: 'line 4 から line 6 を引いた金額です。', en: 'Line 4 minus line 6.' },
    refs: [S8]
  });

  def('s8-8', {
    section: 'cpp', kind: 'calc', expr: ['k', 'cpp.basicExemption'], line: '8', linePrefix: 'S8',
    name: { ja: '基礎控除額', en: 'Basic exemption' },
    official: 'Amount from line E of Part 2',
    desc: { ja: '12 か月すべてが対象の人は {$cpp.basicExemption} です。', en: 'For a full 12 months this is {$cpp.basicExemption}.' },
    refs: CPP_REFS
  });

  def('s8-9', {
    section: 'cpp', kind: 'calc', expr: ['min', ['pos', ['sub', 's8-7', 's8-8']], ['k', 'cpp.maxContributoryEarnings']], line: '9', linePrefix: 'S8',
    name: { ja: '基本分と第 1 上乗せ分の対象になる所得', en: 'Earnings subject to base and first additional contributions' },
    official: 'Earnings subject to base and first additional contributions: Line 7 minus line 8 (if negative, enter "0")',
    desc: { ja: 'line 7 から基礎控除額を引いた金額です（上限 {$cpp.maxContributoryEarnings}）。', en: 'Line 7 minus the basic exemption (maximum {$cpp.maxContributoryEarnings}).' },
    refs: CPP_REFS
  });

  def('s8-10', {
    section: 'cpp', kind: 'calc', expr: ['rate', 's8-9', 'cpp.selfBaseRatePct'], line: '10', linePrefix: 'S8',
    name: { ja: '基本分の拠出額', en: 'Required base contributions' },
    official: 'Required base contributions on CPP pensionable earnings',
    desc: { ja: 'line 9 × {%cpp.selfBaseRatePct} です。', en: 'Line 9 × {%cpp.selfBaseRatePct}.' },
    refs: CPP_REFS
  });

  def('s8-11', {
    section: 'cpp', kind: 'calc', expr: ['rate', 's8-9', 'cpp.selfFirstAdditionalRatePct'], line: '11', linePrefix: 'S8',
    name: { ja: '第 1 上乗せ分の拠出額', en: 'Required first additional contributions' },
    official: 'Required first additional contributions on CPP pensionable earnings',
    desc: { ja: 'line 9 × {%cpp.selfFirstAdditionalRatePct} です。', en: 'Line 9 × {%cpp.selfFirstAdditionalRatePct}.' },
    refs: CPP_REFS
  });

  def('s8-12', {
    section: 'cpp', kind: 'calc', expr: ['rate', 's8-6', 'cpp.selfSecondAdditionalRatePct'], line: '12', linePrefix: 'S8',
    name: { ja: '第 2 上乗せ分（CPP2）の拠出額', en: 'Required second additional contributions' },
    official: 'Required second additional contributions on CPP pensionable earnings',
    desc: { ja: 'line 6 × {%cpp.selfSecondAdditionalRatePct} です。', en: 'Line 6 × {%cpp.selfSecondAdditionalRatePct}.' },
    refs: CPP_REFS
  });

  def('s8-13', {
    section: 'cpp', kind: 'calc', expr: ['add', 's8-11', 's8-12'], line: '13', linePrefix: 'S8',
    name: { ja: '上乗せ分の合計', en: 'Total additional contributions' },
    official: 'Line 11 plus line 12',
    desc: { ja: '第 1 上乗せ分と第 2 上乗せ分の合計です。', en: 'First and second additional contributions added together.' },
    refs: [S8]
  });

  def('s8-14', {
    section: 'cpp', kind: 'calc', expr: ['add', 's8-10', 's8-13'], line: '14', linePrefix: 'S8', t1: '42100',
    name: { ja: '自営業の CPP の納付額', en: 'CPP contributions payable on self-employment income' },
    official: 'CPP contributions payable on self-employment income and other earnings: Line 10 plus line 13',
    desc: {
      ja: '自営業者は、従業員の分と雇用主の分の両方を自分で払います。その合計がこの金額で、T1 の line 42100 に入り、所得税と一緒に納めます。',
      en: 'A self-employed person pays both the employee share and the employer share. This is the total; it goes on line 42100 of the T1 and is paid with your income tax.'
    },
    detail: {
      ja: '例（2025 年の数値）：自営業の純所得が 50,000 ドルの場合、対象の所得は 50,000 − 3,500 = 46,500。基本分は 46,500 × 9.9% = 4,603.50、第 1 上乗せ分は 46,500 × 2% = 930.00。第 1 の上限（71,300 ドル）を超えていないので第 2 上乗せ分は 0。納付額は 5,533.50 ドル（line 42100）です。\nこのうち、基本分の半分 2,301.75 ドルが税額控除（line 31000）に、残りの 2,301.75 + 930.00 = 3,231.75 ドルが所得控除（line 22200）になります。',
      en: 'Example (2025 figures): net self-employment income is $50,000, so contributory earnings are 50,000 − 3,500 = 46,500. Base contributions are 46,500 × 9.9% = 4,603.50 and first additional contributions are 46,500 × 2% = 930.00. Earnings are under the first ceiling ($71,300), so second additional contributions are 0. The amount payable is $5,533.50 (line 42100).\nOf that, half the base amount, $2,301.75, is a tax credit (line 31000) and the rest, 2,301.75 + 930.00 = $3,231.75, is a deduction (line 22200).'
    },
    refs: [S8, { src: 'line-42100' }, { src: 'cpp-act-10' }]
  });

  def('s8-15', {
    section: 'cpp', kind: 'calc', expr: ['rate', 's8-10', 'cpp.baseCreditSharePct'], line: '15', linePrefix: 'S8', t1: '31000',
    name: { ja: '税額控除になる分（基本分の半分）', en: 'Base contributions claimed as a tax credit' },
    official: 'Base CPP contributions on self-employment income and other earnings: amount from line 10 × 50%',
    desc: {
      ja: '基本分の {%cpp.baseCreditSharePct} です。T1 の line 31000 に入れます。',
      en: '{%cpp.baseCreditSharePct} of the base contributions. It goes on line 31000 of the T1.'
    },
    refs: [S8, { src: 'line-31000' }]
  });

  def('s8-16', {
    section: 'cpp', kind: 'calc', expr: 's8-13', line: '16', linePrefix: 'S8',
    name: { ja: '上乗せ分の合計（line 13 と同じ）', en: 'Additional contributions (same as line 13)' },
    official: 'Amount from line 13',
    desc: { ja: 'line 13 の金額をそのまま使います。', en: 'Carries line 13.' },
    refs: [S8]
  });

  def('s8-17', {
    section: 'cpp', kind: 'calc', expr: ['add', 's8-15', 's8-16'], line: '17', linePrefix: 'S8', t1: '22200',
    name: { ja: '所得控除になる分', en: 'Deduction for CPP contributions' },
    official: 'Deduction for CPP contributions on self-employment income and other earnings: Line 15 plus line 16',
    desc: {
      ja: '基本分の残り半分と、上乗せ分の合計です。T1 の line 22200 に入れます。',
      en: 'The other half of the base contributions plus the additional contributions. It goes on line 22200 of the T1.'
    },
    refs: [S8, { src: 'line-22200' }]
  });

  /* ------------------------------------------------------------------ *
   * T1 申告書に入れる金額（上の結果をまとめて並べたもの）
   * ------------------------------------------------------------------ */
  def('t1-gross', {
    section: 't1', kind: 'calc', expr: '8299',
    line: { business: '13499', professional: '13699' }, linePrefix: 'T1',
    name: { ja: '総収入（Gross）', en: 'Gross income' },
    official: { business: 'Business income – Gross', professional: 'Professional income – Gross' },
    desc: { ja: 'line 8299 の金額です。コミッション収入の場合は line 13899 です。', en: 'The line 8299 amount. For commission income use line 13899.' },
    refs: [FORM, { src: 't1-on-pdf' }]
  });

  def('t1-net', {
    section: 't1', kind: 'calc', expr: '9946',
    line: { business: '13500', professional: '13700' }, linePrefix: 'T1',
    name: { ja: '純利益（Net）', en: 'Net income' },
    official: { business: 'Business income – Net', professional: 'Professional income – Net' },
    desc: { ja: 'line 9946 の金額です。コミッション収入の場合は line 13900 です。', en: 'The line 9946 amount. For commission income use line 13900.' },
    refs: [FORM, { src: 't1-on-pdf' }]
  });

  def('t1-22200', {
    section: 't1', kind: 'calc', expr: 's8-17', line: '22200', linePrefix: 'T1',
    name: { ja: '自営業の CPP の所得控除', en: 'Deduction for CPP contributions on self-employment income' },
    official: 'Deduction for CPP or QPP contributions on self-employment income and other earnings',
    desc: { ja: 'Schedule 8 Part 4 の line 17 の金額です。', en: 'Line 17 of Schedule 8, Part 4.' },
    refs: [S8, { src: 'line-22200' }]
  });

  def('t1-31000', {
    section: 't1', kind: 'calc', expr: 's8-15', line: '31000', linePrefix: 'T1',
    name: { ja: '自営業の CPP 基本分の税額控除', en: 'Base CPP contributions on self-employment income' },
    official: 'Base CPP or QPP contributions on self-employment income and other earnings',
    desc: { ja: 'Schedule 8 Part 4 の line 15 の金額です。', en: 'Line 15 of Schedule 8, Part 4.' },
    refs: [S8, { src: 'line-31000' }]
  });

  def('t1-42100', {
    section: 't1', kind: 'calc', expr: 's8-14', line: '42100', linePrefix: 'T1',
    name: { ja: '自営業の CPP の納付額', en: 'CPP contributions payable on self-employment income' },
    official: 'CPP contributions payable on self-employment income and other earnings',
    desc: { ja: 'Schedule 8 Part 4 の line 14 の金額です。', en: 'Line 14 of Schedule 8, Part 4.' },
    refs: [S8, { src: 'line-42100' }]
  });

  /* ------------------------------------------------------------------ *
   * 画面のまとまり
   * ------------------------------------------------------------------ */
  var sections = {
    income: {
      title: { ja: '収入（Part 3A・3B・3C）', en: 'Income (Parts 3A, 3B and 3C)' },
      intro: {
        ja: '事業所得の人は Part 3A、専門職所得の人は Part 3B を使います。行の記号は上の「所得の種類」に合わせて切り替わります。',
        en: 'Business income uses Part 3A and professional income uses Part 3B. The line letters follow the income type chosen above.'
      }
    },
    cogs: {
      show: { type: 'business' },
      title: { ja: '売上原価（Part 3D）', en: 'Cost of goods sold (Part 3D)' },
      intro: {
        ja: '商品を仕入れて売る、または物を作って売る事業の人が使います。サービスだけを提供していて在庫がないなら、すべて 0 のままで構いません。',
        en: 'For businesses that buy goods for resale or make goods for sale. If you only provide services and hold no inventory, leave everything at 0.'
      }
    },
    expenses: {
      title: { ja: '経費（Part 4）', en: 'Expenses (Part 4)' },
      intro: {
        ja: '事業に使った分だけを入れます。個人の生活に使った分は入れません。',
        en: 'Enter only the business part of each expense, not the part that is personal.'
      }
    },
    net: {
      title: { ja: '純利益（Part 5）', en: 'Net income (Part 5)' },
      intro: {
        ja: 'ここは自動で計算されます。自宅オフィスの経費は、下の Part 7 で入れた内容から出しています。',
        en: 'This part is calculated for you. The home-office amount comes from Part 7 below.'
      }
    },
    home: {
      title: { ja: '自宅オフィス（Part 7）', en: 'Business-use-of-home expenses (Part 7)' },
      intro: {
        ja: '自宅の一部を仕事に使っている人が使います。使っていない人は、すべて 0 のままにしてください。',
        en: 'For people who work from part of their home. If that is not you, leave everything at 0.'
      }
    },
    cpp: {
      title: { ja: '自営業の CPP（Schedule 8 Part 4）', en: 'CPP on self-employment income (Schedule 8, Part 4)' },
      intro: {
        ja: '給与所得（T4）がなく、12 か月すべてが CPP の対象である人のための計算です。次のどれかに当てはまる人は、この計算は使えないので Schedule 8 そのものを使ってください：T4 の給与がある／この年に 18 歳または 70 歳になった／CPP の障害年金を受け取っていた／CPP の老齢年金を受け取りながら拠出をやめる選択をした／年の途中で亡くなった人の申告。',
        en: 'For people with no employment income (no T4) and all 12 months subject to CPP. If any of these apply, this calculation does not fit and you should use Schedule 8 itself: you have T4 employment income; you turned 18 or 70 in the year; you received a CPP disability pension; you receive a CPP retirement pension and elected to stop contributing; the return is for someone who died in the year.'
      }
    },
    t1: {
      title: { ja: 'T1 申告書に入れる金額', en: 'Amounts for the T1 return' },
      intro: {
        ja: '上で計算した結果のうち、T1 申告書に入る金額を並べています。申告ソフトが自動で計算した金額と同じになっているかを確かめるのに使えます。',
        en: 'The results above that end up on the T1 return, listed together. Use them to check that your tax software arrived at the same amounts.'
      }
    }
  };

  TG.forms = {
    edition: { t2125: 'T2125 E (25)', schedule8: '5000-S8 E (25)' },
    items: items,
    order: order,
    sections: sections,
    /* 上部のカードに出す 3 項目（総収入・経費合計・純利益） */
    summary: ['8299', '9368', '9946']
  };
})(typeof window !== 'undefined' ? window : this);
