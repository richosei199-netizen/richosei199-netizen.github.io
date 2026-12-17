// Ubot Python worker: runs the student's Python program with Pyodide (CPython for the web),
// off the main thread so the app stays responsive.
//
// Robot commands (forward(), distance(), say() ...) come from the ubot module (ubot.py). They call
// _ubot_bridge.call(), which posts the request to the app and BLOCKS with Atomics.wait until the
// app writes the reply into a shared buffer - so Python code reads like normal, step-by-step code.
// Stop sets the shared interrupt flag: Python raises KeyboardInterrupt at the next line.
import { loadPyodide } from '../pyodide/pyodide.mjs';

const decoder = new TextDecoder();
let pyodide = null;
let control = null; // Int32Array [state 0=waiting 1=reply ready, reply length, reply call id]
let replyBytes = null; // Uint8Array for the JSON reply
let interrupt = null; // Uint8Array, 2 = SIGINT (Stop)
let lastCallId = 0;

function replyReady(id) {
  return Atomics.load(control, 0) === 1 && Atomics.load(control, 2) === id;
}

function bridgeCall(name, argsJson, line) {
  const id = ++lastCallId;
  Atomics.store(control, 0, 0);
  postMessage({ type: 'call', id, name, args: argsJson, line });
  while (!replyReady(id)) {
    Atomics.wait(control, 0, Atomics.load(control, 0), 100);
    if (interrupt[0] !== 0 && !replyReady(id)) {
      return '{"stopped": true}';
    }
  }
  const length = Atomics.load(control, 1);
  const copy = new Uint8Array(length);
  copy.set(replyBytes.subarray(0, length));
  return decoder.decode(copy);
}

const RUNNER = `
import sys, traceback, json

def _ubot_line_of(tb):
    line = 0
    for frame in traceback.extract_tb(tb):
        if frame.filename == "<ubot-program>":
            line = frame.lineno
    return line

def _ubot_run(source):
    namespace = {"__name__": "__main__", "__builtins__": __builtins__}
    try:
        code = compile(source, "<ubot-program>", "exec")
    except SyntaxError as error:
        return json.dumps({"error": f"SyntaxError: {error.msg}", "line": error.lineno or 0, "kind": "syntax"})
    try:
        exec(code, namespace)
    except KeyboardInterrupt:
        return json.dumps({"stopped": True})
    except SystemExit:
        return json.dumps({"ok": True})
    except BaseException as error:
        line = _ubot_line_of(error.__traceback__)
        name = type(error).__name__
        message = str(error)
        text = f"{name}: {message}" if message else name
        if isinstance(error, NameError) and getattr(error, "name", None):
            import difflib, builtins
            known = list(namespace.keys()) + dir(builtins)
            close = difflib.get_close_matches(error.name, known, n=1)
            if close:
                text += f". Did you mean {close[0]}?"
            elif "from ubot import" not in source:
                text += ". Add 'from ubot import *' at the top of your program."
        return json.dumps({"error": text, "line": line, "kind": "runtime"})
    finally:
        sys.stdout.flush()
        sys.stderr.flush()
    return json.dumps({"ok": True})

def _ubot_no_input(prompt=""):
    raise RuntimeError("input() is not available in Ubot Python - use variables instead")

import builtins
builtins.input = _ubot_no_input
`;

async function init({ indexURL, ubotSource, controlBuffer, replyBuffer, interruptBuffer }) {
  control = new Int32Array(controlBuffer);
  replyBytes = new Uint8Array(replyBuffer);
  interrupt = new Uint8Array(interruptBuffer);
  pyodide = await loadPyodide({ indexURL });
  pyodide.setInterruptBuffer(interrupt);
  pyodide.setStdout({ batched: (text) => postMessage({ type: 'stdout', text }) });
  pyodide.setStderr({ batched: (text) => postMessage({ type: 'stderr', text }) });
  pyodide.registerJsModule('_ubot_bridge', { call: bridgeCall });
  pyodide.FS.mkdirTree('/home/pyodide');
  pyodide.FS.writeFile('/home/pyodide/ubot.py', ubotSource);
  pyodide.runPython(RUNNER);
  pyodide.runPython('import sys\nif "/home/pyodide" not in sys.path: sys.path.insert(0, "/home/pyodide")\nimport ubot');
  postMessage({ type: 'ready', version: pyodide.version, python: pyodide.runPython('import sys; sys.version.split()[0]') });
}

function run({ code, id }) {
  interrupt[0] = 0;
  let result;
  try {
    const runFn = pyodide.globals.get('_ubot_run');
    result = JSON.parse(runFn(code));
    runFn.destroy();
  } catch (error) {
    result = { error: String(error?.message ?? error), line: 0, kind: 'internal' };
  }
  interrupt[0] = 0;
  postMessage({ type: 'done', id, result });
}

self.onmessage = async (event) => {
  const message = event.data;
  try {
    if (message.type === 'init') await init(message);
    else if (message.type === 'run') run(message);
  } catch (error) {
    postMessage({ type: 'fatal', error: String(error?.message ?? error) });
  }
};
