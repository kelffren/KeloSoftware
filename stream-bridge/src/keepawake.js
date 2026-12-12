'use strict';
const { spawn } = require('node:child_process');

// «Pantalla protegida»: mientras haya una emisora en vivo, le pedimos a
// Windows que no apague la pantalla ni duerma la PC
// (SetThreadExecutionState con ES_CONTINUOUS|ES_SYSTEM_REQUIRED|
// ES_DISPLAY_REQUIRED = 0x80000003 = 2147483651, renovado cada 30 s).
// El proceso hijo es nuestro y muere al detener el último directo o cerrar
// el puente: Windows vuelve solo a su comportamiento normal. Nada de
// bucles desacoplados corriendo siempre.
const FLAGS = 2147483651;
const SCRIPT = "Add-Type -TypeDefinition 'using System;using System.Runtime.InteropServices;" +
  'public class K{[DllImport("kernel32.dll")]public static extern uint SetThreadExecutionState(uint f);}]\'; ' +
  `while($true){[K]::SetThreadExecutionState(${FLAGS}); Start-Sleep 30}`;

class KeepAwake {
  constructor({ platform = process.platform, spawnFn = spawn, enabled = true } = {}) {
    this.platform = platform;
    this.spawnFn = spawnFn;
    this.enabled = enabled !== false;
    this.proc = null;
  }
  get supported() { return this.platform === 'win32'; }
  // anyLive: ¿hay alguna emisora en vivo ahora mismo?
  sync(anyLive) {
    if (this.enabled && anyLive && this.supported && !this.proc) {
      const proc = this.spawnFn('powershell.exe',
        ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden', '-Command', SCRIPT],
        { stdio: 'ignore', windowsHide: true });
      this.proc = proc;
      proc.on('error', () => { if (this.proc === proc) this.proc = null; });
      proc.on('exit', () => { if (this.proc === proc) this.proc = null; });
    } else if ((!anyLive || !this.enabled) && this.proc) {
      this.stop();
    }
    return this.status();
  }
  setEnabled(v) {
    this.enabled = !!v;
    if (!this.enabled) this.stop();
    return this.status();
  }
  stop() {
    if (this.proc) { try { this.proc.kill(); } catch {} this.proc = null; }
  }
  status() {
    return { enabled: this.enabled, active: !!this.proc, supported: this.supported };
  }
}
module.exports = { KeepAwake, FLAGS, SCRIPT };
