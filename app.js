const EXAMPLE = `ADDI x5, x0, 10
ADDI x6, x0, 20
ADD  x7, x5, x6
SUB  x8, x6, x5
ADDI x9, x7, -5`;

const codeEl = document.getElementById("code");
const registerGrid = document.getElementById("registerGrid");
const consoleEl = document.getElementById("console");
const statusEl = document.getElementById("status");
const pcEl = document.getElementById("pcValue");
const executedEl = document.getElementById("executedValue");
const lineNumbers = document.getElementById("lineNumbers");
let regs = new Array(32).fill(0);
let instructions = [];
let pc = 0;
let changed = new Set();
let hasRun = false;

const $ = id => document.getElementById(id);
const signed32 = n => n | 0;
const regName = n => `x${n}`;

function parseProgram(source) {
  const lines = source.split(/\r?\n/);
  const parsed = [];
  lines.forEach((raw, index) => {
    const clean = raw.replace(/#.*/, "").trim();
    if (!clean) return;
    const match = clean.match(/^(ADD|ADDI|SUB)\s+(x(?:[0-9]|[12][0-9]|3[01]))\s*,\s*(x(?:[0-9]|[12][0-9]|3[01]))\s*,\s*(x(?:[0-9]|[12][0-9]|3[01])|[-+]?\d+)$/i);
    if (!match) throw new Error(`Line ${index + 1}: Invalid instruction. Use ADD, ADDI, or SUB with x0–x31 registers.`);
    const op = match[1].toUpperCase();
    const rd = Number(match[2].slice(1));
    const rs1 = Number(match[3].slice(1));
    let rs2 = null, imm = null;
    if (op === "ADDI") {
      if (/^x/i.test(match[4])) throw new Error(`Line ${index + 1}: ADDI needs an immediate number as its third operand.`);
      imm = Number(match[4]);
      if (!Number.isInteger(imm) || imm < -2048 || imm > 2047) throw new Error(`Line ${index + 1}: ADDI immediate must be between -2048 and 2047.`);
    } else {
      if (!/^x/i.test(match[4])) throw new Error(`Line ${index + 1}: ${op} needs a source register as its third operand.`);
      rs2 = Number(match[4].slice(1));
    }
    parsed.push({op, rd, rs1, rs2, imm, line: index + 1, source: clean});
  });
  if (!parsed.length) throw new Error("Enter at least one valid instruction.");
  return parsed;
}

function renderRegisters() {
  registerGrid.innerHTML = "";
  regs.forEach((value, i) => {
    const div = document.createElement("div");
    div.className = `reg ${i === 0 ? "zero" : ""} ${changed.has(i) ? "changed" : ""}`;
    div.innerHTML = `<span class="reg-name">${regName(i)}</span><span class="reg-value">${value}</span>`;
    registerGrid.appendChild(div);
  });
  pcEl.textContent = pc;
  executedEl.innerHTML = `${pc} <small>/ ${instructions.length}</small>`;
}

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
}

function addLog(html, error = false) {
  if (consoleEl.querySelector(".console-muted")) consoleEl.innerHTML = "";
  const div = document.createElement("div");
  div.className = `log-line ${error ? "error" : ""}`;
  div.innerHTML = html;
  consoleEl.appendChild(div);
  consoleEl.scrollTop = consoleEl.scrollHeight;
}

function updateBreakdown(inst, before, result) {
  const isI = inst.op === "ADDI";
  $("selectedInstruction").textContent = inst.source;
  $("formatTag").textContent = isI ? "I-TYPE" : "R-TYPE";
  const fields = [
    ["OPCODE", isI ? "0010011" : "0110011", "Instruction family"],
    ["DESTINATION (rd)", `x${inst.rd}`, "Result register"],
    ["SOURCE 1 (rs1)", `x${inst.rs1}`, `Value before: ${before[inst.rs1]}`],
    [isI ? "IMMEDIATE" : "SOURCE 2 (rs2)", isI ? inst.imm : `x${inst.rs2}`, isI ? "Signed 12-bit constant" : `Value before: ${before[inst.rs2]}`]
  ];
  $("fieldGrid").innerHTML = fields.map(f => `<div class="field"><span>${f[0]}</span><b>${f[1]}</b><small>${f[2]}</small></div>`).join("");
  const operation = inst.op === "ADD" ? `${before[inst.rs1]} + ${before[inst.rs2]}` :
    inst.op === "SUB" ? `${before[inst.rs1]} − ${before[inst.rs2]}` : `${before[inst.rs1]} + (${inst.imm})`;
  $("explanation").textContent = `${inst.op} calculates ${operation} = ${result}. The result is written to x${inst.rd}.`;
}

function prepare() {
  instructions = parseProgram(codeEl.value);
  pc = 0; regs = new Array(32).fill(0); changed = new Set(); hasRun = true;
  renderRegisters();
  $("instructionCount").textContent = `${instructions.length} instruction${instructions.length === 1 ? "" : "s"}`;
  consoleEl.innerHTML = "";
  $("selectedInstruction").textContent = "Program loaded. Select Step or Run.";
  $("formatTag").textContent = "READY";
  $("fieldGrid").innerHTML = `
    <div class="field"><span>OPCODE</span><b>—</b><small>Instruction type</small></div>
    <div class="field"><span>DESTINATION (rd)</span><b>—</b><small>Result register</small></div>
    <div class="field"><span>SOURCE 1 (rs1)</span><b>—</b><small>First input</small></div>
    <div class="field"><span>SOURCE 2 / IMM</span><b>—</b><small>Second input</small></div>`;
  $("explanation").textContent = "Step through an instruction to see its opcode, operands, and result.";
  setStatus("Program loaded successfully. Ready to execute.", "success");
}

function step() {
  if (!hasRun || pc === 0 && instructions.length === 0) prepare();
  if (pc >= instructions.length) { setStatus("Program completed. Reset to run it again.", "success"); return; }
  const inst = instructions[pc];
  const before = regs.slice();
  const a = regs[inst.rs1];
  const b = inst.op === "ADDI" ? inst.imm : regs[inst.rs2];
  const result = signed32(inst.op === "SUB" ? a - b : a + b);
  if (inst.rd !== 0) {
    regs[inst.rd] = result;
    changed.add(inst.rd);
  }
  regs[0] = 0;
  updateBreakdown(inst, before, result);
  addLog(`<b>${String(pc + 1).padStart(2, "0")}.</b> ${inst.source} <span class="result">→ x${inst.rd} = ${inst.rd === 0 ? 0 : result}</span>`);
  pc++;
  renderRegisters();
  setStatus(`Executed instruction ${pc} of ${instructions.length}.`, pc === instructions.length ? "success" : "");
  if (pc === instructions.length) addLog(`<b>✓ Program complete.</b> All ${instructions.length} instructions executed.`);
}

function runAll() {
  try {
    prepare();
    while (pc < instructions.length) step();
  } catch (err) {
    setStatus(err.message, "error");
    addLog(err.message, true);
  }
}

function reset() {
  try {
    instructions = parseProgram(codeEl.value);
    pc = 0; regs = new Array(32).fill(0); changed = new Set(); hasRun = true;
    renderRegisters();
    consoleEl.innerHTML = '<div class="console-muted">Program reset. No instructions executed.</div>';
    $("selectedInstruction").textContent = "Select Step or Run to inspect an instruction.";
    $("formatTag").textContent = "WAITING";
    $("fieldGrid").innerHTML = `<div class="field"><span>OPCODE</span><b>—</b><small>Instruction type</small></div><div class="field"><span>DESTINATION (rd)</span><b>—</b><small>Result register</small></div><div class="field"><span>SOURCE 1 (rs1)</span><b>—</b><small>First input</small></div><div class="field"><span>SOURCE 2 / IMM</span><b>—</b><small>Second input</small></div>`;
    $("explanation").textContent = "The breakdown will show the fields used by the current instruction.";
    setStatus("Registers and program counter reset to zero.");
  } catch (err) { setStatus(err.message, "error"); }
}

$("runBtn").addEventListener("click", runAll);
$("stepBtn").addEventListener("click", () => {
  try {
    if (!hasRun) prepare();
    step();
  } catch (err) { setStatus(err.message, "error"); addLog(err.message, true); }
});
$("resetBtn").addEventListener("click", reset);
$("loadExample").addEventListener("click", () => { codeEl.value = EXAMPLE; updateEditor(); reset(); });
$("clearLog").addEventListener("click", () => { consoleEl.innerHTML = '<div class="console-muted">Console cleared.</div>'; });
function updateEditor() {
  const count = codeEl.value.split(/\r?\n/).filter(l => l.replace(/#.*/, "").trim()).length;
  $("instructionCount").textContent = `${count} instruction${count === 1 ? "" : "s"}`;
  lineNumbers.innerHTML = codeEl.value.split(/\r?\n/).map((_,i)=>i+1).join("<br>");
}
codeEl.addEventListener("input", () => { hasRun = false; updateEditor(); });
codeEl.addEventListener("keydown", e => {
  if (e.key === "Tab") {
    e.preventDefault();
    const start = codeEl.selectionStart, end = codeEl.selectionEnd;
    codeEl.setRangeText("  ", start, end, "end");
  }
});
updateEditor();
renderRegisters();
