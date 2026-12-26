
import * as vscode from 'vscode';

const MODELS = [
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash',
    'gemini-flash-latest',
    'gemini-2.5-flash'
];

export async function generateWithFallback(
    apiKey: string,
    prompt: string
): Promise<{ text: string; model: string }> {

    const { GoogleGenAI } =
        await import('@google/genai');

    const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
            apiVersion: 'v1beta'
        }
    });

    const failures: string[] = [];

    for (const model of MODELS) {

        try {

            const response =
                await ai.models.generateContent({
                    model: model,
                    contents: prompt,
                    config: {
                        responseMimeType: 'application/json'
                    }
                });

            const text = response.text;

            if (!text) {
                throw new Error('Empty model response.');
            }

            return {
                text: text,
                model: model
            };

        } catch (error) {

            const message = String(error);

            const status = Number(
                (error as { status?: number })?.status
            );

            const canFallback =
                [404, 429, 500, 502, 503, 504].includes(status)
                || /\b(404|429|500|502|503|504)\b/.test(message)
                || /UNAVAILABLE|NOT_FOUND|RESOURCE_EXHAUSTED/.test(message)
                || message.includes('Empty model response');

            if (!canFallback) {
                throw error;
            }

            failures.push(model + ': ' + message);

            if (model !== MODELS[MODELS.length - 1]) {

                vscode.window.setStatusBarMessage(
                    `CodeLens AI: ${model} unavailable. Trying another model...`,
                    4000
                );

                await new Promise(resolve =>
                    setTimeout(resolve, 1500)
                );
            }
        }
    }

    throw new Error(
        'All configured Gemini models failed.\n' +
        failures.join('\n')
    );
}
