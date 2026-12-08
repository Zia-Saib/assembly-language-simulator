# Assembly Language Simulator

A static, browser-based learning tool for a small subset of the RISC-V RV32I instruction set.

## Features
- Execute `ADD`, `ADDI`, and `SUB`
- Run the complete program or execute one instruction at a time
- Inspect all 32 integer registers (`x0`–`x31`)
- View the program counter and execution history
- Inspect the current instruction's opcode, destination, source registers, and immediate
- Example program included

## Run locally
Open `index.html` in a modern browser. No installation, server, or backend is required.

## Deploy on Vercel
1. Extract this ZIP file.
2. Open [vercel.com](https://vercel.com/) and sign in.
3. Choose **Add New → Project**.
4. Import the GitHub repository containing these files, or use Vercel's CLI to deploy the folder.
5. For this static site, leave the framework preset as **Other**.
6. Leave Build Command and Output Directory empty (the files are served from the project root).
7. Click **Deploy**.

### Optional: deploy with Vercel CLI
Install Node.js, then run these commands from this project folder:

```bash
npm install -g vercel
vercel
```

Follow the prompts. To publish a production deployment:

```bash
vercel --prod
```

## Supported assembly syntax
```asm
ADDI x5, x0, 10
ADDI x6, x0, 20
ADD  x7, x5, x6
SUB  x8, x6, x5
ADDI x9, x7, -5
```

- Register names: `x0` through `x31`
- `ADDI` signed immediate range: -2048 through 2047
- Comments begin with `#`
- Arithmetic results are represented as signed 32-bit values
- `x0` always remains zero

## Scope and limitations
This is an educational subset simulator, not a complete RISC-V implementation. It supports only `ADD`, `ADDI`, and `SUB`; it does not assemble machine-code binary output or emulate memory, branches, or other instructions.
