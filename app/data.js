/* Fern Household Budget — data.
   One job: hold the sample household data and persist edits in localStorage.
   All figures are invented sample data for a fictional family. */

(function () {
  'use strict';

  var STORAGE_KEY = 'fern-household-budget-v1';

  var CATEGORY_COLORS = {
    'Groceries': '#2e7d4f',
    'Housing': '#14524f',
    'Utilities': '#5b8a8a',
    'Transport': '#e8a33d',
    'Dining out': '#c96f4a',
    'Entertainment': '#7a5ea3',
    'Health': '#4a90b8',
    'Kids & school': '#b8577a',
    'Clothing': '#8a6d4b',
    'Subscriptions': '#6b7a8f',
    'Home & garden': '#6f9e4f',
    'Other': '#9a9a8a',
    'Salary': '#14524f',
    'Freelance': '#2e7d4f',
    'Refund': '#4a90b8',
    'Other income': '#6b7a8f'
  };

  var EXPENSE_CATEGORIES = [
    'Groceries', 'Housing', 'Utilities', 'Transport', 'Dining out',
    'Entertainment', 'Health', 'Kids & school', 'Clothing',
    'Subscriptions', 'Home & garden', 'Other'
  ];

  var INCOME_CATEGORIES = ['Salary', 'Freelance', 'Refund', 'Other income'];

  var MONTHS = [
    { key: '2026-09', label: 'September 2026' },
    { key: '2026-10', label: 'October 2026' },
    { key: '2026-11', label: 'November 2026' }
  ];

  function sampleTransactions() {
    var rows = [
      /* September 2026 */
      ['2026-09-01', 'Northgate Market — weekly shop', 'Groceries', 'expense', 148.20, 'Maya'],
      ['2026-09-01', 'Paycheck — Maya (Riverbend Clinic)', 'Salary', 'income', 2400.00, 'Maya'],
      ['2026-09-02', 'Mortgage — Pine Street house', 'Housing', 'expense', 1450.00, 'Household'],
      ['2026-09-03', 'City power & light', 'Utilities', 'expense', 96.40, 'Household'],
      ['2026-09-04', 'Bus passes — Maya & Tom', 'Transport', 'expense', 88.00, 'Tom'],
      ['2026-09-05', 'Northgate Market — weekly shop', 'Groceries', 'expense', 132.75, 'Maya'],
      ['2026-09-06', 'Saturday pizza night', 'Dining out', 'expense', 42.50, 'Family'],
      ['2026-09-08', 'Water bill', 'Utilities', 'expense', 54.10, 'Household'],
      ['2026-09-09', 'Kids swimming lessons', 'Kids & school', 'expense', 96.00, 'Leo & June'],
      ['2026-09-11', 'Fuel — family car', 'Transport', 'expense', 58.30, 'Tom'],
      ['2026-09-12', 'Northgate Market — weekly shop', 'Groceries', 'expense', 161.90, 'Maya'],
      ['2026-09-13', 'Cinema — family film afternoon', 'Entertainment', 'expense', 38.00, 'Family'],
      ['2026-09-14', 'Pharmacy — June inhaler refill', 'Health', 'expense', 24.60, 'June'],
      ['2026-09-15', 'Paycheck — Tom (Harbor Logistics)', 'Salary', 'income', 2400.00, 'Tom'],
      ['2026-09-16', 'School lunch money — Leo', 'Kids & school', 'expense', 40.00, 'Leo'],
      ['2026-09-18', 'Streaming bundle', 'Subscriptions', 'expense', 24.99, 'Household'],
      ['2026-09-19', 'Northgate Market — weekly shop', 'Groceries', 'expense', 139.45, 'Maya'],
      ['2026-09-20', 'Dentist check-up — Tom', 'Health', 'expense', 85.00, 'Tom'],
      ['2026-09-22', 'Freelance — Tom weekend deliveries', 'Freelance', 'income', 210.00, 'Tom'],
      ['2026-09-24', 'New school shoes — Leo', 'Clothing', 'expense', 54.99, 'Leo'],
      ['2026-09-26', 'Northgate Market — weekly shop', 'Groceries', 'expense', 127.30, 'Maya'],
      ['2026-09-27', 'Garden centre — autumn bulbs', 'Home & garden', 'expense', 36.80, 'Maya'],
      ['2026-09-29', 'Internet & phone', 'Utilities', 'expense', 79.00, 'Household'],
      ['2026-09-30', 'Birthday gift — Aunt Rosa', 'Other', 'expense', 45.00, 'Family'],

      /* October 2026 */
      ['2026-10-01', 'Paycheck — Maya (Riverbend Clinic)', 'Salary', 'income', 2400.00, 'Maya'],
      ['2026-10-02', 'Mortgage — Pine Street house', 'Housing', 'expense', 1450.00, 'Household'],
      ['2026-10-03', 'Northgate Market — weekly shop', 'Groceries', 'expense', 152.60, 'Maya'],
      ['2026-10-05', 'City power & light', 'Utilities', 'expense', 101.25, 'Household'],
      ['2026-10-06', 'Fuel — family car', 'Transport', 'expense', 61.40, 'Tom'],
      ['2026-10-07', 'Kids swimming lessons', 'Kids & school', 'expense', 96.00, 'Leo & June'],
      ['2026-10-09', 'Northgate Market — weekly shop', 'Groceries', 'expense', 144.85, 'Maya'],
      ['2026-10-10', 'Family lunch — Harbor Café', 'Dining out', 'expense', 58.75, 'Family'],
      ['2026-10-12', 'Water bill', 'Utilities', 'expense', 57.90, 'Household'],
      ['2026-10-14', 'School trip — Leo science museum', 'Kids & school', 'expense', 32.00, 'Leo'],
      ['2026-10-15', 'Paycheck — Tom (Harbor Logistics)', 'Salary', 'income', 2400.00, 'Tom'],
      ['2026-10-16', 'Northgate Market — weekly shop', 'Groceries', 'expense', 138.20, 'Maya'],
      ['2026-10-17', 'Board game night supplies', 'Entertainment', 'expense', 29.50, 'Family'],
      ['2026-10-18', 'Streaming bundle', 'Subscriptions', 'expense', 24.99, 'Household'],
      ['2026-10-19', 'Freelance — Tom weekend deliveries', 'Freelance', 'income', 265.00, 'Tom'],
      ['2026-10-20', 'Winter coats — June', 'Clothing', 'expense', 72.00, 'June'],
      ['2026-10-22', 'Northgate Market — weekly shop', 'Groceries', 'expense', 149.10, 'Maya'],
      ['2026-10-23', 'Car service — oil & brakes', 'Transport', 'expense', 189.00, 'Tom'],
      ['2026-10-24', 'Pharmacy — vitamins', 'Health', 'expense', 31.40, 'Family'],
      ['2026-10-26', 'Refund — returned kettle', 'Refund', 'income', 42.50, 'Maya'],
      ['2026-10-27', 'Northgate Market — weekly shop', 'Groceries', 'expense', 133.75, 'Maya'],
      ['2026-10-28', 'Halloween pumpkins & treats', 'Entertainment', 'expense', 27.80, 'Family'],
      ['2026-10-29', 'Internet & phone', 'Utilities', 'expense', 79.00, 'Household'],
      ['2026-10-30', 'New curtains — living room', 'Home & garden', 'expense', 64.00, 'Maya'],

      /* November 2026 */
      ['2026-11-01', 'Paycheck — Maya (Riverbend Clinic)', 'Salary', 'income', 2400.00, 'Maya'],
      ['2026-11-02', 'Mortgage — Pine Street house', 'Housing', 'expense', 1450.00, 'Household'],
      ['2026-11-03', 'Northgate Market — weekly shop', 'Groceries', 'expense', 146.35, 'Maya'],
      ['2026-11-04', 'City power & light', 'Utilities', 'expense', 112.60, 'Household'],
      ['2026-11-05', 'Bus passes — Maya & Tom', 'Transport', 'expense', 88.00, 'Tom'],
      ['2026-11-07', 'Northgate Market — weekly shop', 'Groceries', 'expense', 158.90, 'Maya'],
      ['2026-11-08', 'Kids swimming lessons', 'Kids & school', 'expense', 96.00, 'Leo & June'],
      ['2026-11-09', 'School lunch money — Leo & June', 'Kids & school', 'expense', 65.00, 'Leo & June'],
      ['2026-11-10', 'Fuel — family car', 'Transport', 'expense', 55.75, 'Tom'],
      ['2026-11-11', 'Dentist check-up — Leo', 'Health', 'expense', 65.00, 'Leo'],
      ['2026-11-12', 'Northgate Market — weekly shop', 'Groceries', 'expense', 141.20, 'Maya'],
      ['2026-11-13', 'Takeaway — Friday noodles', 'Dining out', 'expense', 36.40, 'Family'],
      ['2026-11-15', 'Paycheck — Tom (Harbor Logistics)', 'Salary', 'income', 2400.00, 'Tom'],
      ['2026-11-16', 'Freelance — Maya weekend clinic cover', 'Freelance', 'income', 180.00, 'Maya'],
      ['2026-11-17', 'Streaming bundle', 'Subscriptions', 'expense', 24.99, 'Household'],
      ['2026-11-18', 'Northgate Market — weekly shop', 'Groceries', 'expense', 152.55, 'Maya'],
      ['2026-11-19', 'Water bill', 'Utilities', 'expense', 58.30, 'Household'],
      ['2026-11-20', 'New trainers — Leo', 'Clothing', 'expense', 49.95, 'Leo'],
      ['2026-11-21', 'Family film night — streaming rental', 'Entertainment', 'expense', 12.99, 'Family'],
      ['2026-11-22', 'Northgate Market — weekly shop', 'Groceries', 'expense', 139.80, 'Maya'],
      ['2026-11-24', 'Internet & phone', 'Utilities', 'expense', 79.00, 'Household'],
      ['2026-11-25', 'Thanksgiving groceries — extra shop', 'Groceries', 'expense', 86.40, 'Maya'],
      ['2026-11-26', 'Thanksgiving dinner — family potluck', 'Dining out', 'expense', 54.00, 'Family'],
      ['2026-11-27', 'Garden tools — leaf rake', 'Home & garden', 'expense', 28.50, 'Tom']
    ];
    return rows.map(function (r, i) {
      return {
        id: 't' + (i + 1),
        date: r[0], payee: r[1], category: r[2],
        type: r[3], amount: r[4], who: r[5]
      };
    });
  }

  function sampleBudgets() {
    return {
      'Groceries': 700, 'Housing': 1450, 'Utilities': 260, 'Transport': 320,
      'Dining out': 200, 'Entertainment': 120, 'Health': 180,
      'Kids & school': 280, 'Clothing': 120, 'Subscriptions': 65,
      'Home & garden': 150, 'Other': 120
    };
  }

  function sampleGoals() {
    return [
      { id: 'g1', name: 'Emergency fund', note: 'Three months of essentials, kept in a separate savings account.', target: 6000, saved: 4250, color: '#14524f' },
      { id: 'g2', name: 'Summer holiday in Lisbon', note: 'Flights and a week by the sea for the four of us.', target: 2800, saved: 1150, color: '#e8a33d' },
      { id: 'g3', name: 'New washing machine', note: 'The old one rattles on spin cycle; replace before winter.', target: 900, saved: 640, color: '#4a90b8' },
      { id: 'g4', name: "Leo's bike fund", note: 'Leo is saving half himself from pocket money.', target: 320, saved: 210, color: '#b8577a' }
    ];
  }

  function freshState() {
    return {
      transactions: sampleTransactions(),
      budgets: sampleBudgets(),
      goals: sampleGoals(),
      nextId: 1000
    };
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.transactions) && parsed.budgets && Array.isArray(parsed.goals)) {
          return parsed;
        }
      }
    } catch (e) { /* corrupted storage: fall through to fresh sample data */ }
    var state = freshState();
    saveState(state);
    return state;
  }

  function saveState(state) {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
  }

  function resetState() {
    var state = freshState();
    saveState(state);
    return state;
  }

  window.FernBudget = {
    CATEGORY_COLORS: CATEGORY_COLORS,
    EXPENSE_CATEGORIES: EXPENSE_CATEGORIES,
    INCOME_CATEGORIES: INCOME_CATEGORIES,
    MONTHS: MONTHS,
    loadState: loadState,
    saveState: saveState,
    resetState: resetState,
    formatMoney: function (n) {
      return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    },
    formatDate: function (iso) {
      var parts = iso.split('-');
      var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return months[Number(parts[1]) - 1] + ' ' + Number(parts[2]) + ', ' + parts[0];
    }
  };
})();
