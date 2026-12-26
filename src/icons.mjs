const paths = {
  pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  phone: '<path d="M7.3 3.2c-.4-.8-1-1-1.9-.7L3.2 3.6C1.1 4.7 2.4 10.2 7.9 16s11.1 6.8 12.4 4.5l1-2.1q.6-1.4-.7-2l-4.1-2.1c-.7-.4-1.3-.3-1.8.4l-1.5 1.8a17.6 17.6 0 0 1-5.8-5.9l1.8-1.4q1.1-.7.4-1.9Z"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6.6V12l4 2.4"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V4a1 1 0 0 0-1-1H5q-2 0-2 2v10q0 1.5 2 1.5"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  close: '<path d="m5 5 14 14m0-14L5 19"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  bars: '<path d="M2 8h20M2 16h20"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  forward: '<path d="m9 5 7 7-7 7"/>',
  star: '<path fill="currentColor" stroke="none" d="M12 0C11 9 9 11 0 12c9 1 11 3 12 12 1-9 3-11 12-12C15 11 13 9 12 0Z"/>'
}

export function icon(name) {
  return `<svg class="icon icon-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`
}
