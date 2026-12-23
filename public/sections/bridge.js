(function () {
  var parentWindow = window.parent && window.parent !== window ? window.parent : null;

  function send(message) {
    if (!parentWindow) return;
    try {
      parentWindow.postMessage(message, '*');
    } catch (error) {
      return;
    }
  }

  function setEngineTheme(theme) {
    if (theme !== 'light' && theme !== 'dark' && theme !== 'blue') return;
    CFG.theme = theme;
    try {
      localStorage.setItem('stCfg', JSON.stringify(CFG));
    } catch (error) {
      return;
    }
    applyTheme();
    dirty = true;
  }

  function polishEngineUi() {
    var namedControls = { 'mini-r': 'Поворот 3D-витрины', 'mini-v': 'Ракурс 3D-витрины' };
    document.querySelectorAll('input, select, textarea').forEach(function (el) {
      if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.closest('label')) return;
      var text = namedControls[el.id];
      if (!text) {
        var field = el.closest('.fld');
        var label = field ? field.querySelector('label') : null;
        if (label) text = label.textContent.trim();
      }
      if (!text) {
        var switcher = el.closest('.sw');
        if (switcher) text = switcher.textContent.trim();
      }
      if (!text) {
        var button = el.closest('button');
        if (button) text = button.textContent.trim();
      }
      if (!text && el.title) text = el.title;
      if (text) el.setAttribute('aria-label', text);
    });
    document.querySelectorAll('.pane').forEach(function (pane) {
      pane.setAttribute('tabindex', '0');
      if (!pane.getAttribute('aria-label')) {
        var id = pane.id || '';
        var label = id.indexOf('proof') >= 0 ? 'Доказательство' : id.indexOf('log') >= 0 ? 'Мой протокол' : 'Панель инструментов';
        pane.setAttribute('aria-label', label);
      }
    });
  }

  function findVertex(name) {
    var point = A.P.find(function (item) {
      return item.name === name;
    });
    if (!point) throw new Error('Вершина ' + name + ' не найдена в теле.');
    return point;
  }

  function applyPreset(preset) {
    if (!preset || typeof preset !== 'object') throw new Error('Некорректный пресет сечения.');
    var figureKey = typeof preset.figure === 'string' ? preset.figure : 'cube';
    if (!REC[figureKey]) throw new Error('Тело ' + figureKey + ' не поддерживается движком.');
    makeFigure(REC[figureKey]);
    finishStages();
    A.alpha = null;
    A.goal = null;
    A.given = [];
    A.ans = false;
    A.done = false;
    A.plan = [];
    A.planI = 0;
    A.acts = 0;
    A.good = 0;
    var names = [];
    var points = [];
    (preset.vertices || []).forEach(function (name) {
      var vertex = findVertex(name);
      names.push(vertex.name);
      points.push(vertex.p);
    });
    (preset.points || []).forEach(function (spec) {
      if (!spec || !Array.isArray(spec.edge) || spec.edge.length !== 2) throw new Error('Некорректная точка на ребре.');
      var a = findVertex(spec.edge[0]);
      var b = findVertex(spec.edge[1]);
      var t = typeof spec.t === 'number' ? spec.t : 0.5;
      var added = addPoint(lp(a.p, b.p, t), spec.name);
      names.push(added.name);
      points.push(added.p);
    });
    if (points.length < 3) throw new Error('Для плоскости нужно минимум три точки.');
    var normal = nz(cr(sb(points[1], points[0]), sb(points[2], points[0])));
    if (!fin3(normal)) throw new Error('Точки лежат на одной прямой.');
    var planeNames = names.slice(0, 3).join('');
    A.alpha = {
      n: normal,
      d: dt(normal, points[0]),
      names: names,
      reason: preset.reason || 'Через три точки, не лежащие на одной прямой, проходит единственная плоскость (A₁).',
      kindTxt: preset.kindTxt || 'Требуется построить сечение плоскостью (' + planeNames + ').'
    };
    A.given = Array.isArray(preset.given) && preset.given.length
      ? preset.given
      : names.map(function (name) {
          return { name: name, desc: name + ' — заданная точка' };
        });
    A.taskText = preset.taskText || 'Построй сечение тела плоскостью (' + planeNames + ').';
    A.free = false;
    A.level = typeof preset.level === 'number' ? preset.level : 0;
    A.method = 'trace';
    A.planI = 0;
    computeSection();
    if (!A.secSegs.length) throw new Error('Плоскость не даёт сечения тела.');
    buildPlan();
    if (!A.plan.length) throw new Error('Не удалось построить план сечения.');
    if (preset.autoSolve !== false) {
      var guard = 0;
      while (A.planI < A.plan.length && guard < 60) {
        autoStep();
        guard += 1;
      }
    }
    A.ans = preset.showSection !== false;
    if (typeof preset.taskNo === 'number') A.taskNo = preset.taskNo;
    closeAll();
    fitCam(cam, W, H);
    polishEngineUi();
    uiDirty = true;
    dirty = true;
  }

  function sendSnapshot(id) {
    try {
      var dataUrl = cv.toDataURL('image/png');
      send({ type: 'predel:snapshot-result', id: id, dataUrl: dataUrl });
    } catch (error) {
      send({ type: 'predel:error', message: 'Не удалось получить снимок сечения.' });
    }
  }

  window.addEventListener('message', function (event) {
    if (parentWindow && event.source !== parentWindow) return;
    var data = event.data;
    if (!data || typeof data !== 'object') return;
    if (data.type === 'predel:theme') {
      setEngineTheme(data.theme);
      return;
    }
    if (data.type === 'predel:preset') {
      try {
        applyPreset(data.preset);
        send({ type: 'predel:preset-applied' });
      } catch (error) {
        send({ type: 'predel:error', message: error && error.message ? error.message : 'Не удалось применить пресет.' });
      }
      return;
    }
    if (data.type === 'predel:snapshot') {
      sendSnapshot(data.id);
    }
  });

  var query = new URLSearchParams(window.location.search);
  var initialTheme = query.get('theme');
  if (initialTheme) setEngineTheme(initialTheme);
  polishEngineUi();
  window.setTimeout(polishEngineUi, 150);
  send({ type: 'predel:ready' });
})();
