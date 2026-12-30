let current = null;
let latestInteraction = null;

const busyButtons = new Map();
const busyForms = new Map();
const completedButtons = new WeakMap();

const nativeSetTimeout = window.setTimeout.bind(window);
const nativeClearTimeout = window.clearTimeout.bind(window);

function run(ctx, fn, thisArg, args = []) {
  const previous = current;
  current = ctx;
  try {
    return fn.apply(thisArg, args);
  } finally {
    current = previous;
  }
}

function createContext(button, form = null) {
  return {
    button,
    form,
    requests: 0,
    running: 0,
    started: false,
    done: false,
    timer: null,
    createdAt: performance.now(),
    saved: null,
  };
}

function show(ctx) {
  const { button, form } = ctx;
  if (ctx.started) return;
  ctx.started = true;

  if (form) busyForms.set(form, ctx);
  if (!button) return;

  busyButtons.set(button, ctx);
  const style = window.getComputedStyle(button);
  ctx.saved = {
    busy: button.getAttribute('aria-busy'),
    disabled: button.getAttribute('aria-disabled'),
    color: button.style.getPropertyValue('--gw-loader-color'),
  };

  let color = style.color;
  if (!color || color === 'transparent' || color === 'rgba(0, 0, 0, 0)') color = 'currentColor';
  button.style.setProperty('--gw-loader-color', color);
  if (style.position === 'static') button.setAttribute('data-gw-relative', '');
  const rect = button.getBoundingClientRect();
  const inNav = Boolean(button.closest('.user-sidebar, .user-mobile-nav, .admin-sidebar'));
  const icon = inNav ? button.firstElementChild : null;
  const iconRect = icon?.matches('svg, .user-sidebar__avatar') ? icon.getBoundingClientRect() : null;
  if (iconRect?.width) {
    // Swap the navigation icon for the spinner, keeping the label in place.
    const size = Math.min(Math.max(iconRect.width, 14), 20);
    button.style.setProperty('--gw-loader-x', `${iconRect.left - rect.left - button.clientLeft + iconRect.width / 2}px`);
    button.style.setProperty('--gw-loader-y', `${iconRect.top - rect.top - button.clientTop + iconRect.height / 2}px`);
    button.style.setProperty('--gw-loader-size', `${size}px`);
    button.setAttribute('data-gw-loading', 'icon');
  } else {
    const preserveContent = button.tagName === 'A' || rect.height > 64 || inNav;
    button.setAttribute('data-gw-loading', preserveContent ? 'preserve' : 'true');
  }
  button.setAttribute('aria-busy', 'true');
  button.setAttribute('aria-disabled', 'true');
}

function finish(ctx) {
  if (ctx.done) return;
  ctx.done = true;
  nativeClearTimeout(ctx.timer);

  if (ctx.form && busyForms.get(ctx.form) === ctx) busyForms.delete(ctx.form);
  const { button } = ctx;
  if (!button || busyButtons.get(button) !== ctx) return;

  busyButtons.delete(button);
  button.removeAttribute('data-gw-loading');
  button.removeAttribute('data-gw-relative');
  for (const prop of ['x', 'y', 'size']) button.style.removeProperty(`--gw-loader-${prop}`);

  const saved = ctx.saved || {};
  if (saved.busy == null) button.removeAttribute('aria-busy');
  else button.setAttribute('aria-busy', saved.busy);
  if (saved.disabled == null) button.removeAttribute('aria-disabled');
  else button.setAttribute('aria-disabled', saved.disabled);
  if (saved.color) button.style.setProperty('--gw-loader-color', saved.color);
  else button.style.removeProperty('--gw-loader-color');

  completedButtons.set(button, performance.now());
}

function scheduleFinish(ctx) {
  if (!ctx || ctx.done) return;
  nativeClearTimeout(ctx.timer);
  ctx.timer = nativeSetTimeout(() => {
    if (ctx.requests === 0 && ctx.running === 0 && !ctx.deferred) finish(ctx);
  }, 0);
}

export function __gwTrackRequest(execute) {
  let ctx = current;
  if (ctx?.done) ctx = null;

  if (!ctx && latestInteraction && !latestInteraction.done) {
    // React can run effects after the original click event has finished.
    if (latestInteraction.allowEffects && performance.now() - latestInteraction.createdAt < 250) {
      ctx = latestInteraction;
    }
  }

  let result;
  try {
    result = ctx ? run(ctx, execute, null) : execute();
  } catch (error) {
    throw error;
  }

  if (!ctx) return result;

  ctx.requests += 1;
  show(ctx);
  nativeClearTimeout(ctx.timer);

  let settled = false;
  const settle = () => {
    if (settled) return;
    settled = true;
    ctx.requests -= 1;
    scheduleFinish(ctx);
  };
  Promise.resolve(result).then(settle, settle);
  return result;
}

const deferredContexts = new Set();

// Show feedback immediately for button actions that save after a short delay.
export function beginDeferredButtonAction() {
  const ctx = current;
  if (!ctx || ctx.done || !ctx.button) return;
  ctx.deferred = true;
  deferredContexts.add(ctx);
  show(ctx);
}

export function takeDeferredButtonActions() {
  const contexts = [...deferredContexts];
  deferredContexts.clear();
  return () => {
    for (const ctx of contexts) {
      ctx.deferred = false;
      scheduleFinish(ctx);
    }
  };
}

export function finishDeferredButtonActions() {
  takeDeferredButtonActions()();
}

export function __gwEnter() {
  const ctx = current && !current.done ? current : null;
  const frame = { ctx, previous: current, active: Boolean(ctx) };
  if (ctx) {
    ctx.running += 1;
    nativeClearTimeout(ctx.timer);
  }
  return frame;
}

export function __gwSettle(value, frame) {
  const settled = Promise.resolve(value).then(
    (result) => ({ ok: true, value: result }),
    (error) => ({ ok: false, error }),
  );
  if (frame.ctx) current = frame.previous;
  return settled;
}

export function __gwResume(result, frame) {
  if (frame.ctx) {
    frame.previous = current;
    current = frame.ctx;
  }
  if (!result.ok) throw result.error;
  return result.value;
}

export function __gwExit(frame) {
  if (!frame.active) return;
  frame.active = false;
  const { ctx } = frame;
  current = frame.previous;
  ctx.running -= 1;
  if (ctx.started) scheduleFinish(ctx);
}

export function __gwBind(fn) {
  if (typeof fn !== 'function') return fn;
  const ctx = current;
  return function bound(...args) {
    return run(ctx && !ctx.done ? ctx : null, fn, this, args);
  };
}

function buttonFromEvent(event) {
  const target = event.target;
  const element = target instanceof Element ? target : target?.parentElement;
  return element?.closest('button, a.admin-nav__item, a.btn-primary, a.btn-secondary, label.exercise-modal__upload, input[type="submit"], input[type="image"], [role="button"]') || null;
}

function stop(event) {
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();
}

function activateEvent(ctx) {
  current = ctx;
  latestInteraction = ctx;
  ctx.allowEffects = true;

  // End the synchronous event context before unrelated microtasks run.
  Promise.resolve().then(() => {
    if (current === ctx) current = null;
  });

  nativeSetTimeout(() => {
    ctx.allowEffects = false;
    if (latestInteraction === ctx) latestInteraction = null;
    if (ctx.started) scheduleFinish(ctx);
  }, 250);
}

function onClick(event) {
  const button = buttonFromEvent(event);
  if (button?.tagName === 'A' && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)) {
    current = null;
    latestInteraction = null;
    return;
  }
  if (!button) {
    current = null;
    latestInteraction = null;
    return;
  }

  const form = button.form || null;
  const isSubmit = form && (button.type === 'submit' || button.type === 'image');
  if (busyButtons.has(button) || (isSubmit && busyForms.has(form))) {
    stop(event);
    return;
  }

  const completed = completedButtons.get(button);
  if (event.detail > 1 && completed && performance.now() - completed < 450) {
    stop(event);
    return;
  }

  activateEvent(createContext(button, isSubmit ? form : null));
}

function onSubmit(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;

  if (busyForms.has(form)) {
    stop(event);
    return;
  }

  const submitter = event.submitter
    || Array.from(form.elements).find((el) =>
      (el.tagName === 'BUTTON' && el.type === 'submit')
      || (el.tagName === 'INPUT' && (el.type === 'submit' || el.type === 'image')));

  if (submitter && busyButtons.has(submitter)) {
    stop(event);
    return;
  }

  let ctx = latestInteraction;
  if (!ctx || ctx.done || ctx.button !== submitter || ctx.form !== form
      || performance.now() - ctx.createdAt > 250) {
    ctx = createContext(submitter || null, form);
  }
  activateEvent(ctx);
}

function endEvent() {
  current = null;
}

function installSchedulerTracking() {
  const OriginalMessageChannel = window.MessageChannel;
  if (!OriginalMessageChannel) return;

  const descriptor = Object.getOwnPropertyDescriptor(MessagePort.prototype, 'onmessage');
  if (!descriptor?.set) return;

  const receivers = new WeakMap();
  const queues = new WeakMap();
  const originalPost = MessagePort.prototype.postMessage;

  MessagePort.prototype.postMessage = function (...args) {
    const receiver = receivers.get(this);
    if (receiver) {
      if (!queues.has(receiver)) queues.set(receiver, []);
      queues.get(receiver).push(current && !current.done ? current : null);
    }
    return originalPost.apply(this, args);
  };

  window.MessageChannel = function MessageChannel() {
    const channel = new OriginalMessageChannel();
    receivers.set(channel.port1, channel.port2);
    receivers.set(channel.port2, channel.port1);

    for (const port of [channel.port1, channel.port2]) {
      let handler = null;
      Object.defineProperty(port, 'onmessage', {
        configurable: true,
        get() { return handler; },
        set(fn) {
          handler = fn;
          descriptor.set.call(port, typeof fn === 'function'
            ? function (event) {
                const queue = queues.get(port);
                const ctx = queue?.length ? queue.shift() : null;
                return run(ctx && !ctx.done ? ctx : null, fn, this, [event]);
              }
            : fn);
        },
      });
    }
    return channel;
  };
  window.MessageChannel.prototype = OriginalMessageChannel.prototype;
}

function install() {
  if (window.__gymweekButtonLoading) return;
  window.__gymweekButtonLoading = true;

  window.addEventListener('click', onClick, true);
  window.addEventListener('submit', onSubmit, true);
  window.addEventListener('change', (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'file') return;
    const label = input.closest('label.exercise-modal__upload');
    if (label && input.files?.length) activateEvent(createContext(label));
  }, true);
  window.addEventListener('click', endEvent, false);
  window.addEventListener('submit', endEvent, false);

  for (const type of ['input', 'change', 'keydown', 'pointerdown']) {
    window.addEventListener(type, (event) => {
      if (type === 'keydown' && (event.key === 'Enter' || event.key === ' ')) return;
      if (type === 'pointerdown' && buttonFromEvent(event)) return;
      latestInteraction = null;
    }, true);
  }

  const originalTimeout = window.setTimeout;
  window.setTimeout = function (fn, delay, ...args) {
    if (typeof fn !== 'function' || !current) {
      return originalTimeout.call(window, fn, delay, ...args);
    }
    const ctx = current;
    return originalTimeout.call(window, function (...inner) {
      return run(ctx.done ? null : ctx, fn, this, inner);
    }, delay, ...args);
  };

  const originalInterval = window.setInterval;
  window.setInterval = function (fn, delay, ...args) {
    if (typeof fn !== 'function') return originalInterval.call(window, fn, delay, ...args);
    return originalInterval.call(window, function (...inner) {
      return run(null, fn, this, inner);
    }, delay, ...args);
  };

  installSchedulerTracking();
}

install();
