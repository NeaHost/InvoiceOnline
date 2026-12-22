// Compiles a dart2wasm-generated main module from `source` which can then
// be instantiated via the `instantiate` method.
//
// `source` needs to be a `Response` object (or promise thereof) e.g. created
// via the `fetch()` JS API.
export async function compileStreaming(source) {
  const builtins = {builtins: ['js-string'], importedStringConstants: ''};
  return new CompiledApp(
      await _compileStreaming(source, builtins), builtins);
}

// Compiles a dart2wasm-generated wasm module from `bytes` which is then
// instantiable via the `instantiate` method.
export async function compile(bytes) {
  const builtins = {builtins: ['js-string'], importedStringConstants: ''};
  return new CompiledApp(await WebAssembly.compile(bytes, builtins), builtins);
}

let _isCompileStreamingSupported;
async function _compileStreaming(source, builtins) {
  _isCompileStreamingSupported ??= WebAssembly.compileStreaming(
    new Response(
      new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,2,23,1,14,119,97,115,109,58,106,115,45,115,116,114,105,110,103,4,99,97,115,116,0,0]),
      {headers: {'Content-Type': 'application/wasm'}},
    ),
    builtins,
  ).then(() => false, (e) => e instanceof WebAssembly.CompileError);
  if (await _isCompileStreamingSupported) {
    return WebAssembly.compileStreaming(source, builtins);
  }
  return WebAssembly.compile(await (await source).arrayBuffer(), builtins);
}

class CompiledApp {
  constructor(module, builtins) {
    this.module = module;
    this.builtins = builtins;
  }

  // The second argument is an options object containing:
  // `loadDeferredModules` is a JS function that takes an array of module names
  //   matching wasm files produced by the dart2wasm compiler. It also takes a
  //   callback that should be invoked for each loaded module with 2 arguments:
  //   (1) the module name, (2) the loaded module in a format supported by
  //   `WebAssembly.compile` or `WebAssembly.compileStreaming`. The callback
  //   returns a Promise that resolves when the module is instantiated.
  //   loadDeferredModules should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  // `loadDeferredId` is a JS function that takes load ID produced by the
  //   compiler when the `use-load-ids` option is passed. Each load ID maps to
  //   one or more wasm files as specified in the emitted JSON file. It also
  //   takes a callback that should be invoked for each loaded module with 2
  //   arguments: (1) the module name, (2) the loaded module in a format
  //   supported by `WebAssembly.compile` or `WebAssembly.compileStreaming`.
  //   The callback returns a Promise that resolves when the module is
  //   instantiated.
  //   loadDeferredId should return a Promise that resolves when all the
  //   modules have been loaded and the callback promises have resolved.
  async instantiate(additionalImports, {loadDeferredModules, loadDeferredId} = {}) {
    let dartInstance;

    // Prints to the console
    function printToConsole(value) {
      if (typeof dartPrint == "function") {
        dartPrint(value);
        return;
      }
      if (typeof console == "object" && typeof console.log != "undefined") {
        console.log(value);
        return;
      }
      if (typeof print == "function") {
        print(value);
        return;
      }

      throw "Unable to print message: " + value;
    }

    // A special symbol attached to functions that wrap Dart functions.
    const jsWrappedDartFunctionSymbol = Symbol("JSWrappedDartFunction");

    function finalizeWrapper(dartFunction, wrapped) {
      wrapped.dartFunction = dartFunction;
      wrapped[jsWrappedDartFunctionSymbol] = true;
      return wrapped;
    }

    // Imports
    const dart2wasm = {
            AB: b => !!b,
      AC: Function.prototype.call.bind(DataView.prototype.setInt16),
      AD: x0 => x0.height,
      AE: x0 => x0.computedStyleMap(),
      AF: x0 => x0.clientX,
      AG: (x0,x1) => x0.adoptText(x1),
      AH: x0 => x0.minHeight,
      AI: a => a.pop(),
      AJ: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      AK: (x0,x1) => { x0.height = x1 },
      AL: (x0,x1) => { x0.href = x1 },
      AM: (x0,x1) => { x0.maxHeight = x1 },
      AN: x0 => globalThis.firebase_firestore.vector(x0),
      AO: x0 => x0.measurementId,
      B: s => printToConsole(s),
      BB: () => globalThis.document,
      BC: Function.prototype.call.bind(DataView.prototype.setUint16),
      BD: x0 => x0.width,
      BE: (x0,x1) => x0.get(x1),
      BF: x0 => x0.changedTouches,
      BG: x0 => x0.first(),
      BH: x0 => x0.minWidth,
      BI: x0 => new WeakRef(x0),
      BJ: (x0,x1,x2,x3) => x0.removeEventListener(x1,x2,x3),
      BK: (x0,x1) => { x0.width = x1 },
      BL: () => globalThis.document,
      BM: (x0,x1) => { x0.maxWidth = x1 },
      BN: x0 => globalThis.firebase_firestore.Bytes.fromUint8Array(x0),
      BO: x0 => x0.appId,
      C: Function.prototype.call.bind(Number.prototype.toString),
      CB: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      CC: Function.prototype.call.bind(DataView.prototype.setUint8),
      CD: x0 => x0.screen,
      CE: (o, p) => p in o,
      CF: x0 => x0.key,
      CG: x0 => x0.next(),
      CH: (x0,x1) => x0.removeProperty(x1),
      CI: x0 => x0.deref(),
      CJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      CK: (x0,x1) => x0.toDataURL(x1),
      CL: () => ({}),
      CM: (x0,x1) => { x0.src = x1 },
      CN: () => globalThis.firebase_firestore.updateDoc,
      CO: x0 => x0.messagingSenderId,
      D: Function.prototype.call.bind(BigInt.prototype.toString),
      DB: (x0,x1) => x0.focus(x1),
      DC: Function.prototype.call.bind(DataView.prototype.setInt8),
      DD: o => {
        if (o === null || o === undefined) return 0;
        if (typeof(o) === 'string') return 1;
        return 2;
      },
      DE: (x0,x1) => { x0.textContent = x1 },
      DF: x0 => x0.identifier,
      DG: x0 => x0.current(),
      DH: (x0,x1) => x0.add(x1),
      DI: () => globalThis.WeakRef,
      DJ: x0 => x0.statusText,
      DK: (x0,x1,x2,x3) => x0.drawImage(x1,x2,x3),
      DL: (x0,x1,x2) => new File(x0,x1,x2),
      DM: x0 => x0.clientHeight,
      DN: x0 => globalThis.firebase_firestore.deleteDoc(x0),
      DO: x0 => x0.authDomain,
      E: (exn) => {
        let stackString = exn.toString();
        let frames = stackString.split('\n');
        let drop = 4;
        if (frames[0].startsWith('Error')) {
            drop += 1;
        }
        return frames.slice(drop).join('\n');
      },
      EB: () => ({}),
      EC: Function.prototype.call.bind(DataView.prototype.getInt8),
      ED: x0 => x0.tabIndex,
      EE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      EF: x0 => x0.touches,
      EG: (x0,x1) => new Intl.v8BreakIterator(x0,x1),
      EH: x0 => x0.data,
      EI: (o, offsetInBytes, lengthInBytes) => {
        var dst = new ArrayBuffer(lengthInBytes);
        new Uint8Array(dst).set(new Uint8Array(o, offsetInBytes, lengthInBytes));
        return new DataView(dst);
      },
      EJ: x0 => x0.status,
      EK: (x0,x1,x2,x3,x4,x5,x6,x7,x8,x9) => x0.drawImage(x1,x2,x3,x4,x5,x6,x7,x8,x9),
      EL: (x0,x1) => { x0.type = x1 },
      EM: x0 => x0.clientWidth,
      EN: (x0,x1) => globalThis.firebase_firestore.doc(x0,x1),
      EO: x0 => x0.projectId,
      F: () => new Error().stack,
      FB: (o, p, v) => o[p] = v,
      FC: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int8Array) return 1;
        return 2;
      },
      FD: (x0,x1) => x0.contains(x1),
      FE: x0 => x0.matches,
      FF: x0 => x0.pressure,
      FG: x0 => x0.v8BreakIterator,
      FH: (x0,x1) => x0.removeAttribute(x1),
      FI: (a, s, e) => a.slice(s, e),
      FJ: x0 => x0.responseURL,
      FK: (x0,x1) => x0.getContext(x1),
      FL: x0 => x0.userAgent,
      FM: (x0,x1) => { x0.height = x1 },
      FN: (x0,x1) => globalThis.firebase_firestore.getFirestore(x0,x1),
      FO: x0 => x0.name,
      G: s => JSON.stringify(s),
      GB: () => [],
      GC: (o, start, length) => new Float64Array(o.buffer, o.byteOffset + start, length),
      GD: x0 => x0.activeElement,
      GE: (x0,x1) => x0.matchMedia(x1),
      GF: x0 => x0.tiltY,
      GG: () => globalThis.Intl,
      GH: (x0,x1) => { x0.value = x1 },
      GI: x0 => x0.naturalHeight,
      GJ: x0 => x0.response,
      GK: x0 => x0.format,
      GL: (x0,x1) => x0.getItem(x1),
      GM: (x0,x1) => { x0.width = x1 },
      GN: x0 => globalThis.firebase_core.getApp(x0),
      GO: x0 => x0.name,
      H: Function.prototype.call.bind(Number.prototype.toString),
      HB: (a, i) => a.push(i),
      HC: (o, start, length) => new Float32Array(o.buffer, o.byteOffset + start, length),
      HD: x0 => x0.parentNode,
      HE: x0 => x0.matches,
      HF: x0 => x0.tiltX,
      HG: (x0,x1) => x0.segment(x1),
      HH: (x0,x1) => { x0.value = x1 },
      HI: x0 => x0.naturalWidth,
      HJ: x0 => x0.getAllResponseHeaders(),
      HK: (x0,x1,x2,x3,x4) => x0.getImageData(x1,x2,x3,x4),
      HL: x0 => x0.localStorage,
      HM: x0 => x0.isConnected,
      HN: () => globalThis.firebase_core.getApp(),
      HO: (x0,x1,x2,x3,x4,x5,x6,x7) => ({apiKey: x0,authDomain: x1,databaseURL: x2,projectId: x3,storageBucket: x4,messagingSenderId: x5,measurementId: x6,appId: x7}),
      I: Function.prototype.call.bind(String.prototype.indexOf),
      IB: x0 => new Int8Array(x0),
      IC: (o, start, length) => new Uint32Array(o.buffer, o.byteOffset + start, length),
      ID: x0 => x0.tagName,
      IE: o => typeof o === 'function' && o[jsWrappedDartFunctionSymbol] === true,
      IF: x0 => x0.pointerType,
      IG: x0 => x0.index,
      IH: x0 => x0.value,
      II: (x0,x1) => x0.createElement(x1),
      IJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      IK: x0 => x0.data,
      IL: (x0,x1) => x0.key(x1),
      IM: x0 => x0.decode(),
      IN: x0 => x0.path,
      IO: (x0,x1) => globalThis.firebase_core.initializeApp(x0,x1),
      J: (s, p, i) => s.lastIndexOf(p, i),
      JB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI8ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      JC: (o, start, length) => new Int32Array(o.buffer, o.byteOffset + start, length),
      JD: x0 => x0.target,
      JE: f => f.dartFunction,
      JF: x0 => x0.pointerId,
      JG: x0 => x0.next(),
      JH: x0 => x0.selectionDirection,
      JI: (x0,x1) => { x0.pointerEvents = x1 },
      JJ: (x0,x1) => { x0.withCredentials = x1 },
      JK: x0 => x0.maxTouchPoints,
      JL: x0 => x0.length,
      JM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      JN: x0 => x0.fromCache,
      JO: x0 => x0.storageBucket,
      K: o => o,
      KB: x0 => new Uint8Array(x0),
      KC: (o, start, length) => new Uint16Array(o.buffer, o.byteOffset + start, length),
      KD: x0 => x0.clientY,
      KE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      KF: x0 => x0.getCoalescedEvents(),
      KG: x0 => x0.value,
      KH: x0 => x0.selectionStart,
      KI: (x0,x1) => { x0.height = x1 },
      KJ: (x0,x1) => { x0.responseType = x1 },
      KK: x0 => x0.platform,
      KL: (x0,x1,x2) => x0.setItem(x1,x2),
      KM: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      KN: x0 => x0.hasPendingWrites,
      KO: x0 => x0.databaseURL,
      L: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'number') return 1;
        return 2;
      },
      LB: x0 => new Uint8ClampedArray(x0),
      LC: (o, start, length) => new Int16Array(o.buffer, o.byteOffset + start, length),
      LD: x0 => x0.clientX,
      LE: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      LF: s => s.trimLeft(),
      LG: x0 => x0.done,
      LH: x0 => x0.selectionEnd,
      LI: (x0,x1) => { x0.width = x1 },
      LJ: x0 => x0.decode(),
      LK: (x0,x1,x2) => x0.insertBefore(x1,x2),
      LL: (x0,x1) => x0.removeItem(x1),
      LM: (x0,x1,x2) => x0.addEventListener(x1,x2),
      LN: x0 => x0.metadata,
      LO: x0 => x0.apiKey,
      M: x0 => x0.index,
      MB: x0 => new Int16Array(x0),
      MC: (o, start, length) => new Uint8ClampedArray(o.buffer, o.byteOffset + start, length),
      MD: (x0,x1,x2) => x0.addEventListener(x1,x2),
      ME: (p, s, f) => p.then(s, (e) => f(e, e === undefined)),
      MF: s => s.toUpperCase(),
      MG: (o, m, a) => o[m].apply(o, a),
      MH: x0 => x0.value,
      MI: x0 => x0.style,
      MJ: (x0,x1,x2,x3) => x0.open(x1,x2,x3),
      MK: x0 => x0.id,
      ML: x0 => x0.permissions,
      MM: (x0,x1,x2) => x0.removeEventListener(x1,x2),
      MN: x0 => ({serverTimestamps: x0}),
      MO: x0 => x0.options,
      N: o => String(o),
      NB: x0 => new Uint16Array(x0),
      NC: (o, start, length) => new Uint8Array(o.buffer, o.byteOffset + start, length),
      ND: (x0,x1,x2) => x0.setAttribute(x1,x2),
      NE: (o, i) => o[i],
      NF: x0 => x0.pop(),
      NG: x0 => x0.iterator,
      NH: x0 => x0.selectionDirection,
      NI: (x0,x1) => { x0.src = x1 },
      NJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      NK: x0 => x0.offsetHeight,
      NL: x0 => x0.geolocation,
      NM: x0 => x0.complete,
      NN: x0 => x0.metadata,
      NO: () => globalThis.firebase_core.SDK_VERSION,
      O: o => o === undefined,
      OB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI16ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      OC: (o, start, length) => new Int8Array(o.buffer, o.byteOffset + start, length),
      OD: (x0,x1) => x0.closest(x1),
      OE: o => o.length,
      OF: x0 => x0.flags,
      OG: () => globalThis.Symbol,
      OH: x0 => x0.selectionStart,
      OI: () => globalThis.document,
      OJ: (x0,x1,x2) => x0.addEventListener(x1,x2),
      OK: x0 => x0.offsetWidth,
      OL: x0 => x0.mediaDevices,
      OM: (x0,x1) => x0.zoomTo(x1),
      ON: x0 => x0.toArray(),
      OO: (x0,x1) => x0.debug(x1),
      P: (x0,x1) => x0.exec(x1),
      PB: x0 => new Int32Array(x0),
      PC: (x0,x1) => x0.querySelector(x1),
      PD: (ms, c) =>
      setTimeout(() => dartInstance.exports.$invokeCallback(c),ms),
      PE: o => {
        if (o === undefined) return 1;
        var type = typeof o;
        if (type === 'boolean') return 2;
        if (type === 'number') return 3;
        if (type === 'string') return 4;
        if (o instanceof Array) return 5;
        if (ArrayBuffer.isView(o)) {
          if (o instanceof Int8Array) return 6;
          if (o instanceof Uint8Array) return 7;
          if (o instanceof Uint8ClampedArray) return 8;
          if (o instanceof Int16Array) return 9;
          if (o instanceof Uint16Array) return 10;
          if (o instanceof Int32Array) return 11;
          if (o instanceof Uint32Array) return 12;
          if (o instanceof Float32Array) return 13;
          if (o instanceof Float64Array) return 14;
          if (o instanceof DataView) return 15;
        }
        if (o instanceof ArrayBuffer) return 16;
        // Feature check for `SharedArrayBuffer` before doing a type-check.
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
            return 17;
        }
        if (o instanceof Promise) return 18;
        return 19;
      },
      PF: (a, s) => a.join(s),
      PG: (x0,x1) => new Intl.Segmenter(x0,x1),
      PH: x0 => x0.selectionEnd,
      PI: x0 => x0.src,
      PJ: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      PK: x0 => x0.stopPropagation(),
      PL: (x0,x1) => x0.querySelector(x1),
      PM: (x0,x1) => x0.rotate(x1),
      PN: x0 => x0.toUint8Array(),
      PO: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      Q: (x0,x1) => { x0.lastIndex = x1 },
      QB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmI32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      QC: (x0,x1) => x0.item(x1),
      QD: (handle) => clearTimeout(handle),
      QE: x0 => x0.language,
      QF: (x0,x1) => x0.error(x1),
      QG: x0 => x0.Segmenter,
      QH: (x0,x1) => { x0.name = x1 },
      QI: x0 => x0.close(),
      QJ: x0 => x0.send(),
      QK: x0 => x0.disabled,
      QL: (x0,x1) => x0.append(x1),
      QM: (x0,x1) => x0.appendChild(x1),
      QN: () => globalThis.firebase_firestore.Bytes,
      QO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      R: o => o,
      RB: x0 => new Uint32Array(x0),
      RC: x0 => x0.length,
      RD: x0 => x0.maxTouchPoints,
      RE: (x0,x1,x2,x3) => x0.register(x1,x2,x3),
      RF: () => globalThis.console,
      RG: x0 => x0.buffer,
      RH: (x0,x1) => { x0.placeholder = x1 },
      RI: x0 => x0.height,
      RJ: x0 => x0.status,
      RK: (x0,x1) => { x0.min = x1 },
      RL: (x0,x1) => { x0.id = x1 },
      RM: (o, t) => typeof o === t,
      RN: () => globalThis.firebase_firestore.VectorValue,
      RO: (x0,x1) => ({createScript: x0,createScriptURL: x1}),
      S: (s, m) => {
        try {
          return new RegExp(s, m);
        } catch (e) {
          return String(e);
        }
      },
      SB: x0 => new Float32Array(x0),
      SC: (x0,x1) => x0.querySelectorAll(x1),
      SD: x0 => x0.platform,
      SE: () => globalThis.window.FinalizationRegistry,
      SF: s => s.trimRight(),
      SG: x0 => x0.wasmMemory,
      SH: (x0,x1) => { x0.autocomplete = x1 },
      SI: x0 => x0.width,
      SJ: x0 => x0.response,
      SK: (x0,x1) => { x0.max = x1 },
      SL: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      SM: (x0,x1) => x0.getAttribute(x1),
      SN: x0 => x0.longitude,
      SO: (x0,x1,x2) => x0.createPolicy(x1,x2),
      T: o => o instanceof RegExp,
      TB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF32ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      TC: (x0,x1) => x0.getAttribute(x1),
      TD: s => new Date(s * 1000).getTimezoneOffset() * 60,
      TE: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      TF: x0 => x0.blur(),
      TG: () => globalThis.window._flutter_skwasmInstance,
      TH: (x0,x1) => { x0.type = x1 },
      TI: (x0,x1,x2,x3,x4,x5) => x0.createImageBitmap(x1,x2,x3,x4,x5),
      TJ: (x0,x1,x2) => x0.setRequestHeader(x1,x2),
      TK: (x0,x1) => { x0.disabled = x1 },
      TL: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      TM: (x0,x1) => { x0.innerHTML = x1 },
      TN: x0 => x0.latitude,
      TO: (x0,x1) => x0.createScriptURL(x1),
      U: (string, times) => string.repeat(times),
      UB: x0 => new Float64Array(x0),
      UC: x0 => x0.remove(),
      UD: Date.now,
      UE: x0 => new window.FinalizationRegistry(x0),
      UF: x0 => x0.button,
      UG: () => new TextDecoder(),
      UH: (x0,x1) => { x0.name = x1 },
      UI: (x0,x1) => x0.createImageBitmap(x1),
      UJ: (x0,x1) => { x0.responseType = x1 },
      UK: (x0,x1) => { x0.scrollLeft = x1 },
      UL: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      UM: x0 => x0.innerHTML,
      UN: () => globalThis.firebase_firestore.GeoPoint,
      UO: (x0,x1,x2) => x0.createScript(x1,x2),
      V: o => o,
      VB: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const getValue = dartInstance.exports.$wasmF64ArrayGet;
        for (let i = 0; i < length; i++) {
          jsArray[jsArrayOffset + i] = getValue(wasmArray, wasmArrayOffset + i);
        }
      },
      VC: (x0,x1) => x0.appendChild(x1),
      VD: (x0,x1) => x0.contains(x1),
      VE: (x0,x1) => x0.unregister(x1),
      VF: (x0,x1) => x0.prepend(x1),
      VG: (map, o, v) => map.set(o, v),
      VH: (x0,x1) => { x0.placeholder = x1 },
      VI: x0 => new Blob(x0),
      VJ: () => new XMLHttpRequest(),
      VK: (x0,x1) => { x0.spellcheck = x1 },
      VL: (x0,x1) => { x0.onerror = x1 },
      VM: (x0,x1) => { x0.src = x1 },
      VN: (x0,x1) => x0.data(x1),
      VO: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      W: o => {
        if (o === undefined || o === null) return 0;
        if (typeof o === 'boolean') return 1;
        return 2;
      },
      WB: x0 => new ArrayBuffer(x0),
      WC: (x0,x1) => x0.append(x1),
      WD: (decoder, codeUnits) => decoder.decode(codeUnits),
      WE: x0 => x0.preventDefault(),
      WF: x0 => x0.parentElement,
      WG: (map, o) => map.get(o),
      WH: (x0,x1) => { x0.scrollTop = x1 },
      WI: x0 => x0.close(),
      WJ: () => {
        // On browsers return `globalThis.location.href`
        if (globalThis.location != null) {
          return globalThis.location.href;
        }
        return null;
      },
      WK: (x0,x1) => { x0.disabled = x1 },
      WL: (x0,x1) => { x0.oncancel = x1 },
      WM: (x0,x1) => { x0.async = x1 },
      WN: x0 => x0.nanoseconds,
      WO: (o, p) => delete o[p],
      X: x0 => x0.dotAll,
      XB: (x0,x1,x2) => new Uint8Array(x0,x1,x2),
      XC: (x0,x1,x2,x3) => x0.setProperty(x1,x2,x3),
      XD: () => new TextDecoder("utf-8", {fatal: true}),
      XE: x0 => x0.parent,
      XF: x0 => x0.innerHeight,
      XG: () => new WeakMap(),
      XH: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      XI: x0 => x0.naturalHeight,
      XJ: x0 => x0.abort(),
      XK: x0 => x0.baseURI,
      XL: (x0,x1) => { x0.onchange = x1 },
      XM: (x0,x1) => { x0.href = x1 },
      XN: x0 => x0.seconds,
      XO: (o, p, v) => o[p] = v,
      Y: x0 => x0.unicode,
      YB: (x0,x1,x2) => new DataView(x0,x1,x2),
      YC: x0 => x0.style,
      YD: () => new TextDecoder("utf-8", {fatal: false}),
      YE: x0 => x0.timeStamp,
      YF: x0 => x0.innerWidth,
      YG: x0 => x0.debugSkipFontRetryDelay,
      YH: (x0,x1,x2) => x0.setSelectionRange(x1,x2),
      YI: x0 => x0.naturalWidth,
      YJ: () => {
        return typeof process != "undefined" &&
               Object.prototype.toString.call(process) == "[object process]" &&
               process.platform == "win32"
      },
      YK: x0 => x0.canvasKitMaximumSurfaces,
      YL: x0 => x0.type,
      YM: (x0,x1) => x0.getContext(x1),
      YN: () => globalThis.firebase_firestore.Timestamp,
      YO: (x0,x1) => { x0.text = x1 },
      Z: x0 => x0.ignoreCase,
      ZB: (o, p) => o[p],
      ZC: x0 => x0.debugShowSemanticsNodes,
      ZD: (a, i, v) => a[i] = v,
      ZE: (x0,x1) => x0.hasAttribute(x1),
      ZF: x0 => x0.height,
      ZG: x0 => x0.status,
      ZH: s => {
        if (/[[\]{}()*+?.\\^$|]/.test(s)) {
            s = s.replace(/[[\]{}()*+?.\\^$|]/g, '\\$&');
        }
        return s;
      },
      ZI: (x0,x1) => { x0.src = x1 },
      ZJ: x0 => globalThis.invoicePrinter.downloadInvoicePDF(x0),
      ZK: x0 => x0.nextSibling,
      ZL: x0 => x0.lastModified,
      ZM: (x0,x1,x2,x3,x4) => x0.clearRect(x1,x2,x3,x4),
      ZN: () => globalThis.firebase_firestore.DocumentReference,
      ZO: x0 => x0.head,
      a: x0 => x0.multiline,
      aB: (o) => new DataView(o.buffer, o.byteOffset, o.byteLength),
      aC: (x0,x1) => x0.warn(x1),
      aD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI8ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      aE: x0 => x0.type,
      aF: x0 => x0.width,
      aG: (x0,x1,x2) => x0.set(x1,x2),
      aH: x0 => x0.keyCode,
      aI: x0 => x0.displayHeight,
      aJ: o => o.byteLength,
      aK: (x0,x1) => x0.debug(x1),
      aL: x0 => x0.size,
      aM: (x0,x1,x2,x3,x4,x5) => x0.drawImage(x1,x2,x3,x4,x5),
      aN: x0 => x0.path,
      aO: (x0,x1) => { x0.text = x1 },
      b: (exn) => {
        if (exn instanceof Error) {
          return exn.stack;
        } else {
          return null;
        }
      },
      bB: Function.prototype.call.bind(Object.getOwnPropertyDescriptor(DataView.prototype, 'byteLength').get),
      bC: x0 => x0.console,
      bD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI16ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      bE: (x0,x1) => x0.getModifierState(x1),
      bF: x0 => x0.clientHeight,
      bG: x0 => x0.arrayBuffer(),
      bH: (x0,x1) => x0.scrollIntoView(x1),
      bI: x0 => x0.displayWidth,
      bJ: () => new FileReader(),
      bK: x0 => x0.hostElement,
      bL: x0 => x0.name,
      bM: x0 => x0.close(),
      bN: x0 => x0.ref,
      bO: x0 => x0.trustedTypes,
      c: (c) =>
      queueMicrotask(() => dartInstance.exports.$invokeCallback(c)),
      cB: o => o.byteOffset,
      cC: () => globalThis.window,
      cD: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmI32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      cE: x0 => x0.buttons,
      cF: x0 => x0.clientWidth,
      cG: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof ArrayBuffer) return 1;
        if (globalThis.SharedArrayBuffer !== undefined &&
            o instanceof SharedArrayBuffer) {
          return 2;
        }
        return 3;
      },
      cH: x0 => x0.multiViewEnabled,
      cI: x0 => x0.duration,
      cJ: (x0,x1) => x0.readAsArrayBuffer(x1),
      cK: x0 => x0.location,
      cL: (x0,x1) => x0.item(x1),
      cM: (x0,x1,x2) => x0.toDataURL(x1,x2),
      cN: x0 => x0.doc,
      cO: () => globalThis.console,
      d: (x0,x1) => x0.didCreateEngineInitializer(x1),
      dB: o => o.buffer,
      dC: (o, c) => o instanceof c,
      dD: (s) => +s,
      dE: x0 => x0.ctrlKey,
      dF: x0 => x0.isConnected,
      dG: (x0,x1) => x0.fetch(x1),
      dH: (x0,x1) => x0.replaceWith(x1),
      dI: (x0,x1) => ({frameIndex: x0,completeFramesOnly: x1}),
      dJ: x0 => x0.result,
      dK: (x0,x1) => x0.getModifierState(x1),
      dL: x0 => x0.length,
      dM: (x0,x1) => { x0.height = x1 },
      dN: x0 => x0.newIndex,
      dO: x0 => x0.trustedTypes,
      e: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      eB: Function.prototype.call.bind(DataView.prototype.getUint8),
      eC: (x0,x1) => x0[x1],
      eD: s => {
        if (!/^\s*[+-]?(?:Infinity|NaN|(?:\.\d+|\d+(?:\.\d*)?)(?:[eE][+-]?\d+)?)\s*$/.test(s)) {
          return NaN;
        }
        return parseFloat(s);
      },
      eE: x0 => x0.getBoundingClientRect(),
      eF: x0 => x0.head,
      eG: x0 => x0.fontFallbackBaseUrl,
      eH: (x0,x1) => { x0.className = x1 },
      eI: (x0,x1) => x0.decode(x1),
      eJ: x0 => x0.send(),
      eK: x0 => x0.metaKey,
      eL: x0 => x0.files,
      eM: (x0,x1) => { x0.width = x1 },
      eN: x0 => x0.oldIndex,
      eO: (x0,x1) => { x0.crossOrigin = x1 },
      f: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      fB: (b, o) => new DataView(b, o),
      fC: x0 => x0.length,
      fD: s => s.trim(),
      fE: x0 => x0.y,
      fF: (x0,x1) => { x0.content = x1 },
      fG: (handle) => clearInterval(handle),
      fH: (x0,x1) => { x0.tabIndex = x1 },
      fI: x0 => x0.image,
      fJ: x0 => x0.type,
      fK: x0 => x0.altKey,
      fL: x0 => x0.target,
      fM: x0 => x0.height,
      fN: x0 => x0.type,
      fO: (x0,x1) => { x0.type = x1 },
      g: (x0,x1) => ({initializeEngine: x0,autoStart: x1}),
      gB: (b, o, l) => new DataView(b, o, l),
      gC: (string, token) => string.split(token),
      gD: x0 => x0.classList,
      gE: x0 => x0.x,
      gF: (x0,x1) => { x0.name = x1 },
      gG: (ms, c) =>
      setInterval(() => dartInstance.exports.$invokeCallback(c), ms),
      gH: (x0,x1) => { x0.action = x1 },
      gI: x0 => x0.close(),
      gJ: x0 => x0.vendor,
      gK: x0 => x0.ctrlKey,
      gL: (x0,x1) => x0.replaceChildren(x1),
      gM: x0 => x0.width,
      gN: x0 => x0.docChanges(),
      gO: x0 => x0.href,
      h: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      hB: Function.prototype.call.bind(DataView.prototype.getFloat64),
      hC: o => o instanceof Array,
      hD: x0 => x0.relatedTarget,
      hE: x0 => x0.top,
      hF: (x0,x1) => x0.removeChild(x1),
      hG: () => Date.now(),
      hH: (x0,x1) => { x0.method = x1 },
      hI: (x0,x1,x2,x3,x4) => ({type: x0,data: x1,premultiplyAlpha: x2,colorSpaceConversion: x3,preferAnimation: x4}),
      hJ: x0 => x0.navigator,
      hK: x0 => x0.isComposing,
      hL: (x0,x1,x2) => x0.setAttribute(x1,x2),
      hM: x0 => new Blob(x0),
      hN: x0 => x0.docs,
      hO: x0 => x0.location,
      i: x0 => new Promise(x0),
      iB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float64Array) return 1;
        return 2;
      },
      iC: (a, i) => a[i],
      iD: x0 => x0.hasFocus(),
      iE: x0 => x0.left,
      iF: x0 => x0.firstChild,
      iG: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF32ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      iH: (x0,x1) => { x0.noValidate = x1 },
      iI: x0 => new window.ImageDecoder(x0),
      iJ: () => globalThis.window,
      iK: x0 => x0.code,
      iL: (x0,x1) => { x0.accept = x1 },
      iM: (x0,x1) => x0.createImageBitmap(x1),
      iN: x0 => globalThis.firebase_firestore.getDocs(x0),
      iO: x0 => x0.extraAssets,
      j: (x0,x1,x2) => x0.call(x1,x2),
      jB: Function.prototype.call.bind(DataView.prototype.setFloat64),
      jC: a => a.length,
      jD: x0 => x0.shiftKey,
      jE: x0 => x0.scrollTop,
      jF: x0 => x0.viewConstraints,
      jG: (jsArray, jsArrayOffset, wasmArray, wasmArrayOffset, length) => {
        const setValue = dartInstance.exports.$wasmF64ArraySet;
        for (let i = 0; i < length; i++) {
          setValue(wasmArray, wasmArrayOffset + i, jsArray[jsArrayOffset + i]);
        }
      },
      jH: x0 => x0.click(),
      jI: x0 => x0.name,
      jJ: x0 => globalThis.URL.createObjectURL(x0),
      jK: x0 => x0.repeat,
      jL: (x0,x1) => { x0.multiple = x1 },
      jM: x0 => x0.message,
      jN: x0 => globalThis.firebase_firestore.getDocsFromServer(x0),
      jO: x0 => x0.fontManifest,
      k: (constructor, args) => {
        const factoryFunction = constructor.bind.apply(
            constructor, [null, ...args]);
        return new factoryFunction();
      },
      kB: (t, s) => t.set(s),
      kC: (x0,x1) => x0.test(x1),
      kD: x0 => x0.body,
      kE: x0 => x0.offsetTop,
      kF: x0 => x0.hostElement,
      kG: (x0,x1,x2,x3) => x0.pushState(x1,x2,x3),
      kH: (x0,x1) => x0.getElementsByClassName(x1),
      kI: x0 => x0.repetitionCount,
      kJ: x0 => ({type: x0}),
      kK: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      kL: (x0,x1) => { x0.type = x1 },
      kM: x0 => x0.code,
      kN: x0 => globalThis.firebase_firestore.getDocsFromCache(x0),
      kO: x0 => x0.assetManifest,
      l: x0 => new Array(x0),
      lB: Function.prototype.call.bind(DataView.prototype.setFloat32),
      lC: x0 => x0.userAgent,
      lD: x0 => x0.visibilityState,
      lE: x0 => x0.scrollLeft,
      lF: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      lG: x0 => x0.history,
      lH: (x0,x1) => x0.dispatchEvent(x1),
      lI: x0 => x0.frameCount,
      lJ: (x0,x1) => new Blob(x0,x1),
      lK: (x0,x1) => ({files: x0,text: x1}),
      lL: x0 => x0.destroy(),
      lM: (x0,x1) => globalThis.firebase_firestore.setDoc(x0,x1),
      lN: x0 => x0.source,
      lO: x0 => x0.buildConfig,
      m: o => [o],
      mB: Function.prototype.call.bind(DataView.prototype.getFloat32),
      mC: x0 => x0.navigator,
      mD: (x0,x1,x2) => x0.removeEventListener(x1,x2),
      mE: x0 => x0.offsetLeft,
      mF: x0 => ({runApp: x0}),
      mG: (x0,x1,x2,x3) => x0.replaceState(x1,x2,x3),
      mH: (x0,x1) => x0.createEvent(x1),
      mI: x0 => x0.selectedTrack,
      mJ: (x0,x1,x2,x3) => x0.putImageData(x1,x2,x3),
      mK: x0 => ({files: x0}),
      mL: (x0,x1) => x0.getData(x1),
      mM: x0 => globalThis.firebase_firestore.Timestamp.fromMillis(x0),
      mN: x0 => ({source: x0}),
      mO: x0 => x0.length,
      n: (o0, o1) => [o0, o1],
      nB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Float32Array) return 1;
        return 2;
      },
      nC: Function.prototype.call.bind(String.prototype.toLowerCase),
      nD: x0 => x0.disconnect(),
      nE: x0 => x0.offsetParent,
      nF: Function.prototype.call.bind(DataView.prototype.getBigInt64),
      nG: o => {
        const proto = Object.getPrototypeOf(o);
        return proto === Object.prototype || proto === null;
      },
      nH: (x0,x1,x2,x3) => x0.initEvent(x1,x2,x3),
      nI: x0 => x0.completed,
      nJ: x0 => x0.arrayBuffer(),
      nK: (x0,x1) => x0.canShare(x1),
      nL: (x0,x1,x2,x3,x4) => ({width: x0,height: x1,fillColor: x2,imageSmoothingEnabled: x3,imageSmoothingQuality: x4}),
      nM: (wasmFunction,f) => finalizeWrapper(f, function() { return wasmFunction(f,arguments.length) }),
      nN: (x0,x1,x2) => globalThis.firebase_firestore.where(x0,x1,x2),
      nO: x0 => x0.getReader(),
      o: (o0, o1, o2) => [o0, o1, o2],
      oB: Function.prototype.call.bind(DataView.prototype.getUint32),
      oC: Object.is,
      oD: x0 => new Intl.Locale(x0),
      oE: x0 => x0.offsetY,
      oF: Function.prototype.call.bind(DataView.prototype.setBigInt64),
      oG: o => Object.keys(o),
      oH: x0 => x0.readText(),
      oI: x0 => x0.ready,
      oJ: (x0,x1) => x0.transferFromImageBitmap(x1),
      oK: (x0,x1) => x0.share(x1),
      oL: (x0,x1) => x0.getCroppedCanvas(x1),
      oM: x0 => new firebase_firestore.FieldPath(x0),
      oN: (x0,x1) => globalThis.firebase_firestore.query(x0,x1),
      oO: x0 => x0.value,
      p: (o0, o1, o2, o3) => [o0, o1, o2, o3],
      pB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint32Array) return 1;
        return 2;
      },
      pC: x0 => x0.vendor,
      pD: x0 => x0.region,
      pE: x0 => x0.offsetX,
      pF: (o, start, length) => new BigInt64Array(o.buffer, o.byteOffset + start, length),
      pG: x0 => x0.state,
      pH: x0 => x0.clipboard,
      pI: x0 => x0.tracks,
      pJ: x0 => x0.rasterEndMilliseconds,
      pK: x0 => x0.message,
      pL: x0 => x0.arrayBuffer(),
      pM: (x0,x1) => new firebase_firestore.FieldPath(x0,x1),
      pN: () => globalThis.firebase_firestore.and,
      pO: x0 => x0.done,
      q: (x0,x1,x2) => { x0[x1] = x2 },
      qB: Function.prototype.call.bind(DataView.prototype.getInt32),
      qC: (x0,x1) => x0.createTextNode(x1),
      qD: x0 => x0.script,
      qE: (o, p, r) => o.replace(p, () => r),
      qF: () => typeof dartUseDateNowForTicks !== "undefined",
      qG: x0 => x0.state,
      qH: (x0,x1) => x0.writeText(x1),
      qI: () => globalThis.window.ImageDecoder,
      qJ: x0 => x0.rasterStartMilliseconds,
      qK: x0 => x0.name,
      qL: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      qM: (x0,x1,x2) => new firebase_firestore.FieldPath(x0,x1,x2),
      qN: () => globalThis.firebase_firestore.or,
      qO: x0 => x0.read(),
      r: (o, p) => o[p],
      rB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Int32Array) return 1;
        return 2;
      },
      rC: (x0,x1) => { x0.id = x1 },
      rD: x0 => x0.language,
      rE: (o, p, r) => o.replaceAll(p, () => r),
      rF: () => Date.now(),
      rG: (x0,x1) => x0.go(x1),
      rH: x0 => x0.unlock(),
      rI: (o, p) => p in o,
      rJ: x0 => x0.imageBitmaps,
      rK: (x0,x1) => x0.createElement(x1),
      rL: (x0,x1,x2,x3) => x0.toBlob(x1,x2,x3),
      rM: (x0,x1,x2,x3) => new firebase_firestore.FieldPath(x0,x1,x2,x3),
      rN: x0 => globalThis.firebase_firestore.limitToLast(x0),
      rO: x0 => x0.body,
      s: () => globalThis,
      sB: o => o instanceof Uint16Array,
      sC: (x0,x1) => { x0.nonce = x1 },
      sD: x0 => x0.languages,
      sE: x0 => x0.deltaMode,
      sF: () => 1000 * performance.now(),
      sG: x0 => x0.hash,
      sH: (x0,x1) => x0.lock(x1),
      sI: x0 => x0.groups,
      sJ: (x0,x1) => { x0.height = x1 },
      sK: x0 => x0.click(),
      sL: x0 => x0.height,
      sM: (x0,x1,x2,x3,x4) => new firebase_firestore.FieldPath(x0,x1,x2,x3,x4),
      sN: x0 => globalThis.firebase_firestore.limit(x0),
      sO: x0 => x0.assetBase,
      t: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      tB: Function.prototype.call.bind(DataView.prototype.getUint16),
      tC: x0 => x0.nonce,
      tD: (x0,x1) => x0.observe(x1),
      tE: x0 => x0.deltaY,
      tF: (x0,x1) => x0.requestAnimationFrame(x1),
      tG: x0 => x0.location,
      tH: x0 => x0.orientation,
      tI: (x0,x1) => x0.getRandomValues(x1),
      tJ: (x0,x1) => { x0.width = x1 },
      tK: x0 => x0.remove(),
      tL: x0 => x0.width,
      tM: (x0,x1,x2,x3,x4,x5) => new firebase_firestore.FieldPath(x0,x1,x2,x3,x4,x5),
      tN: () => globalThis.firebase_firestore.endBefore,
      tO: x0 => x0.loader,
      u: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      uB: o => o instanceof Int16Array,
      uC: () => globalThis.window.flutterConfiguration,
      uD: (wasmFunction,f) => finalizeWrapper(f, function(x0,x1) { return wasmFunction(f,arguments.length,x0,x1) }),
      uE: x0 => x0.deltaX,
      uF: (wasmFunction,f) => finalizeWrapper(f, function(x0) { return wasmFunction(f,arguments.length,x0) }),
      uG: x0 => x0.search,
      uH: (x0,x1) => x0.querySelector(x1),
      uI: () => globalThis.crypto,
      uJ: x0 => x0.convertToBlob(),
      uK: (o, a) => o + a,
      uL: (x0,x1) => new Cropper(x0,x1),
      uM: (x0,x1,x2,x3,x4,x5,x6) => new firebase_firestore.FieldPath(x0,x1,x2,x3,x4,x5,x6),
      uN: () => globalThis.firebase_firestore.endAt,
      uO: () => globalThis._flutter,
      v: (x0,x1) => ({addView: x0,removeView: x1}),
      vB: Function.prototype.call.bind(DataView.prototype.getInt16),
      vC: (x0,x1) => x0.attachShadow(x1),
      vD: x0 => new ResizeObserver(x0),
      vE: x0 => x0.wheelDeltaY,
      vF: x0 => x0.now(),
      vG: x0 => x0.pathname,
      vH: (x0,x1) => { x0.title = x1 },
      vI: l => new DataView(new ArrayBuffer(l)),
      vJ: (x0,x1,x2) => new ImageData(x0,x1,x2),
      vK: x0 => x0.children,
      vL: x0 => x0.naturalWidth,
      vM: (x0,x1,x2,x3,x4,x5,x6,x7) => new firebase_firestore.FieldPath(x0,x1,x2,x3,x4,x5,x6,x7),
      vN: () => globalThis.firebase_firestore.startAfter,
      w: (l, r) => l === r,
      wB: o => o instanceof Uint8ClampedArray,
      wC: (x0,x1) => x0.createElement(x1),
      wD: (x0,x1) => x0.getPropertyValue(x1),
      wE: x0 => x0.wheelDeltaX,
      wF: x0 => x0.performance,
      wG: (x0,x1) => x0.querySelectorAll(x1),
      wH: (x0,x1) => x0.vibrate(x1),
      wI: () => new XMLHttpRequest(),
      wJ: (x0,x1) => x0.getContext(x1),
      wK: x0 => x0.body,
      wL: x0 => x0.getCanvasData(),
      wM: (x0,x1,x2,x3,x4,x5,x6,x7,x8) => new firebase_firestore.FieldPath(x0,x1,x2,x3,x4,x5,x6,x7,x8),
      wN: () => globalThis.firebase_firestore.startAt,
      x: x0 => x0.random(),
      xB: o => {
        if (o === null || o === undefined) return 0;
        if (o instanceof Uint8Array) return 1;
        return 2;
      },
      xC: x0 => x0.scale,
      xD: x0 => globalThis.parseFloat(x0),
      xE: x0 => x0.bottom,
      xF: x0 => new Uint8Array(x0),
      xG: (d, digits) => d.toFixed(digits),
      xH: x0 => x0.content,
      xI: (x0,x1,x2,x3) => x0.open(x1,x2,x3),
      xJ: (x0,x1) => new OffscreenCanvas(x0,x1),
      xK: (x0,x1) => { x0.download = x1 },
      xL: x0 => x0.width,
      xM: (x0,x1,x2,x3,x4,x5,x6,x7,x8,x9) => new firebase_firestore.FieldPath(x0,x1,x2,x3,x4,x5,x6,x7,x8,x9),
      xN: (x0,x1) => globalThis.firebase_firestore.orderBy(x0,x1),
      y: () => globalThis.Math,
      yB: Function.prototype.call.bind(DataView.prototype.setInt32),
      yC: x0 => x0.visualViewport,
      yD: (x0,x1) => x0.getComputedStyle(x1),
      yE: x0 => x0.right,
      yF: (x0,x1,x2) => x0.slice(x1,x2),
      yG: x0 => x0.maxHeight,
      yH: x0 => x0.document,
      yI: (x0,x1,x2) => x0.setRequestHeader(x1,x2),
      yJ: x0 => x0.allocationSize(),
      yK: (x0,x1) => { x0.display = x1 },
      yL: (x0,x1,x2,x3,x4,x5,x6,x7,x8,x9,x10,x11,x12,x13,x14,x15,x16,x17,x18,x19,x20,x21,x22,x23,x24) => ({aspectRatio: x0,background: x1,center: x2,checkCrossOrigin: x3,checkOrientation: x4,cropBoxMovable: x5,cropBoxResizable: x6,dragMode: x7,guides: x8,highlight: x9,initialAspectRatio: x10,minContainerHeight: x11,minContainerWidth: x12,minCropBoxHeight: x13,minCropBoxWidth: x14,modal: x15,movable: x16,rotatable: x17,scalable: x18,toggleDragModeOnDblclick: x19,viewMode: x20,wheelZoomRatio: x21,zoomOnTouch: x22,zoomOnWheel: x23,zoomable: x24}),
      yM: () => globalThis.firebase_firestore.documentId(),
      yN: x0 => globalThis.firebase_firestore.doc(x0),
      z: (x0,x1,x2,x3) => x0.addEventListener(x1,x2,x3),
      zB: Function.prototype.call.bind(DataView.prototype.setUint32),
      zC: x0 => x0.devicePixelRatio,
      zD: x0 => x0.documentElement,
      zE: x0 => x0.clientY,
      zF: (x0,x1) => x0.decode(x1),
      zG: x0 => x0.maxWidth,
      zH: (a, i) => a.splice(i, 1),
      zI: (x0,x1) => x0.send(x1),
      zJ: (x0,x1) => x0.copyTo(x1),
      zK: x0 => x0.style,
      zL: (x0,x1) => { x0.draggable = x1 },
      zM: (x0,x1) => new firebase_firestore.GeoPoint(x0,x1),
      zN: (x0,x1) => globalThis.firebase_firestore.collection(x0,x1),

    };

    const baseImports = {
      _: dart2wasm,
      Math: Math,
      Date: Date,
      Object: Object,
      Array: Array,
      Reflect: Reflect,
      WebAssembly: {
        JSTag: WebAssembly.JSTag,
      },
      "": new Proxy({}, { get(_, prop) { return prop; } }),

    };

    

    dartInstance = await WebAssembly.instantiate(this.module, {
      ...baseImports,
      ...additionalImports,
      
    });

    return new InstantiatedApp(this, dartInstance);
  }
}

class InstantiatedApp {
  constructor(compiledApp, instantiatedModule) {
    this.compiledApp = compiledApp;
    this.instantiatedModule = instantiatedModule;
  }

  // Call the main function with the given arguments.
  invokeMain(...args) {
    this.instantiatedModule.exports.$invokeMain(args);
  }
}
