import { registerBenchmark } from './benchmark';
import * as vscode from 'vscode';
import * as path from 'path';
import { spawn } from 'child_process';
import { registerOptimizer } from './optimizer';

interface Issue {
    line: number;
    severity: string;
    category: string;
    message: string;
    complexity: string;
    suggestion: string;
}

interface AnalysisResult {
    status: string;
    performance_score: number;
    total_issues: number;
    high_severity: number;
    medium_severity: number;
    issues: Issue[];
    message?: string;
}

export function activate(context: vscode.ExtensionContext) {

    // Register Gemini AI optimization commands
    registerOptimizer(context);
	registerBenchmark(context);

    // Create diagnostic collection
    const diagnostics =
        vscode.languages.createDiagnosticCollection('CodeLens AI');

    // Create status bar
    const statusBar = vscode.window.createStatusBarItem(
        vscode.StatusBarAlignment.Right,
        100
    );

    statusBar.text = "$(pulse) CodeLens AI";
    statusBar.tooltip = "Analyze Python code performance";
    statusBar.command = "codelens-ai.analyze";
    statusBar.show();

    // Create performance report output channel
    const output = vscode.window.createOutputChannel(
        "CodeLens AI"
    );

    // Register analysis command
    const analyze = vscode.commands.registerCommand(
        'codelens-ai.analyze',
        async () => {

            const editor = vscode.window.activeTextEditor;

            if (!editor ||
                editor.document.languageId !== 'python') {

                vscode.window.showWarningMessage(
                    "CodeLens AI: Open a Python file first."
                );

                return;
            }

            const document = editor.document;
            const version = document.version;

            const analyzerPath = path.join(
                context.extensionPath,
                'engine',
                'analyzer.py'
            );

            statusBar.text = "$(sync~spin) Analyzing...";

            try {

                const result = await new Promise<AnalysisResult>(
                    (resolve, reject) => {

                        const child = spawn(
                            'python',
                            ['-X', 'utf8', analyzerPath]
                        );

                        let stdout = '';
                        let stderr = '';

                        child.stdout.setEncoding('utf8');
                        child.stderr.setEncoding('utf8');

                        child.stdout.on('data', data => {
                            stdout += data;
                        });

                        child.stderr.on('data', data => {
                            stderr += data;
                        });

                        child.on('error', reject);
                        child.stdin.on('error', reject);

                        child.on('close', code => {

                            if (code !== 0) {
                                reject(
                                    new Error(
                                        stderr || 'Analyzer failed'
                                    )
                                );
                                return;
                            }

                            try {
                                resolve(JSON.parse(stdout));
                            } catch {
                                reject(
                                    new Error(
                                        'Invalid analyzer response'
                                    )
                                );
                            }
                        });

                        child.stdin.end(
                            document.getText(),
                            'utf8'
                        );
                    }
                );

                if (result.status !== 'success') {
                    throw new Error(
                        result.message || 'Analysis failed'
                    );
                }

                if (document.version !== version ||
                    document.isClosed) {

                    statusBar.text = "$(pulse) CodeLens AI";
                    return;
                }

                const warnings: vscode.Diagnostic[] = [];

                output.clear();

                output.appendLine(
                    "CODELENS AI — PERFORMANCE REPORT"
                );

                output.appendLine(
                    "================================"
                );

                output.appendLine(
                    `Performance Score: ${result.performance_score}/100`
                );

                output.appendLine(
                    `Total Issues: ${result.total_issues}`
                );

                output.appendLine(
                    `High Severity: ${result.high_severity}`
                );

                output.appendLine(
                    `Medium Severity: ${result.medium_severity}\n`
                );

                for (const issue of result.issues) {

                    const line = issue.line - 1;

                    if (line < 0 ||
                        line >= document.lineCount) {
                        continue;
                    }

                    const range = document.lineAt(line).range;

                    const severity =
                        issue.severity === 'high'
                            ? vscode.DiagnosticSeverity.Warning
                            : vscode.DiagnosticSeverity.Information;

                    const diagnostic = new vscode.Diagnostic(
                        range,
                        `${issue.category}: ${issue.message}\n` +
                        `Complexity: ${issue.complexity}\n` +
                        `Suggestion: ${issue.suggestion}`,
                        severity
                    );

                    diagnostic.source = "CodeLens AI";
                    diagnostic.code = issue.category;

                    warnings.push(diagnostic);

                    output.appendLine(
                        `[${issue.severity.toUpperCase()}] Line ${issue.line}`
                    );

                    output.appendLine(issue.message);
                    output.appendLine(issue.complexity);
                    output.appendLine(issue.suggestion + "\n");
                }

                diagnostics.set(document.uri, warnings);

                statusBar.text =
                    `$(pulse) CodeLens: ${result.performance_score}/100`;

                statusBar.tooltip =
                    `CodeLens AI\n` +
                    `Heuristic Score: ${result.performance_score}/100\n` +
                    `Total Issues: ${result.total_issues}\n` +
                    `High Severity: ${result.high_severity}\n` +
                    `Medium Severity: ${result.medium_severity}`;

                vscode.window.showInformationMessage(
                    `CodeLens AI: ${result.total_issues} issues detected. ` +
                    `Score: ${result.performance_score}/100`,
                    "View Report",
                    "Optimize with AI"
                ).then(selection => {

                    if (selection === "View Report") {

                        output.show(true);

                    } else if (
                        selection === "Optimize with AI"
                    ) {

                        if (vscode.window.activeTextEditor
                            ?.document.uri.toString() !==
                            document.uri.toString() ||
                            document.version !== version) {

                            vscode.window.showWarningMessage(
                                "Return to the analyzed file and run analysis again."
                            );

                            return;
                        }

                        vscode.commands.executeCommand(
                            'codelens-ai.optimize'
                        );
                    }
                });

            } catch (error) {

                diagnostics.delete(document.uri);

                statusBar.text =
                    "$(warning) CodeLens AI";

                vscode.window.showErrorMessage(
                    `CodeLens AI: ${String(error)}`
                );
            }
        }
    );

    // Register clear analysis command
    const clear = vscode.commands.registerCommand(
        'codelens-ai.clear',
        () => {

            diagnostics.clear();
            output.clear();

            statusBar.text = "$(pulse) CodeLens AI";
            statusBar.tooltip = "Analyze Python code performance";

            vscode.window.showInformationMessage(
                "CodeLens AI: Analysis cleared."
            );
        }
    );

    // Register extension resources
    context.subscriptions.push(
        analyze,
        clear,
        diagnostics,
        statusBar,
        output,

        vscode.workspace.onDidChangeTextDocument(event => {

            diagnostics.delete(event.document.uri);

            if (vscode.window.activeTextEditor
                ?.document === event.document) {

                statusBar.text = "$(pulse) CodeLens AI";
                statusBar.tooltip = "Analyze Python code performance";
            }
        }),

        vscode.workspace.onDidCloseTextDocument(document => {

            diagnostics.delete(document.uri);
        }),

        vscode.window.onDidChangeActiveTextEditor(() => {

            statusBar.text = "$(pulse) CodeLens AI";
            statusBar.tooltip = "Analyze Python code performance";
        })
    );
}

export function deactivate() {}
