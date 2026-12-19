// 按物理键位保存。左右 Shift、Ctrl 各共享一个操作，但分别记录按下和释放。
function createControls($) {
  const storageKey = 'manhattan-defense.controls.v1';
  const actions = {
    forward: ['前进', 'KeyW'], back: ['后退', 'KeyS'],
    left: ['左移', 'KeyA'], right: ['右移', 'KeyD'],
    boost: ['加速', 'Shift'], jump: ['跳跃 / 飞行', 'Space'],
    descend: ['下降', 'Control'], dive: ['快速降落', 'KeyF'],
    beam: ['胸口炮', 'KeyJ'], missile: ['追踪导弹', 'KeyK'],
    radar: ['敌人定位', 'KeyV'], sound: ['切换声音', 'KeyM']
  };
  const ids = Object.keys(actions);
  const defaults = Object.fromEntries(ids.map(id => [id, actions[id][1]]));
  const labels = {
    Shift: 'Shift', Control: 'Ctrl', Space: '空格', Enter: '回车', Backspace: '退格',
    ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
    Home: 'Home', End: 'End', PageUp: 'PgUp', PageDown: 'PgDn', Insert: 'Ins', Delete: 'Del',
    Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\',
    Semicolon: ';', Quote: "'", Backquote: '`', Comma: ',', Period: '.', Slash: '/',
    NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num ×',
    NumpadDivide: 'Num ÷', NumpadDecimal: 'Num .', NumpadEnter: 'Num ↵'
  };
  for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') labels['Key' + letter] = letter;
  for (let i = 0; i < 10; i++) {
    labels['Digit' + i] = String(i);
    labels['Numpad' + i] = 'Num ' + i;
  }
  function normalize(code) {
    return code.replace(/^(Shift|Control)(Left|Right)$/, '$1');
  }

  let bindings = defaults;
  let warning = '';
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw !== null) {
      const saved = JSON.parse(raw);
      const codes = ids.map(id => saved[id]);
      if (codes.every(code => typeof code === 'string' && Object.hasOwn(labels, code))
          && new Set(codes).size === ids.length) {
        bindings = saved;
      } else {
        warning = '保存的键位无效，已使用默认键位。';
      }
    }
  } catch {
    warning = '无法读取按键设置，已使用默认键位。';
  }

  const dialog = $('keyDialog');
  const status = $('keyStatus');
  const buttons = {};
  let editing = null;
  function showStatus(message, alert = false) {
    status.textContent = message;
    status.classList.toggle('warning', alert);
  }
  function select(id) {
    if (editing) buttons[editing].setAttribute('aria-pressed', 'false');
    editing = id;
    if (id) {
      buttons[id].setAttribute('aria-pressed', 'true');
      showStatus('请按下「' + actions[id][0] + '」的新键，或按 Esc 取消。');
    } else {
      showStatus(warning || '左右 Shift 通用，左右 Ctrl 通用。', !!warning);
    }
  }
  for (const id of ids) {
    const button = document.createElement('button');
    const key = document.createElement('kbd');
    key.dataset.key = id;
    button.append(actions[id][0], key);
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => select(editing === id ? null : id);
    $('keyList').append(button);
    buttons[id] = button;
  }
  function renderKeys() {
    for (const key of document.querySelectorAll('[data-key]')) {
      key.textContent = labels[bindings[key.dataset.key]];
    }
    $('sound').title = '切换声音 (' + labels[bindings.sound] + ')';
  }
  function apply(next, message) {
    bindings = next;
    renderKeys();
    try {
      localStorage.setItem(storageKey, JSON.stringify(bindings));
      warning = '';
    } catch {
      warning = '无法保存到浏览器，改动仅本次有效。';
    }
    select(null);
    showStatus(message + warning, !!warning);
  }
  renderKeys();
  $('keySettings').onclick = () => {
    select(null);
    dialog.showModal();
  };
  $('keyReset').onclick = () => apply(defaults, '已恢复默认键位。');
  $('keyDone').onclick = () => dialog.close();
  dialog.addEventListener('keydown', event => {
    if (!editing) return;
    if (event.code === 'Tab') {
      select(null);
      return;
    }
    event.preventDefault();
    if (event.repeat) return;
    if (event.code === 'Escape') {
      select(null);
      return;
    }
    const code = normalize(event.code);
    if (!Object.hasOwn(labels, code)) {
      showStatus('不支持此键，请换一个键或按 Esc 取消。', true);
      return;
    }
    const owner = ids.find(id => bindings[id] === code);
    if (owner && owner !== editing) {
      showStatus(labels[code] + ' 已用于「' + actions[owner][0] + '」，请换一个键或按 Esc 取消。', true);
      return;
    }
    apply({ ...bindings, [editing]: code }, actions[editing][0] + ' 已设为 ' + labels[code] + '。');
  });

  const pressed = new Set();
  function held(id) {
    const code = bindings[id];
    if (code === 'Shift' || code === 'Control') {
      return pressed.has(code + 'Left') || pressed.has(code + 'Right');
    }
    return pressed.has(code);
  }
  return {
    held,
    press(event) {
      const code = normalize(event.code);
      const id = ids.find(action => bindings[action] === code);
      if (!id) return;
      event.preventDefault();
      if (event.repeat) return;
      const alreadyHeld = held(id);
      pressed.add(event.code);
      if (!alreadyHeld) return id;
    },
    release(code) { pressed.delete(code); },
    clear() { pressed.clear(); }
  };
}
