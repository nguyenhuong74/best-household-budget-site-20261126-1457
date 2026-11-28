/* Fern Household Budget — app.
   One job: render the five pages, route between them, and wire every control
   (add / edit / delete transactions, edit budgets, add to a savings goal,
   change month, search and filter) to the data in data.js. */

(function () {
  'use strict';

  var FB = window.FernBudget;
  var state = FB.loadState();
  var currentMonth = '2026-11';
  var txFilter = { query: '', category: 'all', type: 'all' };
  var editingId = null;

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function formatMoney(n) { return FB.formatMoney(n); }
  function transactionsForMonth(month) {
    return state.transactions.filter(function (t) { return t.date.slice(0, 7) === month; });
  }
  function sumAmounts(list) {
    return list.reduce(function (s, t) { return s + t.amount; }, 0);
  }
  function monthTotals(month) {
    var txns = transactionsForMonth(month);
    var income = sumAmounts(txns.filter(function (t) { return t.type === 'income'; }));
    var spending = sumAmounts(txns.filter(function (t) { return t.type !== 'income'; }));
    return { income: income, spending: spending, balance: income - spending };
  }
  function monthLabel(month) {
    var found = FB.MONTHS.filter(function (m) { return m.key === month; })[0];
    return found ? found.label : month;
  }
  function addAmount(totals, key, amount) {
    totals[key] = (totals[key] || 0) + amount;
  }
  function categoryTotals(month) {
    var totals = {};
    transactionsForMonth(month).forEach(function (t) {
      if (t.type === 'expense') addAmount(totals, t.category, t.amount);
    });
    return totals;
  }
  function save() { FB.saveState(state); }

  /* ---------- shared bits ---------- */

  function navActive(route) {
    var links = document.querySelectorAll('.mainnav a');
    links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('data-route') === route); });
  }

  function statCard(label, value, sub, cls) {
    return '<div class="card stat' + (cls ? ' ' + cls : '') + '">' +
      '<div class="label">' + esc(label) + '</div>' +
      '<div class="value money">' + esc(value) + '</div>' +
      '<div class="sub">' + esc(sub) + '</div></div>';
  }

  function txRow(t, withActions) {
    var color = FB.CATEGORY_COLORS[t.category] || '#9a9a8a';
    var sign = t.type === 'income' ? '+' : '−';
    var cls = t.type === 'income' ? 'pos' : 'neg';
    var actions = withActions
      ? '<td class="num"><button class="btn ghost small" data-edit="' + t.id + '">Edit</button> ' +
        '<button class="btn danger small" data-del="' + t.id + '">Delete</button></td>'
      : '';
    return '<tr><td>' + esc(FB.formatDate(t.date)) + '</td>' +
      '<td>' + esc(t.payee) + '<br><span class="small muted">' + esc(t.who) + '</span></td>' +
      '<td><span class="cat-dot" style="background:' + color + '"></span>' + esc(t.category) + '</td>' +
      '<td class="num money ' + cls + '">' + sign + esc(formatMoney(t.amount)) + '</td>' + actions + '</tr>';
  }

  function txTable(txns, withActions) {
    if (!txns.length) return '<p class="muted">No transactions match. Try clearing the filters.</p>';
    var head = '<tr><th>Date</th><th>What</th><th>Category</th><th class="num">Amount</th>' +
      (withActions ? '<th class="num">Actions</th>' : '') + '</tr>';
    return '<table><thead>' + head + '</thead><tbody>' +
      txns.map(function (t) { return txRow(t, withActions); }).join('') + '</tbody></table>';
  }

  /* ---------- Dashboard ---------- */

  function renderDashboard() {
    var totals = monthTotals(currentMonth);
    var txns = transactionsForMonth(currentMonth).slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
    var catTotals = categoryTotals(currentMonth);
    var topCats = Object.keys(catTotals).sort(function (a, b) { return catTotals[b] - catTotals[a]; }).slice(0, 6);
    var spentPct = totals.income > 0 ? Math.round(totals.spending / totals.income * 100) : 0;
    var overCount = FB.EXPENSE_CATEGORIES.filter(function (c) {
      return (catTotals[c] || 0) > state.budgets[c];
    }).length;
    var goalSaved = state.goals.reduce(function (s, g) { return s + g.saved; }, 0);
    var goalTarget = state.goals.reduce(function (s, g) { return s + g.target; }, 0);

    var html =
      '<div class="page-head"><h1>' + esc(monthLabel(currentMonth)) + ' at a glance</h1>' +
      '<p>How the Fern household is doing this month.</p></div>' +
      '<div class="grid cols-4">' +
      statCard('Money in', formatMoney(totals.income), txns.filter(function (t) { return t.type === 'income'; }).length + ' payments received', 'accent') +
      statCard('Money out', formatMoney(totals.spending), spentPct + '% of income spent') +
      statCard('Left over', formatMoney(totals.balance), totals.balance >= 0 ? 'On track — sweep it to savings' : 'Over budget this month', totals.balance >= 0 ? '' : '') +
      statCard('Savings goals', formatMoney(goalSaved), 'of ' + formatMoney(goalTarget) + ' saved overall') +
      '</div>' +
      '<div class="grid cols-2" style="margin-top:1rem">' +
      '<section class="card"><h2>Where the money went</h2>' +
      '<canvas id="donutChart" class="chart" role="img" aria-label="Donut chart of spending by category"></canvas>' +
      '<ul class="legend">' + topCats.map(function (c) {
        return '<li><span><span class="cat-dot" style="background:' + FB.CATEGORY_COLORS[c] + '"></span>' + esc(c) + '</span><strong class="money">' + esc(formatMoney(catTotals[c])) + '</strong></li>';
      }).join('') + '</ul></section>' +
      '<section class="card"><h2>Budget check</h2>' +
      '<p class="muted">' + (overCount === 0 ? 'Every category is inside its budget this month. Nice going.' : overCount + ' categor' + (overCount === 1 ? 'y is' : 'ies are') + ' over budget — see Budgets for the detail.') + '</p>' +
      budgetRowsHtml(currentMonth, 5) +
      '<p style="margin-top:0.75rem"><a class="btn ghost small" href="#/budgets">Open all budgets</a></p></section>' +
      '</div>' +
      '<section class="card" style="margin-top:1rem"><h2>Latest transactions</h2>' +
      txTable(txns.slice(0, 8), false) +
      '<p style="margin-top:0.75rem"><a class="btn small" href="#/transactions">See all ' + txns.length + ' transactions</a> ' +
      '<button class="btn ghost small" id="resetDemo">Reset demo data</button></p></section>';

    el('view').innerHTML = html;
    var slices = topCats.map(function (c) {
      return { label: c, value: catTotals[c], color: FB.CATEGORY_COLORS[c] };
    });
    var other = Object.keys(catTotals).filter(function (c) { return topCats.indexOf(c) === -1; })
      .reduce(function (s, c) { return s + catTotals[c]; }, 0);
    if (other > 0) slices.push({ label: 'Other', value: other, color: '#9a9a8a' });
    window.FernCharts.drawDonut(el('donutChart'), slices);
    el('resetDemo').addEventListener('click', function () {
      if (window.confirm('Reset all data back to the sample household? Your edits will be lost.')) {
        state = FB.resetState();
        render();
      }
    });
  }

  /* ---------- Transactions ---------- */

  function renderTransactions() {
    var cats = ['all'].concat(FB.EXPENSE_CATEGORIES, FB.INCOME_CATEGORIES);
    var txns = transactionsForMonth(currentMonth).slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
    var filtered = txns.filter(function (t) {
      if (txFilter.type !== 'all' && t.type !== txFilter.type) return false;
      if (txFilter.category !== 'all' && t.category !== txFilter.category) return false;
      if (txFilter.query) {
        var q = txFilter.query.toLowerCase();
        if ((t.payee + ' ' + t.category + ' ' + t.who).toLowerCase().indexOf(q) === -1) return false;
      }
      return true;
    });
    var totals = monthTotals(currentMonth);

    var html =
      '<div class="page-head"><h1>Transactions — ' + esc(monthLabel(currentMonth)) + '</h1>' +
      '<p>' + filtered.length + ' of ' + txns.length + ' shown · ' + esc(formatMoney(totals.income)) + ' in, ' + esc(formatMoney(totals.spending)) + ' out.</p></div>' +
      '<section class="card" style="margin-bottom:1rem"><h2>' + (editingId ? 'Edit transaction' : 'Add a transaction') + '</h2>' +
      '<form id="txForm"><div class="form-grid">' +
      '<label>Date<input type="date" id="fDate" required value="' + currentMonth + '-27"></label>' +
      '<label>What<input type="text" id="fPayee" required maxlength="80" placeholder="e.g. Northgate Market — weekly shop"></label>' +
      '<label>Type<select id="fType"><option value="expense">Spending</option><option value="income">Income</option></select></label>' +
      '<label>Category<select id="fCategory"></select></label>' +
      '<label>Amount ($) <input type="number" id="fAmount" required min="0.01" step="0.01" placeholder="0.00"></label>' +
      '<label>Who<input type="text" id="fWho" maxlength="40" placeholder="Maya, Tom, Family…"></label>' +
      '</div><p style="margin-top:0.9rem"><button class="btn" type="submit">' + (editingId ? 'Save changes' : 'Add transaction') + '</button> ' +
      (editingId ? '<button class="btn ghost" type="button" id="cancelEdit">Cancel</button>' : '') + '</p></form></section>' +
      '<div class="toolbar">' +
      '<label>Search<input type="search" id="qSearch" placeholder="Search payee, category, person" value="' + esc(txFilter.query) + '"></label>' +
      '<label>Category<select id="qCategory">' + cats.map(function (c) {
        return '<option value="' + esc(c) + '"' + (txFilter.category === c ? ' selected' : '') + '>' + (c === 'all' ? 'All categories' : esc(c)) + '</option>';
      }).join('') + '</select></label>' +
      '<label>Type<select id="qType"><option value="all"' + (txFilter.type === 'all' ? ' selected' : '') + '>All</option>' +
      '<option value="expense"' + (txFilter.type === 'expense' ? ' selected' : '') + '>Spending</option>' +
      '<option value="income"' + (txFilter.type === 'income' ? ' selected' : '') + '>Income</option></select></label>' +
      '<span class="spacer"></span><a class="btn ghost small" href="#/reports">See the reports</a></div>' +
      '<section class="card">' + txTable(filtered, true) + '</section>';

    el('view').innerHTML = html;
    fillCategoryOptions(el('fType').value);

    var form = el('txForm');
    if (editingId) {
      var t = state.transactions.filter(function (x) { return x.id === editingId; })[0];
      if (t) {
        el('fDate').value = t.date; el('fPayee').value = t.payee; el('fType').value = t.type;
        fillCategoryOptions(t.type); el('fCategory').value = t.category;
        el('fAmount').value = t.amount.toFixed(2); el('fWho').value = t.who;
      }
      el('cancelEdit').addEventListener('click', function () { editingId = null; render(); });
    }
    el('fType').addEventListener('change', function () { fillCategoryOptions(el('fType').value); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var amount = parseFloat(el('fAmount').value);
      if (!(amount > 0)) { window.alert('Enter an amount greater than zero.'); return; }
      var data = {
        date: el('fDate').value,
        payee: el('fPayee').value.trim(),
        type: el('fType').value,
        category: el('fCategory').value,
        amount: Math.round(amount * 100) / 100,
        who: el('fWho').value.trim() || 'Family'
      };
      if (editingId) {
        var target = state.transactions.filter(function (x) { return x.id === editingId; })[0];
        if (target) { target.date = data.date; target.payee = data.payee; target.type = data.type; target.category = data.category; target.amount = data.amount; target.who = data.who; }
        editingId = null;
      } else {
        data.id = 't' + (state.nextId++);
        state.transactions.push(data);
      }
      save();
      currentMonth = data.date.slice(0, 7);
      syncMonthSelect();
      render();
    });
    el('qSearch').addEventListener('input', function () { txFilter.query = el('qSearch').value; refreshTxList(); });
    el('qCategory').addEventListener('change', function () { txFilter.category = el('qCategory').value; render(); });
    el('qType').addEventListener('change', function () { txFilter.type = el('qType').value; render(); });

    el('view').querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function () { editingId = b.getAttribute('data-edit'); render(); window.scrollTo(0, 0); });
    });
    el('view').querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-del');
        var t = state.transactions.filter(function (x) { return x.id === id; })[0];
        if (t && window.confirm('Delete "' + t.payee + '" (' + formatMoney(t.amount) + ')?')) {
          state.transactions = state.transactions.filter(function (x) { return x.id !== id; });
          save(); render();
        }
      });
    });
  }

  function fillCategoryOptions(type) {
    var sel = el('fCategory');
    var list = type === 'income' ? FB.INCOME_CATEGORIES : FB.EXPENSE_CATEGORIES;
    sel.innerHTML = list.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('');
  }

  function refreshTxList() {
    /* Re-render only the table area by re-rendering the page but keeping the search focus. */
    var pos = el('qSearch').selectionStart;
    render();
    var q = el('qSearch');
    q.focus(); q.setSelectionRange(pos, pos);
  }

  /* ---------- Budgets ---------- */

  function budgetRowsHtml(month, limit) {
    var catTotals = categoryTotals(month);
    var rows = FB.EXPENSE_CATEGORIES.map(function (c) {
      return { cat: c, budget: state.budgets[c], actual: catTotals[c] || 0 };
    }).sort(function (a, b) { return (b.actual / b.budget) - (a.actual / a.budget); });
    if (limit) rows = rows.slice(0, limit);
    return rows.map(function (r) {
      var pct = r.budget > 0 ? Math.round(r.actual / r.budget * 100) : 0;
      var cls = r.actual > r.budget ? 'over' : pct >= 80 ? 'warn' : '';
      var pill = r.actual > r.budget ? '<span class="pill over">Over by ' + esc(formatMoney(r.actual - r.budget)) + '</span>'
        : pct >= 80 ? '<span class="pill warn">' + pct + '% used</span>'
        : '<span class="pill ok">' + pct + '% used</span>';
      var left = r.budget - r.actual;
      return '<div class="budget-row"><div><strong>' + esc(r.cat) + '</strong> ' + pill + '</div>' +
        '<div class="figures money">' + esc(formatMoney(r.actual)) + ' of ' + esc(formatMoney(r.budget)) + '</div>' +
        '<div class="bar"><span class="' + cls + '" style="width:' + Math.min(pct, 100) + '%"></span></div>' +
        '<div class="figures">' + (left >= 0 ? esc(formatMoney(left)) + ' left this month' : 'Over budget — move money from another category') + '</div></div>';
    }).join('');
  }

  function renderBudgets() {
    var totals = monthTotals(currentMonth);
    var catTotals = categoryTotals(currentMonth);
    var totalBudget = FB.EXPENSE_CATEGORIES.reduce(function (s, c) { return s + state.budgets[c]; }, 0);
    var totalActual = FB.EXPENSE_CATEGORIES.reduce(function (s, c) { return s + (catTotals[c] || 0); }, 0);

    var html =
      '<div class="page-head"><h1>Budgets — ' + esc(monthLabel(currentMonth)) + '</h1>' +
      '<p>Monthly spending plan: ' + esc(formatMoney(totalActual)) + ' spent of ' + esc(formatMoney(totalBudget)) + ' planned (' +
      Math.round(totalActual / totalBudget * 100) + '%). Change a budget and it saves at once.</p></div>' +
      '<div class="grid cols-3">' +
      statCard('Planned spending', formatMoney(totalBudget), 'Across ' + FB.EXPENSE_CATEGORIES.length + ' categories') +
      statCard('Actually spent', formatMoney(totalActual), totals.spending > totalBudget ? 'Over the plan' : 'Inside the plan') +
      statCard('Still to spend', formatMoney(Math.max(totalBudget - totalActual, 0)), totalActual > totalBudget ? 'Plan exceeded by ' + formatMoney(totalActual - totalBudget) : 'Room left in the plan') +
      '</div>' +
      '<section class="card" style="margin-top:1rem"><h2>Category budgets</h2>' + budgetRowsHtml(currentMonth, 0) + '</section>' +
      '<section class="card" style="margin-top:1rem"><h2>Adjust the plan</h2>' +
      '<p class="muted">Set next month\u2019s budget for each category. Amounts save as you change them.</p>' +
      '<div class="form-grid">' + FB.EXPENSE_CATEGORIES.map(function (c) {
        return '<label>' + esc(c) + ' ($)<input type="number" min="0" step="5" value="' + state.budgets[c] + '" data-budget="' + esc(c) + '"></label>';
      }).join('') + '</div></section>';

    el('view').innerHTML = html;
    el('view').querySelectorAll('[data-budget]').forEach(function (input) {
      input.addEventListener('change', function () {
        var v = parseFloat(input.value);
        if (!(v >= 0)) { input.value = state.budgets[input.getAttribute('data-budget')]; return; }
        state.budgets[input.getAttribute('data-budget')] = Math.round(v);
        save(); render();
      });
    });
  }

  /* ---------- Savings goals ---------- */

  function renderGoals() {
    var totalSaved = state.goals.reduce(function (s, g) { return s + g.saved; }, 0);
    var totalTarget = state.goals.reduce(function (s, g) { return s + g.target; }, 0);
    var pct = totalTarget > 0 ? Math.round(totalSaved / totalTarget * 100) : 0;

    var html =
      '<div class="page-head"><h1>Savings goals</h1>' +
      '<p>' + esc(formatMoney(totalSaved)) + ' saved toward ' + esc(formatMoney(totalTarget)) + ' of goals — ' + pct + '% of the way there.</p></div>' +
      '<div class="grid cols-2">' + state.goals.map(function (g) {
        var gpct = Math.round(g.saved / g.target * 100);
        var remaining = g.target - g.saved;
        return '<section class="card goal"><div><h2>' + esc(g.name) + '</h2><p class="muted small">' + esc(g.note) + '</p></div>' +
          '<div class="target money"><strong>' + esc(formatMoney(g.saved)) + '</strong> of ' + esc(formatMoney(g.target)) + '</div>' +
          '<div class="bar"><span style="width:' + Math.min(gpct, 100) + '%;background:' + g.color + '"></span></div>' +
          '<div class="figures small muted">' + gpct + '% saved · ' + (remaining > 0 ? esc(formatMoney(remaining)) + ' to go' : 'Goal reached!') + '</div>' +
          '<form class="goal-form" data-goal="' + g.id + '">' +
          '<input type="number" min="1" step="1" placeholder="Add $…" aria-label="Amount to add to ' + esc(g.name) + '" required>' +
          '<button class="btn amber small" type="submit">Add to goal</button></form></section>';
      }).join('') + '</div>' +
      '<section class="card" style="margin-top:1rem"><h2>Start a new goal</h2>' +
      '<form id="goalForm"><div class="form-grid">' +
      '<label>Goal name<input type="text" id="gName" required maxlength="60" placeholder="e.g. Christmas presents"></label>' +
      '<label>Target amount ($)<input type="number" id="gTarget" required min="1" step="1" placeholder="500"></label>' +
      '<label>Already saved ($)<input type="number" id="gSaved" min="0" step="1" value="0"></label>' +
      '<label>Why this goal?<input type="text" id="gNote" maxlength="120" placeholder="One short sentence"></label>' +
      '</div><p style="margin-top:0.9rem"><button class="btn" type="submit">Create goal</button></p></form></section>';

    el('view').innerHTML = html;
    el('view').querySelectorAll('[data-goal]').forEach(function (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var amount = parseFloat(form.querySelector('input').value);
        if (!(amount > 0)) return;
        var goal = state.goals.filter(function (g) { return g.id === form.getAttribute('data-goal'); })[0];
        if (goal) { goal.saved = Math.round((goal.saved + amount) * 100) / 100; save(); render(); }
      });
    });
    el('goalForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var target = parseFloat(el('gTarget').value);
      var saved = parseFloat(el('gSaved').value) || 0;
      if (!(target > 0)) return;
      var colors = ['#14524f', '#e8a33d', '#4a90b8', '#b8577a', '#2e7d4f', '#7a5ea3'];
      state.goals.push({
        id: 'g' + (state.nextId++),
        name: el('gName').value.trim(),
        note: el('gNote').value.trim() || 'A new goal for the household.',
        target: Math.round(target), saved: Math.round(saved),
        color: colors[state.goals.length % colors.length]
      });
      save(); render();
    });
  }

  /* ---------- Reports ---------- */

  function renderReports() {
    var series = FB.MONTHS.map(function (m) {
      var t = monthTotals(m.key);
      return { label: m.label.split(' ')[0], income: t.income, spending: t.spending };
    });
    var allTxns = state.transactions;
    var totalIncome = allTxns.filter(function (t) { return t.type === 'income'; })
      .reduce(function (s, t) { return s + t.amount; }, 0);
    var totalSpending = allTxns.filter(function (t) { return t.type === 'expense'; })
      .reduce(function (s, t) { return s + t.amount; }, 0);
    var avgMonthly = Math.round(totalSpending / FB.MONTHS.length);
    var catTotals = categoryTotals(currentMonth);
    var catRows = Object.keys(catTotals).map(function (c) {
      return { label: c, value: catTotals[c], color: FB.CATEGORY_COLORS[c] };
    }).sort(function (a, b) { return b.value - a.value; });
    var biggest = catRows[0];
    var bestMonth = FB.MONTHS.map(function (m) { return { key: m.key, label: m.label, t: monthTotals(m.key) }; })
      .sort(function (a, b) { return b.t.balance - a.t.balance; })[0];
    var insights = [];
    if (biggest) insights.push('Biggest cost this month is <strong>' + esc(biggest.label) + '</strong> at ' + esc(formatMoney(biggest.value)) + ' — mostly the fixed mortgage, so the lever is elsewhere.');
    var grocery = catTotals['Groceries'] || 0;
    var groceryBudget = state.budgets['Groceries'];
    insights.push(grocery > groceryBudget
      ? 'Groceries ran <strong>' + esc(formatMoney(grocery - groceryBudget)) + ' over budget</strong> in ' + esc(monthLabel(currentMonth)) + '. A weekly shop cap of ' + esc(formatMoney(Math.round(groceryBudget / 4))) + ' would have kept it inside.'
      : 'Groceries stayed inside budget in ' + esc(monthLabel(currentMonth)) + ' — ' + esc(formatMoney(groceryBudget - grocery)) + ' unspent.');
    insights.push('<strong>' + esc(bestMonth.label) + '</strong> was the best month so far, leaving ' + esc(formatMoney(bestMonth.t.balance)) + ' after all spending.');
    var threeMonthSave = FB.MONTHS.reduce(function (s, m) { return s + monthTotals(m.key).balance; }, 0);
    insights.push('Across September to November the household kept <strong>' + esc(formatMoney(threeMonthSave)) + '</strong> of its income — about ' + esc(formatMoney(Math.round(threeMonthSave / 3))) + ' a month toward savings goals.');

    var html =
      '<div class="page-head"><h1>Reports &amp; insights</h1>' +
      '<p>Three months of the Fern household, September to November 2026.</p></div>' +
      '<div class="grid cols-3">' +
      statCard('Income · 3 months', formatMoney(totalIncome), 'Paychecks plus freelance') +
      statCard('Spending · 3 months', formatMoney(totalSpending), 'Average ' + formatMoney(avgMonthly) + ' a month') +
      statCard('Kept · 3 months', formatMoney(totalIncome - totalSpending), Math.round((totalIncome - totalSpending) / totalIncome * 100) + '% of income saved') +
      '</div>' +
      '<div class="grid cols-2" style="margin-top:1rem">' +
      '<section class="card"><h2>Income vs spending by month</h2>' +
      '<canvas id="trendChart" class="chart" role="img" aria-label="Bar chart of income and spending for September, October and November 2026"></canvas></section>' +
      '<section class="card"><h2>Spending by category — ' + esc(monthLabel(currentMonth)) + '</h2>' +
      '<canvas id="catChart" class="chart" role="img" aria-label="Bar chart of spending by category"></canvas></section>' +
      '</div>' +
      '<section class="card" style="margin-top:1rem"><h2>What the numbers say</h2><ul>' +
      insights.map(function (s) { return '<li>' + s + '</li>'; }).join('') +
      '</ul><p class="small muted">Figures come straight from the transactions list — add or edit a transaction and every report updates.</p></section>';

    el('view').innerHTML = html;
    window.FernCharts.drawMonthlyBars(el('trendChart'), series);
    window.FernCharts.drawCategoryBars(el('catChart'), catRows.slice(0, 8));
  }

  /* ---------- router ---------- */

  function render() {
    var hash = window.location.hash || '#/dashboard';
    var route = hash.replace(/^#\//, '').split('/')[0] || 'dashboard';
    if (['dashboard', 'transactions', 'budgets', 'goals', 'reports'].indexOf(route) === -1) route = 'dashboard';
    navActive(route);
    if (route === 'transactions') renderTransactions();
    else if (route === 'budgets') renderBudgets();
    else if (route === 'goals') renderGoals();
    else if (route === 'reports') renderReports();
    else renderDashboard();
  }

  function syncMonthSelect() {
    var sel = el('monthSelect');
    sel.value = currentMonth;
  }

  function initMonthSelect() {
    var sel = el('monthSelect');
    sel.innerHTML = FB.MONTHS.map(function (m) {
      return '<option value="' + m.key + '"' + (m.key === currentMonth ? ' selected' : '') + '>' + esc(m.label) + '</option>';
    }).join('');
    sel.addEventListener('change', function () { currentMonth = sel.value; render(); });
  }

  initMonthSelect();
  window.addEventListener('hashchange', render);
  window.addEventListener('resize', function () { render(); });
  render();
})();
