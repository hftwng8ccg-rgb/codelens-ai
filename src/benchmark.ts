
import * as vscode from 'vscode';
import * as path from 'path';
import { execFile } from 'child_process';

interface BenchmarkResult {
    name: string;
    tests_passed: number;
    total_tests: number;
    correctness: boolean;
    status: string;
    original_ms: number;
    optimized_ms: number;
    speedup: number;
    runtime_reduction_percent: number;
}

export function registerBenchmark(
    context: vscode.ExtensionContext
) {

    const command = vscode.commands.registerCommand(
        'codelens-ai.benchmark',
        async () => {

            try {

                const script = path.join(
                    context.extensionPath,
                    'engine',
                    'benchmark.py'
                );

                const results =
                    await vscode.window.withProgress(
                        {
                            location:
                                vscode.ProgressLocation.Notification,
                            title: 'CodeLens AI: Running benchmarks...',
                            cancellable: false
                        },
                        async () => {

                            return new Promise<any>(
                                (resolve, reject) => {

                                    execFile(
                                        'python',
                                        ['-X', 'utf8', script],
                                        { timeout: 60000 },
                                        (error, stdout, stderr) => {

                                            if (error) {
                                                reject(
                                                    new Error(
                                                        stderr || error.message
                                                    )
                                                );
                                                return;
                                            }

                                            try {
                                                resolve(JSON.parse(stdout));
                                            } catch {
                                                reject(
                                                    new Error(
                                                        'Invalid benchmark output.'
                                                    )
                                                );
                                            }
                                        }
                                    );
                                }
                            );
                        }
                    );

                if (results.status !== 'success') {
                    throw new Error(
                        results.message ||
                        'Benchmark validation failed.'
                    );
                }

                const panel =
                    vscode.window.createWebviewPanel(
                        'codelensBenchmark',
                        'CodeLens AI Dashboard',
                        vscode.ViewColumn.One,
                        {
                            enableScripts: false
                        }
                    );

                const escapeHtml = (value: string) =>
                    value.replace(/[&<>"']/g, char => ({
                        '&': '&amp;',
                        '<': '&lt;',
                        '>': '&gt;',
                        '"': '&quot;',
                        "'": '&#39;'
                    }[char] || char));

                const cards = results.benchmarks.map(
                    (item: BenchmarkResult) => {

                        const maximum = Math.max(
                            item.original_ms,
                            item.optimized_ms,
                            0.000001
                        );

                        const originalWidth =
                            item.original_ms / maximum * 100;

                        const optimizedWidth =
                            item.optimized_ms / maximum * 100;

                        return `
                        <section class="card">

                            <h2>${escapeHtml(item.name)}</h2>

                            <div class="speedup">
                                ${item.speedup.toLocaleString()}x
                            </div>

                            <p class="muted">
                                Measured speedup
                            </p>

                            <div class="label">
                                Original execution
                                <span>${item.original_ms} ms</span>
                            </div>

                            <div class="track">
                                <div class="original"
                                    style="width:${originalWidth}%">
                                </div>
                            </div>

                            <div class="label">
                                Optimized execution
                                <span>${item.optimized_ms} ms</span>
                            </div>

                            <div class="track">
                                <div class="optimized"
                                    style="width:${optimizedWidth}%">
                                </div>
                            </div>

                            <div class="metrics">

                                <div>
                                    <small>Runtime reduction</small>
                                    <h3>
                                        ${item.runtime_reduction_percent}%
                                    </h3>
                                </div>

                                <div>
                                    <small>Correctness tests</small>
                                    <h3>
                                        ${item.tests_passed}/${item.total_tests}
                                    </h3>
                                </div>

                            </div>

                            <div class="passed">
                                ✓ Benchmark validation passed
                            </div>

                        </section>
                        `;
                    }
                ).join('');

                panel.webview.html = `
                <!DOCTYPE html>
                <html lang="en">

                <head>

                    <meta charset="UTF-8">

                    <meta http-equiv="Content-Security-Policy"
                        content="default-src 'none';
                        style-src 'unsafe-inline';">

                    <meta name="viewport"
                        content="width=device-width, initial-scale=1.0">

                    <style>

                        * {
                            box-sizing: border-box;
                        }

                        body {
                            background: #0b1120;
                            color: #f1f5f9;
                            font-family: 'Segoe UI', sans-serif;
                            padding: 30px;
                            max-width: 1200px;
                            margin: auto;
                        }

                        h1 {
                            font-size: 32px;
                            margin-bottom: 6px;
                        }

                        h2 {
                            font-size: 20px;
                            margin-top: 0;
                        }

                        .brand {
                            color: #38bdf8;
                            letter-spacing: 3px;
                            font-size: 12px;
                            font-weight: bold;
                        }

                        .muted {
                            color: #94a3b8;
                        }

                        .grid {
                            display: grid;
                            grid-template-columns:
                                repeat(auto-fit, minmax(280px, 1fr));
                            gap: 20px;
                            margin-top: 30px;
                        }

                        .card {
                            background: #111c30;
                            border: 1px solid #26354d;
                            border-radius: 16px;
                            padding: 24px;
                        }

                        .speedup {
                            font-size: 42px;
                            font-weight: bold;
                            color: #4ade80;
                        }

                        .label {
                            display: flex;
                            justify-content: space-between;
                            margin-top: 20px;
                            margin-bottom: 8px;
                            font-size: 13px;
                            gap: 10px;
                        }

                        .track {
                            height: 12px;
                            background: #243248;
                            border-radius: 8px;
                            overflow: hidden;
                        }

                        .original {
                            background: #f87171;
                            height: 100%;
                        }

                        .optimized {
                            background: #4ade80;
                            height: 100%;
                            min-width: 2px;
                        }

                        .metrics {
                            display: grid;
                            grid-template-columns: 1fr 1fr;
                            gap: 15px;
                            margin-top: 25px;
                        }

                        .metrics div {
                            background: #0b1120;
                            border-radius: 10px;
                            padding: 15px;
                        }

                        small {
                            color: #94a3b8;
                        }

                        h3 {
                            font-size: 24px;
                            color: #4ade80;
                            margin-bottom: 0;
                        }

                        .passed {
                            margin-top: 20px;
                            color: #4ade80;
                            font-size: 13px;
                        }

                        footer {
                            margin-top: 30px;
                            color: #94a3b8;
                            font-size: 12px;
                            line-height: 1.7;
                        }

                    </style>

                </head>

                <body>

                    <div class="brand">
                        CODELENS AI
                    </div>

                    <h1>Performance Dashboard</h1>

                    <p class="muted">
                        Measured execution times and
                        functional correctness validation.
                    </p>

                    <div class="grid">
                        ${cards}
                    </div>

                    <footer>
                        Method: Median of five runs after warm-up.
                        <br>
                        Mode: Controlled demo benchmark.
                        <br>
                        Results are machine and input dependent.
                        These benchmarks do not validate arbitrary
                        AI-generated code.
                    </footer>

                </body>
                </html>
                `;

            } catch (error) {

                vscode.window.showErrorMessage(
                    'CodeLens AI Benchmark: ' + String(error)
                );
            }
        }
    );

    context.subscriptions.push(command);
}
