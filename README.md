
# CodeLens AI

### AI-Powered Python Performance Engineering for VS Code

CodeLens AI is a VS Code extension that combines
AST-based static analysis, generative AI optimization
and empirical benchmarking to help developers identify
and understand Python performance bottlenecks.

## Features

- Python AST-based performance analysis
- Detection of nested loops, repeated computations,
  inefficient membership checks and recursion
- Heuristic performance scoring
- Inline editor diagnostics
- Gemini-powered code optimization
- Original vs optimized code comparison
- Time and space complexity explanations
- Automatic Gemini model fallback
- Secure API key storage using VS Code SecretStorage
- Controlled execution-time benchmarking
- Functional correctness testing
- Integrated visual performance dashboard

## Architecture

```mermaid
flowchart TD
    A[Python Source Code] --> B[VS Code Extension]
    B --> C[Python AST Analyzer]
    C --> D[Performance Score and Diagnostics]
    D --> E[Gemini Optimization Engine]
    E --> F[Automatic Model Fallback]
    F --> G[Code Diff and Optimization Report]
    G --> H[Developer Review]
    B --> I[Controlled Benchmark Engine]
    I --> J[Correctness Validation]
    J --> K[Execution Time Measurement]
    K --> L[Performance Dashboard]
```

## Benchmark Results

Measured locally using controlled Python implementations.

| Algorithm | Original | Optimized | Speedup |
|---|---:|---:|---:|
| Duplicate Detection | 446.0914 ms | 1.5722 ms | 283.74x |
| Fibonacci | 452.326 ms | 0.0262 ms | 17,264.35x |

- Duplicate detection runtime reduction: 99.65%
- Fibonacci runtime reduction: 99.99%
- Functional correctness tests: 14/14 passed

Methodology: Median of five execution runs after warm-up.

These results are machine and input dependent.
They represent predefined benchmark implementations,
not automatically validated AI-generated optimizations.

## Technology Stack

| Component | Technology |
|---|---|
| Extension | TypeScript, VS Code Extension API |
| Static Analysis | Python AST |
| AI Engine | Google Gemini API |
| Runtime | Node.js |
| Benchmarking | Python perf_counter_ns |
| Dashboard | VS Code Webview, HTML, CSS |
| Security | VS Code SecretStorage |

## Project Structure

```text
codelens-ai/
├── engine/
│   ├── analyzer.py
│   └── benchmark.py
├── src/
│   ├── extension.ts
│   ├── optimizer.ts
│   ├── gemini.ts
│   └── benchmark.ts
├── demo.py
├── package.json
├── tsconfig.json
└── README.md
```

## Installation

### Prerequisites

- VS Code 1.138.0 or later
- Node.js and npm
- Python 3
- Google Gemini API key for AI optimization

### Setup

```bash
npm install
npm run compile
```

On Windows PowerShell, use npm.cmd if script execution
policies prevent npm from running.

Open the project in VS Code and press F5 to launch
the Extension Development Host.

Open a Python file in the development host.

## Available Commands

Open the Command Palette using Ctrl + Shift + P.

| Command | Description |
|---|---|
| CodeLens AI: Analyze Performance | Detect performance issues |
| CodeLens AI: Set Gemini API Key | Configure AI access |
| CodeLens AI: Optimize with AI | Generate optimization suggestions |
| CodeLens AI: Run Benchmark | Open the performance dashboard |
| CodeLens AI: Clear Analysis | Clear diagnostics |

## Privacy and Security

Static analysis and demo benchmarking run locally.

AI optimization requires explicit user consent before
Python source code is transmitted to Google Gemini.

API keys are stored using VS Code SecretStorage and
are not hardcoded into the extension.

AI-generated code is not automatically executed or
applied without user approval.

## Current Limitations

- Static analysis uses heuristic performance rules.
- AI-generated code requires developer review and testing.
- Benchmarks evaluate predefined implementations.
- Functional equivalence is not guaranteed for arbitrary code.
- Gemini availability depends on API access and quotas.
- Automatic model fallback is implemented but has not
  been fully tested under simulated failure conditions.

## Future Enhancements

- Sandboxed execution of generated code
- Automated differential testing
- Memory consumption profiling
- Custom benchmark input generation
- Multi-language support
- CI/CD performance regression detection
- VS Code Marketplace publication

## Author

**Sanjith M**

Computer Science and Engineering - Artificial Intelligence
and Machine Learning

## Project Status

Functional MVP under active development.
